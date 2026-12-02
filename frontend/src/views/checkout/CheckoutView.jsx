import { formatPrice } from "../../utils/currency";
import "./checkout.css";

export default function CheckoutView({ checkout, onBack }) {
  return (
    <main className="checkout-page" aria-live="polite">
      <header className="checkout-page-header"><a className="brand" href="#inicio"><span className="brand-mark">N</span>NovaMart</a><span>Demostración</span></header>
      <div className="checkout-page-layout">
        <section className="checkout-page-form">
          <p className="assistant-view-kicker">RESUMEN DEL CARRITO</p>
          <h3>Su carrito está listo.</h3>
          <p className="assistant-view-description">Este proyecto no procesa pagos ni crea pedidos. Para comprar, continúe en el canal oficial de NovaMart.</p>
          <ul className="assistant-cart-list">{checkout.items.map((item, index) => <li key={`${item.product_id}:${index}`}><span><strong>{item.name}</strong><small>{item.quantity} × {formatPrice(item.unit_price)}</small></span><strong>{formatPrice(item.line_total)}</strong></li>)}</ul>
          <p className="cart-total"><span>Total</span><strong>{formatPrice(checkout.total)}</strong></p>
          <button className="assistant-primary-action" type="button" onClick={onBack}>Volver a la tienda</button>
        </section>
      </div>
    </main>
  );
}
