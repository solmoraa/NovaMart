import unicodedata

from ..models import AddCartItemRequest, Cart, CartItem, CartRecommendation, UpdateCartItemRequest
from ..repositories.cart_repository import CartRepository, cart_repository
from ..repositories.product_repository import ProductRepository, product_repository
from .recommendations import RELATED_PRODUCTS


class CartService:
    def __init__(
        self,
        cart_repository: CartRepository = cart_repository,
        product_repository: ProductRepository = product_repository,
    ) -> None:
        self._cart_repository = cart_repository
        self._product_repository = product_repository

    def get_cart(self, session_id: str) -> Cart:
        quantities, last_added = self._cart_repository.get_state(session_id)
        items: list[CartItem] = []
        for (product_id, color, size), quantity in quantities.items():
            product = self._product_repository.get_by_id(product_id)
            if product is None:
                continue
            image_url = next(
                (option.image_url for option in product.color_options if option.name == color),
                product.image_url,
            )
            items.append(CartItem(
                product_id=product_id,
                name=product.name,
                quantity=quantity,
                unit_price=product.price,
                line_total=product.price * quantity,
                currency=product.currency,
                image_url=image_url,
                selected_color=color,
                selected_size=size,
            ))

        recommendation = None
        source_key = last_added if last_added in quantities else next(reversed(quantities), None)
        if source_key:
            source_product = self._product_repository.get_by_id(source_key[0])
            in_cart = {key[0] for key in quantities}
            for related_id, reason in RELATED_PRODUCTS.get(source_key[0], []):
                related = self._product_repository.get_by_id(related_id)
                if related and related.stock > 0 and related.id not in in_cart:
                    option = related.color_options[0]
                    summary = self._product_repository.summary(
                        related, image_url=option.image_url, suggested_color=option.name,
                    )
                    recommendation = CartRecommendation(
                        **summary.model_dump(), reason=reason,
                        source_product_id=source_product.id, source_product_name=source_product.name,
                    )
                    break

        return Cart(
            session_id=session_id,
            items=items,
            total=sum(item.line_total for item in items),
            recommendation=recommendation,
        )

    def add_item(self, session_id: str, item: AddCartItemRequest) -> Cart:
        product = self._product_repository.get_by_id(item.product_id)
        if product is None:
            raise LookupError("Producto no encontrado.")

        color = self._canonical_choice(item.color, product.colors, "color")
        size = self._canonical_choice(item.size, product.sizes, "talle")
        if not self._cart_repository.try_add(
            session_id,
            (item.product_id, color, size),
            item.quantity,
            product.stock,
        ):
            raise ValueError("Stock insuficiente.")
        return self.get_cart(session_id)

    def remove_item(
        self,
        session_id: str,
        product_id: str,
        quantity: int,
        color: str | None = None,
        size: str | None = None,
    ) -> Cart:
        product = self._product_repository.get_by_id(product_id)
        if product is None:
            raise LookupError("Producto no encontrado.")

        key = self._resolve_cart_key(session_id, product, color, size)
        if not self._cart_repository.remove(session_id, key, quantity):
            raise LookupError("El producto no está en el carrito.")
        return self.get_cart(session_id)

    def update_item(self, session_id: str, product_id: str, item: UpdateCartItemRequest) -> Cart:
        product = self._product_repository.get_by_id(product_id)
        if product is None:
            raise LookupError("Producto no encontrado.")

        source = self._resolve_cart_key(session_id, product, item.current_color, item.current_size)
        target = (
            product_id,
            self._canonical_choice(item.color, product.colors, "color") if item.color else source[1],
            self._canonical_choice(item.size, product.sizes, "talle") if item.size else source[2],
        )
        result = self._cart_repository.replace_variant(session_id, source, target, product.stock)
        if result == "not_found":
            raise LookupError("El producto no está en el carrito.")
        if result == "insufficient_stock":
            raise ValueError("Stock insuficiente para cambiar esa variante.")
        return self.get_cart(session_id)

    def _resolve_cart_key(self, session_id: str, product, color: str | None, size: str | None) -> tuple[str, str, str]:
        quantities, _ = self._cart_repository.get_state(session_id)
        candidates = [key for key in quantities if key[0] == product.id]
        if not candidates:
            raise LookupError("El producto no está en el carrito.")
        if color is not None:
            canonical_color = self._canonical_choice(color, product.colors, "color")
            candidates = [key for key in candidates if key[1] == canonical_color]
        if size is not None:
            canonical_size = self._canonical_choice(size, product.sizes, "talle")
            candidates = [key for key in candidates if key[2] == canonical_size]
        if not candidates:
            raise LookupError("No encontramos esa variante en el carrito.")
        if len(candidates) > 1:
            raise ValueError("Indicá color y talle para identificar la variante a modificar.")
        return candidates[0]

    @classmethod
    def _canonical_choice(cls, requested: str | None, choices: list[str], label: str) -> str:
        if not requested:
            raise ValueError(f"Falta seleccionar {label}. Opciones: {', '.join(choices)}.")
        normalized_requested = cls._normalize(requested)
        match = next((choice for choice in choices if cls._normalize(choice) == normalized_requested), None)
        if match is None:
            raise ValueError(f"{label.capitalize()} no disponible. Opciones: {', '.join(choices)}.")
        return match

    @staticmethod
    def _normalize(value: str) -> str:
        normalized = unicodedata.normalize("NFKD", str(value).strip().casefold())
        return "".join(character for character in normalized if not unicodedata.combining(character))


cart_service = CartService()
