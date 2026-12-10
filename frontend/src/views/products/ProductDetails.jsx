import ProductMedia from "../../components/ProductMedia/ProductMedia";
import "./products.css";

export default function ProductDetails({ product, selectedColor, selectedSize, onAddToCart, onBack, onVariantChange }) {
  if (!product) return null;

  const stockLabel = product.stock == null ? "Disponibilidad a confirmar al conectar con la tienda" : product.stock === 1 ? "1 unidad de demostración" : `${product.stock} unidades de demostración`;
  const activeColor = product.colorOptions?.find((option) => option.name === selectedColor) ?? product.colorOptions?.[0];

  const activeSize = selectedSize ?? (product.sizes?.length === 1 ? product.sizes[0] : null);

  return (
    <section className="assistant-view" aria-live="polite">
      <div className="assistant-detail-layout">
        <div className="assistant-detail-media">
          <ProductMedia
            key={`${product.id}:${activeColor?.name}`}
            product={product}
            className="assistant-detail-image"
            imageUrl={activeColor?.image_url ?? product.imageUrl}
            priority
          />
          {product.colorOptions?.length > 1 && (
            <div className="detail-thumbnails" aria-label="Colores disponibles">
              {product.colorOptions.map((option) => (
                <button
                  className={option.name === activeColor?.name ? "is-selected" : ""}
                  key={option.name}
                  type="button"
                  onClick={() => onVariantChange({ color: option.name })}
                  aria-label={`Seleccionar color ${option.name}`}
                  aria-pressed={option.name === activeColor?.name}
                >
                  {option.image_url ? <img src={option.image_url} alt="" loading="lazy" decoding="async" /> : <span aria-hidden="true">{option.name}</span>}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="assistant-detail-copy">
          <p className="assistant-view-kicker">{product.category}</p>
          <h3>{product.name}</h3>
          <strong className="detail-price">{product.price}</strong>
          {activeColor && <div className="detail-selection"><span>Color</span><strong>{activeColor.name}</strong></div>}
          {product.sizes?.length > 1 && (
            <div className="detail-size-picker" aria-label="Elegir variante">
              <span>Variante</span>
              <div>{product.sizes.map((size) => (
                <button className={size === selectedSize ? "is-selected" : ""} key={size} type="button" onClick={() => onVariantChange({ size })} aria-pressed={size === selectedSize}>{size}</button>
              ))}</div>
            </div>
          )}
          <p className="assistant-view-description">{product.description}</p>
          <p className="product-stock">{stockLabel}</p>
          <button className="assistant-primary-action" type="button" disabled={!activeColor?.name || !activeSize || product.stock === 0} onClick={() => onAddToCart(product, { color: activeColor.name, size: activeSize })}>Agregar al carrito</button>
          <button className="assistant-text-button" type="button" onClick={onBack}>Volver al catálogo</button>
        </div>
      </div>
    </section>
  );
}
