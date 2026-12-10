# NovaMart en Render (plan gratuito)

El servicio `render.yaml` construye una sola imagen con la web, la API y el servidor MCP. Render entrega la URL HTTPS `https://<nombre>.onrender.com`; no se necesita dominio ni tarjeta para crear un servicio Free.

## Publicación

1. Subir los cambios del repositorio a GitHub. El Blueprint tiene que leer la rama que contenga `render.yaml`, el directorio `render/` y las imágenes de `frontend/public/`.
2. Crear una cuenta en [Render](https://dashboard.render.com/) y elegir **New > Blueprint**. Conectar el repositorio `solmoraa/NovaMart` y seleccionar esa rama. Confirmar que el servicio `novamart-demo` indique **Free** antes de aplicarlo.
3. Esperar a que el estado figure **Live**. Abrir la URL HTTPS asignada y comprobar `https://<nombre>.onrender.com/health`, que debe responder `{"status":"ok"}`.
4. Probar el catálogo, agregar y quitar productos del carrito, el detalle y el checkout. Para que ElevenLabs use este MCP público, configurar `https://<nombre>.onrender.com/mcp` en el agente cuando haya créditos. La web llama a `/api/v1` en el mismo dominio.

Si el Blueprint no permite seleccionar la rama, crear **New > Web Service** desde el repositorio y elegirla. Configurar **Docker**, **Free**, Dockerfile `./render/Dockerfile`, contexto `.` y health check `/health`.

El servicio gratuito se suspende tras 15 minutos sin solicitudes y puede tardar aproximadamente un minuto en reactivarse. El carrito de esta demo está en memoria: al suspenderse o reiniciarse el servicio, se pierde. Abrí la web antes de hacer una presentación para darle tiempo a arrancar. El checkout de la demo no procesa cobros reales.

Para probar la imagen localmente con Docker Engine activo:

```bash
docker build -f render/Dockerfile -t novamart-render .
docker run --rm -p 10000:10000 -e PORT=10000 novamart-render
curl http://localhost:10000/health
```
