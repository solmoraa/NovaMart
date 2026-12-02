# NovaMart — storefront de voz y atención

Demo React + FastAPI basada en un storefront de ecommerce y adaptada al caso NovaMart. El catálogo usa diez productos y precios en USD. La llamada inicia el agente de ElevenLabs **Sol Mora, NovaMart Atención**. La interfaz permite explorar productos, agregar artículos a un carrito de demostración y mostrar tarjetas de productos, pedidos y ayuda durante la conversación.

## Estructura

- `frontend/`: React/Vite, SDK de ElevenLabs, catálogo, carrito y client tools.
- `backend/`: API FastAPI y servidor MCP Streamable HTTP.
- `sources/`: catálogo, políticas y preguntas frecuentes transcritas de la base de conocimiento NovaMart.

## Iniciar en Windows

Usá tres terminales de PowerShell. Se necesita Node.js 20.19+ o 22.12+, Python 3.12+ y Corepack.

### 1. Instalar e iniciar la API

```powershell
cd .\NovaMart\backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

API docs: `http://127.0.0.1:8000/docs`.

### 2. Iniciar el MCP

```powershell
cd .\NovaMart\backend
$env:NOVAMART_API_URL = "http://127.0.0.1:8000"
.\.venv\Scripts\python.exe mcp_server.py
```

El MCP queda en `http://127.0.0.1:8001/mcp`. Para conectarlo desde ElevenLabs, publicá el puerto 8001 con ngrok, configurá `MCP_ALLOWED_HOST` con el host asignado (sin esquema ni ruta) y registrá la URL pública terminada en `/mcp`. El repositorio no contiene una URL pública permanente.

Las consultas de pedidos usan `NOVAMART_ORDER_LOOKUP_URL`, cuyo valor predeterminado es el servicio de capacitación de NovaMart. Podés apuntarlo al servicio del caso con una variable de entorno. La consulta filtra los datos de dirección y cuenta antes de mostrarlos.

### 3. Iniciar el frontend

```powershell
cd .\NovaMart\frontend
& "C:\Program Files\nodejs\corepack.cmd" pnpm install
& "C:\Program Files\nodejs\corepack.cmd" pnpm dev
```

Vite muestra la URL local (normalmente `http://localhost:5173`). El `.env` del frontend puede contener `VITE_ELEVENLABS_AGENT_ID`; por defecto está configurado el ID del agente de Sol Mora.

## Herramientas MCP

### Catálogo y carrito

- `buscar_productos`, `obtener_detalle_producto`, `consultar_stock`
- `agregar_al_carrito`, `eliminar_del_carrito`, `actualizar_variante_carrito`, `obtener_carrito`, `preparar_checkout`

El checkout es solo una simulación: no procesa pagos. Los carritos se guardan en memoria y se reinician al detener la API.

### Atención de NovaMart

- `consultar_pedido` consulta el estado, artículos y fecha estimada; elimina la dirección de entrega y los datos de cuenta de la respuesta.
- `consultar_politica_devolucion` y `consultar_preguntas_frecuentes` responden con las fuentes incluidas en `sources/`.

La verificación de identidad y el cambio de dirección siguen usando los webhooks ya configurados en el agente. El servidor MCP no expone un cambio de dirección que pueda omitir la verificación de identidad, el límite de intentos o la confirmación explícita del cliente. La asistente tampoco abre devoluciones ni procesa pagos.

## Client tools de pantalla

El frontend registra `mostrar_productos`, `mostrar_detalle_producto`, `mostrar_resumen_pedido`, `mostrar_info_ayuda` y `mostrar_carrito` con `useConversationClientTool`. Las tarjetas de pedido excluyen direcciones y datos de cuenta. En el agente, las cuatro primeras client tools quedan adjuntas al prompt y `mostrar_carrito` está limitada al nodo Productos del workflow; los webhooks existentes de consulta, verificación y actualización de dirección se conservan en sus flujos originales.

El SDK necesita una página servida en `localhost` o HTTPS y permiso de micrófono. Cambiá el agente con `VITE_ELEVENLABS_AGENT_ID` si vas a usar otro entorno.

## Despliegue en Oracle Cloud Infrastructure

El despliegue objetivo es una instancia OCI Compute con Docker Compose y Caddy para HTTPS. Configurá el dominio y las reglas de red indicadas en [oracle/README.md](oracle/README.md), y levantá los servicios con:

```bash
docker compose -f compose.yaml -f compose.oracle.yaml up -d --build
```

El sitio queda en `https://<NOVAMART_DOMAIN>` y el endpoint MCP en `https://<NOVAMART_DOMAIN>/mcp`. El proxy enruta las llamadas del navegador a la API y las llamadas de ElevenLabs al MCP.
