"""Catálogo de demostración de NovaMart, alineado con sus fuentes de conocimiento."""

from __future__ import annotations

import unicodedata

from ..models import Product, ProductColor, ProductSummary


def _product(
    product_id: str,
    name: str,
    category: str,
    price: float,
    description: str,
    colors: list[str] | None = None,
) -> Product:
    available_colors = colors or ["Estándar"]
    return Product(
        id=product_id,
        name=name,
        category=category,
        price=price * 1600,
        currency="ARS",
        stock=25,
        image_url="",
        images=[""],
        colors=available_colors,
        color_options=[ProductColor(name=color, image_url="") for color in available_colors],
        sizes=["Único"],
        subcategories=[category.casefold()],
        product_type="electrónica" if category == "Electrónica" else "hogar",
        variants=["Único"],
        description=description,
    )


class ProductRepository:
    def __init__(self) -> None:
        products = [
            _product("nova-x1", "Audífonos Nova X1", "Electrónica", 149, "Audífonos inalámbricos sobre la oreja, con cancelación activa de ruido, hasta 30 horas de batería, Bluetooth 5.3 y carga USB-C.", ["Negro", "Blanco"]),
            _product("nova-buds", "Audífonos Nova Buds", "Electrónica", 69, "Audífonos intrauriculares inalámbricos con estuche de carga, hasta 6 horas por carga y resistencia al sudor IPX4."),
            _product("nova-mini", "Parlante Nova Mini", "Electrónica", 79, "Parlante Bluetooth portátil IP67, con hasta 12 horas de batería y opción de emparejar dos unidades para sonido estéreo."),
            _product("nova-soundbar-300", "Barra de sonido Nova SoundBar 300", "Electrónica", 229, "Barra de sonido 2.1 con subwoofer inalámbrico, HDMI ARC, conexión óptica y Bluetooth."),
            _product("nova-watch-s", "Reloj inteligente Nova Watch S", "Electrónica", 199, "Reloj con pantalla AMOLED de 1,4 pulgadas, GPS, medición de ritmo cardíaco y sueño, hasta 7 días de batería y resistencia al agua hasta 50 metros."),
            _product("nova-powerbank-20k", "Cargador Nova PowerBank 20K", "Electrónica", 49, "Batería externa de 20.000 mAh, dos puertos USB-C, uno USB-A y carga rápida de 30 W."),
            _product("nova-brew-12", "Cafetera Nova Brew 12", "Hogar", 89, "Cafetera de goteo para 12 tazas con jarra térmica de acero inoxidable y programación anticipada de hasta 24 horas."),
            _product("nova-pour-over", "Set Nova Pour-Over", "Hogar", 39, "Set con gotero de cerámica, jarra de vidrio de 600 ml y 40 filtros de papel."),
            _product("nova-clean-r5", "Aspiradora robot Nova Clean R5", "Hogar", 279, "Aspiradora robot con mapeo láser, función de aspirado y trapeado, hasta 120 minutos de autonomía y control por app."),
            _product("nova-glow", "Lámpara inteligente Nova Glow", "Hogar", 35, "Lámpara LED de escritorio con temperatura de luz regulable, puerto USB y temporizador de apagado."),
        ]
        self._products = {item.id: item for item in products}

    def search(self, category: str | None, size: int | None, max_price: float | None, limit: int) -> list[Product]:
        products = list(self._products.values())
        if category:
            query = self._normalize(category)
            products = [item for item in products if query in self._normalize(f"{item.category} {item.name} {item.description}")]
        if size is not None:
            products = []
        if max_price is not None:
            products = [item for item in products if item.price <= max_price]
        return products[:limit]

    def get_many(self, product_ids: list[str]) -> list[Product]:
        return [self._products[product_id] for product_id in product_ids if product_id in self._products]

    def get_by_id(self, product_id: str) -> Product | None:
        return self._products.get(product_id)

    @staticmethod
    def summary(item: Product, *, image_url: str | None = None, suggested_color: str | None = None) -> ProductSummary:
        return ProductSummary(
            id=item.id, name=item.name, category=item.category, price=item.price,
            currency=item.currency, stock=item.stock, stock_is_demo=True, image_url=image_url or item.image_url,
            subcategories=item.subcategories, product_type=item.product_type,
            suggested_color=suggested_color,
            description=item.description, colors=item.colors, sizes=item.sizes,
        )

    @staticmethod
    def _normalize(value: str) -> str:
        normalized = unicodedata.normalize("NFKD", value.strip().casefold())
        return " ".join("".join(character for character in normalized if not unicodedata.combining(character)).split())


product_repository = ProductRepository()
