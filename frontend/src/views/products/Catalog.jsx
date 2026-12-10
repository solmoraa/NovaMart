import ProductCard from "../../components/ProductCard/ProductCard";
import "./products.css";

export default function Catalog({ products, isLoading = false, onSelectProduct }) {
  return (
    <section className="catalog" id="coleccion" aria-labelledby="catalog-title">
      <div className="catalog-heading">
        <div>
          <p className="eyebrow">ELECTRÓNICA Y HOGAR</p>
          <h2 id="catalog-title">Encontrá tu próximo favorito.</h2>
        </div>
        {!isLoading && <p className="catalog-count" role="status">{products.length} {products.length === 1 ? "producto" : "productos"}</p>}
      </div>
      {isLoading ? (
        <p className="catalog-status">Cargando productos...</p>
      ) : products.length === 0 ? (
        <p className="catalog-status">No encontramos productos con esa búsqueda. Probá con otro nombre o categoría.</p>
      ) : (
        <div className="product-grid">
          {products.map((product) => <ProductCard key={product.id} product={product} onSelect={() => onSelectProduct?.(product)} />)}
        </div>
      )}
    </section>
  );
}
