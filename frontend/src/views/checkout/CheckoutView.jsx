import ProductMedia from "../../components/ProductMedia/ProductMedia";
import { useState } from "react";
import { formatPrice } from "../../utils/currency";
import "./checkout.css";

export default function CheckoutView({ checkout, onBack, standalone = false }) {
  const [paymentSimulated, setPaymentSimulated] = useState(false);

  if (!checkout) return null;

  const handleSubmit = (event) => {
    event.preventDefault();
    event.currentTarget.reset();
    setPaymentSimulated(true);
  };

  return (
    <main className={`checkout-page ${standalone ? "checkout-page--standalone" : ""}`} aria-live="polite">
      <header className="checkout-page-header"><span className="brand"><span className="brand-mark">N</span>NovaMart</span><span>Checkout · Demo</span></header>
      <div className="checkout-page-layout">
        <section className="checkout-page-form">
          <p className="assistant-view-kicker">FINALIZAR COMPRA</p>
          <h3>Tu compra está lista.</h3>
          <p className="assistant-view-description">
            Verificamos tu carrito en el servidor. Completá tus datos de prueba para recorrer el checkout.
          </p>
          <form className="checkout-demo-form" onSubmit={handleSubmit} autoComplete="off">
            <p className="checkout-demo-warning">Demo visual: no ingreses datos personales o bancarios reales. Este formulario no envía ni guarda información.</p>
            <div className="checkout-form-grid">
              <label>Nombre<input type="text" placeholder="Nombre de prueba" /></label>
              <label>Apellido<input type="text" placeholder="Apellido de prueba" /></label>
              <label className="checkout-field-full">Email<input type="email" placeholder="demo@ejemplo.com" /></label>
              <label className="checkout-field-full">Dirección de envío<input type="text" placeholder="Calle y número de prueba" /></label>
              <label>Localidad<input type="text" placeholder="Localidad" /></label>
              <label>Código postal<input type="text" placeholder="Código postal" /></label>
              <label className="checkout-field-full">Número de tarjeta<input type="text" inputMode="numeric" placeholder="0000 0000 0000 0000" /></label>
              <label>Vencimiento<input type="text" inputMode="numeric" placeholder="MM/AA" /></label>
              <label>CVV<input type="password" inputMode="numeric" placeholder="123" maxLength={4} /></label>
            </div>
            <button className="assistant-primary-action" type="submit">Pagar {formatPrice(checkout.total)}</button>
          </form>
          {paymentSimulated && <p className="checkout-simulated-success" role="status">Pago simulado confirmado. No se realizó ningún cobro.</p>}
          <button className="assistant-text-button" type="button" onClick={onBack}>Volver a la tienda</button>
        </section>
        <aside className="checkout-page-summary"><h3>Resumen del pedido</h3><ul className="assistant-cart-list">
          {checkout.items.map((item) => (
            <li key={`${item.product_id}:${item.selected_color}:${item.selected_size}`}>
              <ProductMedia product={{ id: item.product_id, name: item.name, imageUrl: item.image_url }} className="checkout-product-image" />
              <span>{item.name} <small>× {item.quantity}</small></span>
              <strong>{formatPrice(item.line_total)}</strong>
            </li>
          ))}
        </ul>
        <p className="cart-total"><span>Total validado</span><strong>{formatPrice(checkout.total)}</strong></p>

        </aside>
      </div>
    </main>
  );
}
