"""Servidor MCP para catálogo, carrito y consultas de soporte de NovaMart."""

import os
import threading
import time
from typing import Annotated, Any
from urllib.parse import quote

import httpx
from mcp.server.mcpserver import MCPServer
from mcp.server.transport_security import TransportSecuritySettings
from pydantic import Field


API_BASE_URL = os.getenv("NOVAMART_API_URL", "http://127.0.0.1:8000").rstrip("/")
ORDER_LOOKUP_URL = os.getenv("NOVAMART_ORDER_LOOKUP_URL", "https://latam-es-partner-training.vercel.app/api/lookup_order")
MCP_ALLOWED_HOST = os.getenv("MCP_ALLOWED_HOST", "").strip()
ADD_DEDUPE_WINDOW_SECONDS = 3.0
_http_client = httpx.Client(
    timeout=httpx.Timeout(8.0, connect=2.0),
    limits=httpx.Limits(max_connections=20, max_keepalive_connections=10, keepalive_expiry=30.0),
    trust_env=False,
)
_recent_cart_additions: dict[tuple[str, str, int, str, str], float] = {}
_cart_add_lock = threading.Lock()

mcp = MCPServer(
    "NovaMart Store and Support MCP",
    instructions=(
        "Herramientas de NovaMart. Use los IDs devueltos por buscar_productos o obtener_detalle_producto. "
        "Los precios provienen del catálogo del caso. El stock de la API es una cantidad de demostración "
        "y no se debe presentar como inventario real. consultar_pedido devuelve estado y artículos sin dirección de entrega."
    ),
)


def _request(method: str, path: str, **kwargs: Any) -> dict[str, Any]:
    """Llama a FastAPI y convierte fallos esperables en resultados del dominio."""
    try:
        response = _http_client.request(method, f"{API_BASE_URL}{path}", **kwargs)
    except httpx.HTTPError:
        return {
            "ok": False,
            "error": "No se pudo conectar con el servicio de la tienda. Intentá más tarde.",
        }

    if response.is_success:
        return {"ok": True, "data": response.json()}

    try:
        detail = response.json().get("detail", "No se pudo completar la operación.")
    except ValueError:
        detail = "No se pudo completar la operación."
    return {"ok": False, "status_code": response.status_code, "error": detail}


def _partner_post(url: str, payload: dict[str, Any]) -> dict[str, Any]:
    """Llama a un endpoint de soporte y comunica errores sin inventar datos."""
    try:
        response = _http_client.post(url, json=payload)
        response.raise_for_status()
        return response.json()
    except (httpx.HTTPError, ValueError):
        return {"ok": False, "error": "No se pudo consultar el servicio de soporte de NovaMart."}


def _cart_session_key(session_id: str, conversation_id: str | None) -> str:
    """Aísla conversaciones de pruebas; conserva sin cambios las sesiones reales."""
    if session_id.startswith("t-") and conversation_id:
        return f"{session_id}::{conversation_id}"
    return session_id


def _cart_request(method: str, path: str, session_id: str, **kwargs: Any) -> dict[str, Any]:
    """Usa la clave interna para la API y expone siempre el session_id original."""
    result = _request(method, path, **kwargs)
    data = result.get("data")
    if isinstance(data, dict) and "session_id" in data:
        data["session_id"] = session_id
    return result


@mcp.tool()
def buscar_productos(
    categoria: str | None = None,
    precio_maximo: float | None = None,
    limite: int = 50,
) -> dict[str, Any]:
    """Busca productos NovaMart por categoría y precio máximo en dólares."""
    params = {"limit": min(max(limite, 1), 50)}
    if categoria:
        params["category"] = categoria
    if precio_maximo is not None:
        params["max_price"] = precio_maximo
    result = _request("GET", "/api/v1/products", params=params)
    if not result.get("ok"):
        return result

    data = result["data"]
    fields = ("id", "name", "category", "price", "currency", "stock", "stock_is_demo", "subcategories", "description", "colors")
    return {
        "ok": True,
        "data": {
            "products": [
                {field: product[field] for field in fields if field in product}
                for product in data.get("products", [])
            ],
            "count": data.get("count", len(data.get("products", []))),
        },
    }


@mcp.tool()
def obtener_detalle_producto(product_id: str) -> dict[str, Any]:
    """Obtiene la ficha completa de un producto usando su ID estable."""
    return _request("GET", f"/api/v1/products/{quote(product_id, safe='')}")


@mcp.tool()
def consultar_stock(product_id: str) -> dict[str, Any]:
    """Consulta la cantidad semilla del carrito de demostración; no es inventario real."""
    return _request("GET", f"/api/v1/products/{quote(product_id, safe='')}/stock")


