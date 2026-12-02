import { formatPrice } from "../../utils/currency";
import "./cart.css";

export default function CartView({ items, recommendation, total, onContinueShopping, onDecreaseItem, onIncreaseItem, onRemoveItem, onViewRecommendation }) {
  return (
    <section className="assistant-view" aria-live="polite">
      <p className="assistant-view-kicker">NOVAMART</p>
      <h3>Carrito de demostración</h3>
      {items.length ? (
        <>
          {recommendation && (
            <button className="cart-recommendation" type="button" onClick={onViewRecommendation}>
              <span className="cart-recommendation-badge">PRODUCTO RELACIONADO</span>
              {recommendation.imageUrl && <img src={recommendation.imageUrl} alt="" loading="lazy" decoding="async" />}
              <span><strong>{recommendation.name}</strong><small>{recommendation.price} · Ver detalle</small></span>
            </button>
          )}
          <ul className="assistant-cart-list">
            {items.map(({ product, quantity }) => (
              <li key={`${product.id}:${product.selectedColor}:${product.selectedSize}`}>
                <span><strong>{product.name}</strong><small>{product.selectedColor} · {quantity} unidad(es)</small></span>
                <div className="cart-line-actions">
                  <strong>{formatPrice(product.priceValue * quantity)}</strong>
                  <div className="cart-quantity-control" aria-label={`Cantidad de ${product.name}`}>
                    <button type="button" onClick={() => onDecreaseItem({ product, quantity })} aria-label={`Quitar una unidad de ${product.name}`}>−</button>
                    <output aria-label={`${quantity} unidades`}>{quantity}</output>
                    <button type="button" onClick={() => onIncreaseItem({ product, quantity })} aria-label={`Agregar una unidad de ${product.name}`}>+</button>
                  </div>
                  <button type="button" onClick={() => onRemoveItem({ product, quantity })}>Quitar</button>
                </div>
              </li>
            ))}
          </ul>
          <p className="cart-total"><span>Total de demostración</span><strong>{formatPrice(total)}</strong></p>
        </>
      ) : <p className="assistant-view-description">El carrito está vacío.</p>}
      <p className="support-privacy-note">No procesa pagos ni crea pedidos.</p>
      <button className="assistant-text-button" type="button" onClick={onContinueShopping}>Seguir viendo el catálogo</button>
    </section>
  );
}
