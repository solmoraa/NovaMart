import "../../views/cart/cart.css";

export default function CartRecommendation({ recommendation, onSelect }) {
  if (!recommendation) return null;
  return (
    <button className="cart-recommendation" type="button" onClick={onSelect}>
      <span className="cart-recommendation-badge">COMBINA CON TU COMPRA</span>
      {recommendation.imageUrl && <img src={recommendation.imageUrl} alt="" loading="lazy" decoding="async" />}
      <span>
        <strong>{recommendation.name}</strong>
        <small>{recommendation.price} · Ver detalle</small>
        <span className="cart-recommendation-reason">{recommendation.reason}</span>
      </span>
    </button>
  );
}
