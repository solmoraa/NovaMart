import httpx
from urllib.parse import unquote

import mcp_server


def test_search_adapter_translates_parameters(monkeypatch) -> None:
    captured: dict[str, object] = {}

    def fake_request(method: str, url: str, **kwargs: object) -> httpx.Response:
        captured.update({"method": method, "url": url, **kwargs})
        return httpx.Response(200, json={"products": [], "count": 0})

    monkeypatch.setattr(mcp_server._http_client, "request", fake_request)

    result = mcp_server.buscar_productos(categoria="outdoor", talle=40, precio_maximo=100000)

    assert result == {"ok": True, "data": {"products": [], "count": 0}}
    assert captured["method"] == "GET"
    assert captured["url"] == "http://127.0.0.1:8000/api/v1/products"
    assert captured["params"] == {
        "category": "outdoor",
        "size": 40,
        "max_price": 100000,
        "limit": 50,
    }


def test_cart_adapter_preserves_server_error(monkeypatch) -> None:
    def fake_request(*args: object, **kwargs: object) -> httpx.Response:
        return httpx.Response(409, json={"detail": "Stock insuficiente."})

    monkeypatch.setattr(mcp_server._http_client, "request", fake_request)

    result = mcp_server.agregar_al_carrito("sesion-1", "rynx-street-lime", "Negro", "40", 4)

    assert result == {"ok": False, "status_code": 409, "error": "Stock insuficiente."}


def test_cart_adapter_deduplicates_immediate_repeated_add(monkeypatch) -> None:
    calls: list[tuple[str, str]] = []
    mcp_server._recent_cart_additions.clear()

    def fake_request(method: str, url: str, **kwargs: object) -> httpx.Response:
        calls.append((method, url))
        return httpx.Response(200, json={"session_id": "sesion-1", "items": []})

    monkeypatch.setattr(mcp_server._http_client, "request", fake_request)

    first = mcp_server.agregar_al_carrito("sesion-1", "run-aero-celeste", "Celeste", "38")
    second = mcp_server.agregar_al_carrito("sesion-1", "run-aero-celeste", "Celeste", "38", 1)

    assert first["ok"] is True
    assert second["ok"] is True
    assert calls == [
        ("POST", "http://127.0.0.1:8000/api/v1/carts/sesion-1/items"),
        ("GET", "http://127.0.0.1:8000/api/v1/carts/sesion-1"),
    ]


def test_cart_adapter_sends_color_and_size(monkeypatch) -> None:
    captured: dict[str, object] = {}
    mcp_server._recent_cart_additions.clear()

    def fake_request(method: str, url: str, **kwargs: object) -> httpx.Response:
        captured.update({"method": method, "url": url, **kwargs})
        return httpx.Response(200, json={"session_id": "sesion-1", "items": []})

    monkeypatch.setattr(mcp_server._http_client, "request", fake_request)
    result = mcp_server.agregar_al_carrito("sesion-1", "run-aero-celeste", "Verde menta", "38", 1)

    assert result["ok"] is True
    assert captured["json"] == {
        "product_id": "run-aero-celeste",
        "quantity": 1,
        "color": "Verde menta",
        "size": "38",
    }


def test_test_cart_is_scoped_by_conversation_and_keeps_public_session_id(monkeypatch) -> None:
    calls: list[tuple[str, str]] = []
    mcp_server._recent_cart_additions.clear()

    def fake_request(method: str, url: str, **kwargs: object) -> httpx.Response:
        calls.append((method, url))
        if "/api/v1/products/" in url:
            return httpx.Response(200, json={"colors": ["Celeste"], "sizes": ["38"]})
        internal_session_id = unquote(url.split("/api/v1/carts/", 1)[1].split("/", 1)[0])
        return httpx.Response(201, json={"session_id": internal_session_id, "items": []})

    monkeypatch.setattr(mcp_server._http_client, "request", fake_request)

    first = mcp_server.agregar_al_carrito(
        "t-x", "run-aero-celeste", "Celeste", "38", 1, conversation_id="conversation-a",
    )
    second = mcp_server.agregar_al_carrito(
        "t-x", "run-aero-celeste", "Celeste", "38", 1, conversation_id="conversation-b",
    )

    assert first["data"]["session_id"] == "t-x"
    assert second["data"]["session_id"] == "t-x"
    cart_calls = [url for _, url in calls if "/api/v1/carts/" in url]
    assert cart_calls == [
        "http://127.0.0.1:8000/api/v1/carts/t-x%3A%3Aconversation-a/items",
        "http://127.0.0.1:8000/api/v1/carts/t-x%3A%3Aconversation-b/items",
    ]


def test_regular_cart_ignores_conversation_id(monkeypatch) -> None:
    captured: list[str] = []

    def fake_request(method: str, url: str, **kwargs: object) -> httpx.Response:
        captured.append(url)
        return httpx.Response(200, json={"session_id": "customer-1", "items": []})

    monkeypatch.setattr(mcp_server._http_client, "request", fake_request)
    result = mcp_server.obtener_carrito("customer-1", conversation_id="conversation-a")

    assert captured == ["http://127.0.0.1:8000/api/v1/carts/customer-1"]
    assert result["data"]["session_id"] == "customer-1"
