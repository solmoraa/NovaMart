import { getSessionCheckout } from "../../services/checkoutService";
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
import ProductMedia from "../../components/ProductMedia/ProductMedia";
import CartRecommendation from "../../components/CartRecommendation/CartRecommendation";

const normalizeSearch = (value = "") => String(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es").trim();

export default function HomePage({ onAssistantVisibilityChange, onConversationError, onCheckoutReady, onNewConversation }) {
  const [products, setProducts] = useState([]);
  const [isCatalogLoading, setIsCatalogLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartNotice, setCartNotice] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("Todos");
  const { addItem, items: cartItems, recommendation, removeItem, sessionId, total } = useCart();

  const handleCheckout = async () => {
    try {
      const checkout = await getSessionCheckout(sessionId);
      onCheckoutReady(checkout);
      setCartOpen(false);
    } catch (error) { setCartNotice(error.message); }
  };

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

  const visibleProducts = products.filter((product) => {
    const matchesCategory = activeCategory === "Todos" || normalizeSearch(product.category) === normalizeSearch(activeCategory);
    const searchText = normalizeSearch(`${product.name} ${product.description ?? ""} ${product.category}`);
    return matchesCategory && searchText.includes(normalizeSearch(searchQuery));
  });

  return (
    <>
      <Header cartCount={cartItems.reduce((count, item) => count + item.quantity, 0)} onOpenCart={() => setCartOpen(true)} searchQuery={searchQuery} onSearchChange={setSearchQuery} activeCategory={activeCategory} onCategoryChange={setActiveCategory} />
      <main id="inicio">
        <Hero
          onAssistantVisibilityChange={onAssistantVisibilityChange}
          onConversationError={onConversationError}
          onNewConversation={onNewConversation}
        />

        <section className="shopping-experience" aria-label="Tienda y asistente">
          <Catalog products={visibleProducts} isLoading={isCatalogLoading} onSelectProduct={(product) => { setCartNotice(""); setSelectedProduct(product); }} />
        </section>

        <section className="how-it-works" id="como-funciona" aria-labelledby="how-it-works-title">
          <p className="eyebrow">AYUDA NOVAMART</p>
          <h2 id="how-it-works-title">Sol te ayuda.</h2>
          <ol>
            <li><span>01</span>Encontrá tu producto.</li>
            <li><span>02</span>Consultá tu pedido.</li>
            <li><span>03</span>Resolvé tus dudas.</li>
          </ol>
        </section>
      </main>
      {selectedProduct && <div className="quick-view-backdrop" onClick={() => setSelectedProduct(null)}>
        <section className="quick-view" role="dialog" aria-modal="true" aria-labelledby="quick-view-title" onClick={(event) => event.stopPropagation()}>
          <button className="quick-view-close" type="button" onClick={() => setSelectedProduct(null)}>Cerrar</button>
          <ProductMedia product={selectedProduct} className="quick-view-art" />
          <p className="eyebrow">{selectedProduct.category}</p>
          <h3 id="quick-view-title">{selectedProduct.name}</h3>
          <strong>{selectedProduct.price}</strong>
          <p>{selectedProduct.description}</p>
          <button className="assistant-primary-action" type="button" onClick={handleQuickAdd} disabled={!sessionId}>Agregar al carrito</button>
          {cartNotice && <p role="status">{cartNotice}</p>}
        </section>
      </div>}
      {cartOpen && <div className="quick-view-backdrop" onClick={() => setCartOpen(false)}>
        <section className="quick-view cart-quick-view" role="dialog" aria-modal="true" aria-labelledby="cart-title" onClick={(event) => event.stopPropagation()}>
          <button className="quick-view-close" type="button" onClick={() => setCartOpen(false)}>Cerrar</button>
          <p className="eyebrow">NOVAMART</p><h3 id="cart-title">Su carrito</h3>
          {cartItems.length ? <ul className="quick-cart-list">{cartItems.map(({ product, quantity }) => <li key={`${product.id}:${product.selectedColor}:${product.selectedSize}`}><ProductMedia product={product} className="cart-product-image" /><span><strong>{product.name}</strong><small>{quantity} × {product.price}</small></span><button type="button" onClick={() => removeItem({ productId: product.id, color: product.selectedColor, size: product.selectedSize, quantity })}>Quitar</button></li>)}</ul> : <p>El carrito está vacío.</p>}
          <p className="quick-cart-total"><span>Total</span><strong>{formatPrice(total)}</strong></p>
          <CartRecommendation recommendation={recommendation} onSelect={() => { const product = products.find((item) => item.id === recommendation.id); if (product) { setCartOpen(false); setCartNotice(""); setSelectedProduct(product); } }} />
          {cartItems.length > 0 && <button className="assistant-primary-action" type="button" onClick={handleCheckout}>Finalizar compra</button>}
          {cartNotice && <p role="status">{cartNotice}</p>}
        </section>
      </div>}
      <Footer />
    </>
  );
}
