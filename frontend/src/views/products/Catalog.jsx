import ProductCard from "../../components/ProductCard/ProductCard";
import "./products.css";

export default function Catalog({ products, isLoading = false, onSelectProduct }) {
  return (
    <section className="catalog" id="coleccion" aria-labelledby="catalog-title">
      <div className="catalog-heading">
        <div>
          <p className="eyebrow">TODO EL CATÁLOGO</p>
          <h2 id="catalog-title">Tecnología para todos los días.</h2>
        </div>
        <p>Conocé productos de electrónica y hogar. Sol también puede ayudarte con pedidos, cambios y preguntas frecuentes.</p>
      </div>
      {isLoading ? (
        <p className="catalog-status">Cargando productos...</p>
      ) : (
        <div className="product-grid">
          {products.map((product) => <ProductCard key={product.id} product={product} onSelect={() => onSelectProduct?.(product)} />)}
        </div>
      )}
    </section>
  );
}