@mcp.tool()
def consultar_pedido(order_id: Annotated[str, Field(description="Número de pedido NovaMart, solo dígitos.")]) -> dict[str, Any]:
    """Consulta el estado y entrega estimada; excluye direcciones y datos de cuenta."""
    if not order_id.isdigit():
        return {"ok": False, "error": "El número de pedido debe contener solo dígitos."}
    data = _partner_post(ORDER_LOOKUP_URL, {"order_id": order_id})
    if data.get("ok") is False:
        return data
    if data.get("status") == "not_found":
        return {"ok": True, "status": "not_found"}
    allowed = ("order_id", "status", "status_label", "currency", "items", "expected_delivery_date")
    return {"ok": True, **{key: data[key] for key in allowed if key in data}}


@mcp.tool()
def consultar_politica_devolucion() -> dict[str, Any]:
    """Devuelve reglas de cambios y devoluciones; no inicia ni autoriza un trámite."""
    return {
        "plazo": "Hasta 30 días corridos desde la entrega, con comprobante de compra.",
        "electronica": "Solo se acepta cerrada. Fallas en artículos abiertos pasan a garantía humana.",
        "hogar": "Puede aceptarse abierto si está completo, sin uso y con accesorios.",
        "reembolso": "Entre 5 y 10 días hábiles desde la recepción en depósito; al medio de pago original.",
        "costo_retorno": "Gratis por falla o artículo incorrecto; en los demás casos se descuentan USD 7.",
        "inicio": "El cliente inicia en Mis pedidos o con atención humana. Esta herramienta no abre devoluciones.",
    }


@mcp.tool()
def consultar_preguntas_frecuentes(tema: Annotated[str, Field(description="Tema: envio, pagos, garantia o atencion.")]) -> dict[str, Any]:
    """Consulta información publicada de NovaMart, sin inferir datos."""
    respuestas = {
        "envio": "Entrega: capital 2–3 días hábiles; ciudades principales 3–5; zonas rurales 5–8. Gratis desde USD 100; si no, USD 8. Despacho de lunes a viernes.",
        "pagos": "Tarjeta de crédito, débito y transferencia bancaria. Hasta seis cuotas sin interés con crédito desde USD 150. Nunca pedir datos de tarjeta por teléfono.",
        "garantia": "Electrónica: 12 meses. Hogar: seis meses. Cubre fallas de fábrica; reclamos los atiende un especialista humano.",
        "atencion": "La asistente está disponible 24/7. Línea humana: lunes a viernes 9–18 y sábados 9–13, 0800 555 6682.",
    }
    key = tema.strip().casefold()
    if key not in respuestas:
        return {"ok": False, "error": "Tema no disponible. Elegí envio, pagos, garantia o atencion."}
    return {"ok": True, "tema": key, "respuesta": respuestas[key]}


def _resolve_product_variant(product_id: str, color: str | None, talle: str | None) -> tuple[str | None, str | None, dict[str, Any] | None]:
    """Completa variantes únicas y exige elección si el producto ofrece varias."""
    result = _request("GET", f"/api/v1/products/{quote(product_id, safe='')}")
    if not result.get("ok"):
        return color, talle, result
    product = result["data"]
    colors = product.get("colors", [])
    sizes = product.get("sizes", [])
    if not color:
        if len(colors) == 1:
            color = colors[0]
        elif len(colors) > 1:
            return None, None, {"ok": False, "error": f"Pedile al cliente que elija un color: {', '.join(colors)}."}
    if not talle:
        if len(sizes) == 1:
            talle = sizes[0]
        elif len(sizes) > 1:
            return None, None, {"ok": False, "error": f"Pedile al cliente que elija una variante: {', '.join(sizes)}."}
    return color, talle, None


@mcp.tool()
def agregar_al_carrito(
    session_id: str,
    product_id: str,
    color: Annotated[str | None, Field(description="Color elegido por el cliente; se omite cuando el producto tiene un solo color.")] = None,
    talle: Annotated[str | None, Field(description="Variante/talle; se omite cuando el producto tiene una sola variante.")] = None,
    cantidad: int = 1,
    conversation_id: Annotated[str | None, Field(description="ID de la conversación actual. Pasar siempre el valor recibido; no inventarlo.")] = None,
) -> dict[str, Any]:
    """Agrega un producto al carrito; exige elección solo cuando hay varias variantes."""
    color, talle, error = _resolve_product_variant(product_id, color, talle)
    if error:
        return error
    internal_session_id = _cart_session_key(session_id, conversation_id)
    safe_session = quote(internal_session_id, safe="")
    safe_product = quote(product_id, safe="")
    key = (internal_session_id, product_id, cantidad, color, talle)
    now = time.monotonic()
    with _cart_add_lock:
        last_added_at = _recent_cart_additions.get(key)
        if last_added_at is not None and now - last_added_at < ADD_DEDUPE_WINDOW_SECONDS:
            return _cart_request("GET", f"/api/v1/carts/{safe_session}", session_id)
        for stale_key, added_at in list(_recent_cart_additions.items()):
            if now - added_at >= ADD_DEDUPE_WINDOW_SECONDS:
                _recent_cart_additions.pop(stale_key, None)

        result = _cart_request(
            "POST",
            f"/api/v1/carts/{safe_session}/items",
            session_id,
            json={
                "product_id": product_id,
                "quantity": cantidad,
                "color": color,
                "size": talle,
            },
        )
        if result.get("ok"):
            _recent_cart_additions[key] = now
        return result


