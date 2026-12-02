import { useEffect, useState } from "react";
import Catalog from "../products/Catalog";
import Footer from "../layout/Footer";
import Header from "../layout/Header";
import { featuredProducts } from "../../models/products";
import { getCatalogProducts } from "../../services/productsService";
import Hero from "./Hero";
import { useCart } from "../../controllers/context/CartContext";
import { formatPrice } from "../../utils/currency";
import "./home.css";

export default function HomePage({ onAssistantVisibilityChange, onConversationError }) {
  const [products, setProducts] = useState([]);
  const [isCatalogLoading, setIsCatalogLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartNotice, setCartNotice] = useState("");
  const { addItem, items: cartItems, removeItem, sessionId, total } = useCart();

  const handleQuickAdd = async () => {
    if (!selectedProduct || !sessionId) return;
    try {
      await addItem({ productId: selectedProduct.id, color: selectedProduct.colors?.[0] ?? "Estándar", size: selectedProduct.sizes?.[0] ?? "Único" });
      setCartNotice(`${selectedProduct.name} se agregó al carrito.`);
    } catch (error) {
      setCartNotice(error instanceof Error ? error.message : "No se pudo agregar el producto.");
    }
  };

  useEffect(() => {
    let isActive = true;

    getCatalogProducts()
      .then((catalogProducts) => {
        if (isActive) setProducts(catalogProducts);
      })
      .catch((error) => {
        console.error("No pudimos cargar el catálogo completo:", error);
        if (isActive) setProducts(featuredProducts);
      })
      .finally(() => {
        if (isActive) setIsCatalogLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, []);

  return (
    <>
      <Header cartCount={cartItems.reduce((count, item) => count + item.quantity, 0)} onOpenCart={() => setCartOpen(true)} />
      <main id="inicio">
        <Hero
          onAssistantVisibilityChange={onAssistantVisibilityChange}
          onConversationError={onConversationError}
        />

        <section className="shopping-experience" aria-label="Tienda y asistente">
          <Catalog products={products} isLoading={isCatalogLoading} onSelectProduct={setSelectedProduct} />
        </section>

        <section className="how-it-works" id="como-funciona" aria-labelledby="how-it-works-title">
          <p className="eyebrow">AYUDA NOVAMART</p>
          <h2 id="how-it-works-title">Resuelva su consulta con Sol.</h2>
          <ol>
            <li><span>01</span>Consulte el estado de un pedido.</li>
            <li><span>02</span>Revise productos y políticas de NovaMart.</li>
            <li><span>03</span>Reciba ayuda por voz, todos los días.</li>
          </ol>
        </section>
      </main>
      {selectedProduct && <div className="quick-view-backdrop" onClick={() => setSelectedProduct(null)}>
        <section className="quick-view" role="dialog" aria-modal="true" aria-labelledby="quick-view-title" onClick={(event) => event.stopPropagation()}>
          <button className="quick-view-close" type="button" onClick={() => setSelectedProduct(null)}>Cerrar</button>
          <div className="quick-view-art" aria-hidden="true">{selectedProduct.icon ?? (selectedProduct.category === "Hogar" ? "⌂" : "✦")}</div>
          <p className="eyebrow">{selectedProduct.category}</p>
          <h3 id="quick-view-title">{selectedProduct.name}</h3>
          <strong>{selectedProduct.price}</strong>
          <p>{selectedProduct.description}</p>
          <p>¿Necesita ayuda con un pedido, un cambio o una consulta? Hable con Sol desde el botón de atención.</p>
          <button className="assistant-primary-action" type="button" onClick={handleQuickAdd} disabled={!sessionId}>Agregar al carrito</button>
          {cartNotice && <p role="status">{cartNotice}</p>}
        </section>
      </div>}
      {cartOpen && <div className="quick-view-backdrop" onClick={() => setCartOpen(false)}>
        <section className="quick-view cart-quick-view" role="dialog" aria-modal="true" aria-labelledby="cart-title" onClick={(event) => event.stopPropagation()}>
          <button className="quick-view-close" type="button" onClick={() => setCartOpen(false)}>Cerrar</button>
          <p className="eyebrow">NOVAMART</p><h3 id="cart-title">Su carrito</h3>
          {cartItems.length ? <ul className="quick-cart-list">{cartItems.map(({ product, quantity }) => <li key={`${product.id}:${product.selectedColor}:${product.selectedSize}`}><span><strong>{product.name}</strong><small>{quantity} × {product.price}</small></span><button type="button" onClick={() => removeItem({ productId: product.id, color: product.selectedColor, size: product.selectedSize, quantity })}>Quitar</button></li>)}</ul> : <p>El carrito está vacío.</p>}
          <p className="quick-cart-total"><span>Total</span><strong>{formatPrice(total)}</strong></p>
          <small>Carrito de demostración: no procesa pagos.</small>
        </section>
      </div>}
      <Footer />
    </>
  );
}
