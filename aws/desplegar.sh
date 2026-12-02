#!/bin/bash
# Despliega ecommerce en la máquina de demos de AWS. Lo corre GitHub Actions
# por SSM (.github/workflows/ecommerce.yml) con FRONTEND_IMAGE y
# BACKEND_IMAGE definidas.
#
# Tres contenedores en la red "demo":
#   ecommerce          nginx: frontend, y /api y /mcp hacia los otros dos
#   ecommerce-backend  API de la tienda (carritos en memoria)
#   ecommerce-mcp      servidor MCP que usa el agente de ElevenLabs
# El proxy de la máquina manda https://<cloudfront>/ecommerce/ a "ecommerce".
set -euo pipefail

: "${FRONTEND_IMAGE:?falta FRONTEND_IMAGE}"
: "${BACKEND_IMAGE:?falta BACKEND_IMAGE}"
REGION=us-east-1
LOGS=(--log-driver awslogs --log-opt awslogs-region="$REGION" --log-opt awslogs-group=/datariders-demo/ecommerce)

aws ecr get-login-password --region "$REGION" | docker login --username AWS --password-stdin "${FRONTEND_IMAGE%%/*}"
docker pull "$FRONTEND_IMAGE"
docker pull "$BACKEND_IMAGE"

docker rm -f ecommerce ecommerce-mcp ecommerce-backend >/dev/null 2>&1 || true

docker run -d --name ecommerce-backend --network demo --restart unless-stopped \
  -e ASSET_BASE_URL=/ecommerce \
  "${LOGS[@]}" --log-opt awslogs-stream=backend \
  "$BACKEND_IMAGE" >/dev/null

# Mismo arranque que compose.yaml: el Host llega como localhost:8001 (lo
# pone nginx), así que alcanza con los hosts locales.
docker run -d --name ecommerce-mcp --network demo --restart unless-stopped \
  -e RYNX_API_URL=http://ecommerce-backend:8000 \
  "${LOGS[@]}" --log-opt awslogs-stream=mcp \
  "$BACKEND_IMAGE" python -c '
import mcp_server as server
server.mcp.run(
    transport="streamable-http",
    host="0.0.0.0",
    port=8001,
    transport_security=server.TransportSecuritySettings(
        enable_dns_rebinding_protection=True,
        allowed_hosts=["127.0.0.1:*", "localhost:*"],
        allowed_origins=[],
    ),
)' >/dev/null

docker run -d --name ecommerce --network demo --restart unless-stopped \
  "${LOGS[@]}" --log-opt awslogs-stream=frontend \
  "$FRONTEND_IMAGE" >/dev/null

for _ in $(seq 1 30); do
  curl -fsS -o /dev/null http://localhost/ecommerce/health && break
  sleep 2
done
curl -fsS -o /dev/null http://localhost/ecommerce/health
curl -fsS -o /dev/null http://localhost/ecommerce/
echo "ecommerce desplegado con $FRONTEND_IMAGE y $BACKEND_IMAGE"

# Imágenes viejas que ya no usa ningún contenedor.
docker image prune -af --filter "until=168h" >/dev/null
