from app.repositories.cart_repository import CartRepository


def test_test_carts_expire_after_two_idle_hours(monkeypatch) -> None:
    now = [100.0]
    monkeypatch.setattr("app.repositories.cart_repository.time.monotonic", lambda: now[0])
    repository = CartRepository()

    assert repository.try_add("t-session::conversation-a", ("item", "Negro", "Único"), 1, 5)
    assert repository.get_state("t-session::conversation-a")[0]

    now[0] += CartRepository.TEST_CART_TTL_SECONDS + 1
    assert repository.get_state("t-session::conversation-a")[0] == {}


def test_real_carts_do_not_expire(monkeypatch) -> None:
    now = [100.0]
    monkeypatch.setattr("app.repositories.cart_repository.time.monotonic", lambda: now[0])
    repository = CartRepository()

    assert repository.try_add("customer-session", ("item", "Negro", "Único"), 1, 5)
    now[0] += CartRepository.TEST_CART_TTL_SECONDS + 1

    assert repository.get_state("customer-session")[0] == {
        ("item", "Negro", "Único"): 1,
    }
