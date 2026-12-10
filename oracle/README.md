# Despliegue en Oracle Cloud Infrastructure

Esta configuracion usa una instancia OCI Compute con Docker Compose. Caddy termina HTTPS y obtiene/renueva el certificado TLS automaticamente. Nginx enruta `/api/*` al backend y `/mcp` al servidor MCP dentro de la red privada de Docker.

## Requisitos de OCI

1. En Compute > Instances, crear una VM Ubuntu 24.04 LTS, con IP publica, subnet publica y ruta a Internet Gateway. Para Always Free, elegir VM.Standard.A1.Flex (por ejemplo 2 OCPU y 8 GB de RAM, dentro de la cuota disponible) si hay capacidad en la region. Guardar la clave privada SSH que ofrece Oracle.
2. En la Security List o Network Security Group de esa subnet, permitir TCP 80 y 443 desde Internet. Limitar SSH (TCP 22) a la IP o red administrativa conocida. La VM puede tener ademas firewall local; permitir alli 80 y 443 si estan bloqueados. No abrir 5173, 8000 ni 8001 a Internet.
3. Sin dominio propio, usar como `NOVAMART_DOMAIN` el nombre `<IP_PUBLICA>.sslip.io` (por ejemplo `203.0.113.10.sslip.io` para una IP de ejemplo). sslip.io resuelve ese nombre a la IP incluida en el hostname; Caddy solicita el certificado HTTPS cuando 80/443 son accesibles. Si luego se compra un dominio, usar un registro DNS `A` apuntado a la IP y cambiar `NOVAMART_DOMAIN`.
4. Instalar Docker Engine y el plugin Docker Compose en la instancia con el script `oracle/install-docker-ubuntu.sh`, que usa el repositorio oficial de Docker para arm64 o amd64.

Oracle documenta [la creacion de una VM Always Free](https://docs.oracle.com/en-us/iaas/Content/Compute/tutorials/first-linux-instance/overview.htm) y [la configuracion basica de red](https://docs.oracle.com/en-us/iaas/Content/Security/Reference/configuration_tasks.htm). Docker documenta [la instalacion de Engine en Ubuntu](https://docs.docker.com/engine/install/ubuntu/) y [el plugin Compose](https://docs.docker.com/compose/install/linux/). El servicio [sslip.io](https://sslip.io/) documenta su DNS basado en IP y certificados TLS por HTTP-01.

## Arranque

Conectarse por SSH con el usuario `ubuntu` y la clave privada descargada de OCI. Tras subir esta version del repo a GitHub, clonar el repositorio en la VM e instalar Docker:

```bash
git clone https://github.com/solmoraa/NovaMart.git
cd NovaMart
sudo bash oracle/install-docker-ubuntu.sh
cp .env.example .env
# Editar .env: NOVAMART_DOMAIN=<IP_PUBLICA>.sslip.io
sudo docker compose -f compose.yaml -f compose.oracle.yaml up -d --build
```

La tienda queda en `https://<NOVAMART_DOMAIN>` y el MCP Streamable HTTP en `https://<NOVAMART_DOMAIN>/mcp`. Si ElevenLabs debe usar el MCP, configurar esa URL en el agente; las Client Tools de pantalla funcionan desde la web. La API, el backend y el MCP no se publican directamente en interfaces externas del host; Caddy expone solo 80/443.

Ver estado y logs:

```bash
sudo docker compose -f compose.yaml -f compose.oracle.yaml ps
sudo docker compose -f compose.yaml -f compose.oracle.yaml logs -f --tail=100
curl -I https://<NOVAMART_DOMAIN>/
curl https://<NOVAMART_DOMAIN>/health
```

Para actualizar despues de subir cambios a GitHub: `git pull` y `sudo docker compose -f compose.yaml -f compose.oracle.yaml up -d --build`. No copiar archivos `.env` locales al servidor: alli se crea su propia configuracion.

## Limites de la demo

- El carrito y el checkout de demostracion viven en memoria y se pierden al recrear el backend.
- El stock semilla no representa inventario real.
- El checkout no cobra ni crea pedidos reales.
- Configura `NOVAMART_ORDER_LOOKUP_URL` con el endpoint de capacitacion o produccion aprobado para la hackaton.
