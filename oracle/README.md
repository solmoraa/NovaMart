# Despliegue en Oracle Cloud Infrastructure

Esta configuracion usa una instancia OCI Compute con Docker Compose. Caddy termina HTTPS y obtiene/renueva el certificado TLS automaticamente. Nginx enruta `/api/*` al backend y `/mcp` al servidor MCP dentro de la red privada de Docker.

## Requisitos de OCI

1. Crear una instancia Ubuntu 24.04 LTS en Compute con IP publica y una subnet publica que tenga ruta a un Internet Gateway.
2. En la Security List o Network Security Group, permitir TCP 80 y 443 desde Internet para el sitio y el endpoint MCP. Limitar SSH (TCP 22) a la IP o red administrativa conocida.
3. Crear un registro DNS `A` para el dominio y apuntarlo a la IP publica de la instancia. Caddy necesita que el dominio ya resuelva y que 80/443 sean accesibles para emitir el certificado.
4. Instalar Docker Engine y el plugin Docker Compose en la instancia.

Oracle documenta las reglas de red y el enrutamiento en [Security Lists](https://docs.oracle.com/en-us/iaas/Content/Network/Concepts/creating-securitylist.htm) y [configuracion basica de red](https://docs.oracle.com/en-us/iaas/Content/Security/Reference/configuration_tasks.htm).

## Arranque

Clonar el repositorio, crear `.env` desde `.env.example`, y asignar el dominio real:

```bash
cp .env.example .env
# Editar .env y establecer NOVAMART_DOMAIN=asistente.tudominio.com
docker compose -f compose.yaml -f compose.oracle.yaml up -d --build
```

La tienda queda en `https://<NOVAMART_DOMAIN>` y el MCP Streamable HTTP en `https://<NOVAMART_DOMAIN>/mcp`. Configura esa URL en ElevenLabs. La API, el backend y el MCP no se publican directamente en interfaces del host; Caddy expone solo 80/443.

Ver estado y logs:

```bash
docker compose -f compose.yaml -f compose.oracle.yaml ps
docker compose -f compose.yaml -f compose.oracle.yaml logs -f
```

## Limites de la demo

- El carrito y el checkout de demostracion viven en memoria y se pierden al recrear el backend.
- El stock semilla no representa inventario real.
- El checkout no cobra ni crea pedidos reales.
- Configura `NOVAMART_ORDER_LOOKUP_URL` con el endpoint de capacitacion o produccion aprobado para la hackaton.