@mcp.tool()
def eliminar_del_carrito(
    session_id: str,
    product_id: str,
    color: Annotated[str | None, Field(description="Color exacto; omitilo si solo hay una variante en el carrito.")] = None,
    talle: Annotated[str | None, Field(description="Variante exacta; omitila si solo hay una variante en el carrito.")] = None,
    cantidad: int = 1,
    conversation_id: Annotated[str | None, Field(description="ID de la conversación actual. Pasar siempre el valor recibido; no inventarlo.")] = None,
) -> dict[str, Any]:
    """Elimina una cantidad de una variante exacta del carrito y devuelve el carrito actualizado."""
    internal_session_id = _cart_session_key(session_id, conversation_id)
    return _cart_request(
        "DELETE",
        f"/api/v1/carts/{quote(internal_session_id, safe='')}/items/{quote(product_id, safe='')}",
        session_id,
        params={"color": color, "size": talle, "quantity": max(1, cantidad)},
    )


@mcp.tool()
def actualizar_variante_carrito(
    session_id: str,
    product_id: str,
    color_actual: Annotated[str, Field(description="Color actual de la variante que ya está en el carrito.")],
    talle_actual: Annotated[str | None, Field(description="Variante actual; puede omitirse para productos de variante única.")] = None,
    nuevo_color: Annotated[str | None, Field(description="Nuevo color solicitado. Omitilo si solo cambia el talle.")] = None,
    nuevo_talle: Annotated[str | None, Field(description="Nueva variante solicitada. Omitila si solo cambia el color.")] = None,
    conversation_id: Annotated[str | None, Field(description="ID de la conversación actual. Pasar siempre el valor recibido; no inventarlo.")] = None,
) -> dict[str, Any]:
    """Cambia color y/o talle de una variante exacta conservando su cantidad y validando stock."""
    if not nuevo_color and not nuevo_talle:
        return {"ok": False, "error": "Indicá un nuevo color o un nuevo talle."}

    _, talle_actual, error = _resolve_product_variant(product_id, color_actual, talle_actual)
    if error:
        return error

    payload = {"current_color": color_actual, "current_size": talle_actual}
    if nuevo_color:
        payload["color"] = nuevo_color
    if nuevo_talle:
        payload["size"] = nuevo_talle
    internal_session_id = _cart_session_key(session_id, conversation_id)
    return _cart_request("PATCH", f"/api/v1/carts/{quote(internal_session_id, safe='')}/items/{quote(product_id, safe='')}", session_id, json=payload)


@mcp.tool()
def obtener_carrito(
    session_id: str,
    conversation_id: Annotated[str | None, Field(description="ID de la conversación actual. Pasar siempre el valor recibido; no inventarlo.")] = None,
) -> dict[str, Any]:
    """Obtiene el carrito actual de una sesión, con artículos y total calculados en el servidor."""
    internal_session_id = _cart_session_key(session_id, conversation_id)
    return _cart_request("GET", f"/api/v1/carts/{quote(internal_session_id, safe='')}", session_id)


@mcp.tool()
def preparar_checkout(
    session_id: str,
    conversation_id: Annotated[str | None, Field(description="ID de la conversación actual. Pasar siempre el valor recibido; no inventarlo.")] = None,
) -> dict[str, Any]:
    """Valida el carrito y crea una sesión de checkout de demostración. No procesa pagos."""
    internal_session_id = _cart_session_key(session_id, conversation_id)
    return _cart_request("POST", f"/api/v1/carts/{quote(internal_session_id, safe='')}/checkout", session_id)


if __name__ == "__main__":
    allowed_hosts = ["127.0.0.1:*", "localhost:*"]
    if MCP_ALLOWED_HOST:
        allowed_hosts.append(MCP_ALLOWED_HOST)

    mcp.run(
        transport="streamable-http",
        host="127.0.0.1",
        port=8001,
        transport_security=TransportSecuritySettings(
            enable_dns_rebinding_protection=True,
            allowed_hosts=allowed_hosts,
            allowed_origins=[],
        ),
    )
