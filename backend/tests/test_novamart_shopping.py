import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.repositories.cart_repository import cart_repository
from app.repositories.checkout_repository import checkout_repository
from app.repositories.product_repository import product_repository
from app.services.recommendations import RELATED_PRODUCTS

client = TestClient(app)


@pytest.fixture(autouse=True)
def clean_cart():
    cart_repository.reset()
    checkout_repository.reset()
    yield
    cart_repository.reset()
    checkout_repository.reset()


def add(product_id, session="shopping-test"):
    product = product_repository.get_by_id(product_id)
    response = client.post(f"/api/v1/carts/{session}/items", json={
        "product_id": product_id, "color": product.colors[0], "size": product.sizes[0],
    })
    assert response.status_code == 201, response.text
    return response.json()


@pytest.mark.parametrize("product_id", list(RELATED_PRODUCTS))
def test_every_novamart_product_has_a_real_complement_with_a_reason(product_id):
    cart = add(product_id)
    related = cart["recommendation"]
    assert related and related["id"] != product_id
    assert related["source_product_id"] == product_id
    assert len(related["reason"]) > 40
    assert related["stock"] > 0
    assert product_repository.get_by_id(related["id"]).price == related["price"]
    assert cart["total"] == product_repository.get_by_id(product_id).price
    assert len(cart["items"]) == 1  # A recommendation never adds itself.


def test_headphones_recommend_watch_and_exclude_products_already_in_cart():
    assert add("nova-x1")["recommendation"]["id"] == "nova-watch-s"
    add("nova-watch-s")
    cart = add("nova-x1")
    assert cart["recommendation"]["id"] == "nova-glow"
    add("nova-glow")
    assert add("nova-x1")["recommendation"] is None


def test_recommendation_changes_with_last_added_product():
    add("nova-x1")
    cart = add("nova-soundbar-300")
    assert cart["recommendation"]["id"] == "nova-glow"
    assert cart["recommendation"]["source_product_id"] == "nova-soundbar-300"


def test_unavailable_complement_is_skipped(monkeypatch):
    monkeypatch.setattr(product_repository.get_by_id("nova-watch-s"), "stock", 0)
    assert add("nova-x1")["recommendation"]["id"] == "nova-glow"


def test_removing_last_item_clears_recommendation():
    add("nova-x1")
    response = client.delete("/api/v1/carts/shopping-test/items/nova-x1",
                             params={"color": "Negro", "size": "Único", "quantity": 1})
    assert response.status_code == 200
    assert response.json()["items"] == []
    assert response.json()["recommendation"] is None


def test_checkout_is_prepared_from_current_server_cart_without_a_checkout_id():
    add("nova-x1")
    add("nova-glow")
    response = client.post("/api/v1/carts/shopping-test/checkout")
    assert response.status_code == 201
    checkout = response.json()
    assert checkout["total"] == 294400
    assert checkout["currency"] == "ARS"
    assert checkout["is_demo"] is True
    assert checkout["session_id"] == "shopping-test"
    assert {item["product_id"] for item in checkout["items"]} == {"nova-x1", "nova-glow"}
    assert client.get(f"/api/v1/checkouts/{checkout['checkout_id']}").json() == checkout


def test_empty_cart_cannot_open_checkout():
    response = client.post("/api/v1/carts/empty/checkout")
    assert response.status_code == 409


def test_sessions_do_not_share_items_or_recommendations():
    add("nova-buds", "one")
    other = client.get("/api/v1/carts/two").json()
    assert other["items"] == []
    assert other["recommendation"] is None
