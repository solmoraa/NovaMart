import { useState } from "react";
import ProductCard from "../../components/ProductCard/ProductCard";
import "./products.css";

export default function ProductResults({ products, onSelect, onShowWelcome }) {
  return <Results key={products.map((product) => product.id).join(",")} products={products} onSelect={onSelect} onShowWelcome={onShowWelcome} />;
}

function Results({ products, onSelect, onShowWelcome }) {
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("catalog");
  const filtered = products.filter((product) => maxPrice === "" || product.priceValue <= Number(maxPrice));
  if (sort !== "catalog") filtered.sort((a, b) => sort === "asc" ? a.priceValue - b.priceValue : b.priceValue - a.priceValue);
  return (
    <section className="assistant-view assistant-results-view" aria-live="polite">
      <h3>Explorá los productos.</h3>
      <div className="assistant-product-filters">
        <label>Precio máximo (ARS)<input type="number" min="0" step="1000" placeholder="Sin límite" value={maxPrice} onChange={(event) => { setMaxPrice(event.target.value); }} /></label>
        <label>Ordenar<select value={sort} onChange={(event) => { setSort(event.target.value); }}><option value="catalog">Catálogo</option><option value="asc">Menor precio</option><option value="desc">Mayor precio</option></select></label>
        <span>{filtered.length} productos</span>
      </div>
      <div className="assistant-results-list">
        {filtered.map((product) => (
          <ProductCard key={product.id} product={product} onSelect={() => onSelect(product.id)} />
        ))}
      </div>
      {!filtered.length && <p>No hay productos con ese precio. Probá ampliar el límite.</p>}
      <div className="assistant-results-navigation">
        <button className="assistant-text-button" type="button" onClick={onShowWelcome}>Volver al inicio</button>
      </div>
    </section>
  );
}
