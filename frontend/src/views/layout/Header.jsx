import "./layout.css";
const categories = ["Todos", "Electrónica", "Hogar"];

export default function Header({ cartCount = 0, onOpenCart, searchQuery = "", onSearchChange, activeCategory = "Todos", onCategoryChange }) {
  return (
    <header className="store-header">
      <div className="site-header">
        <a className="brand-stack" href="#inicio" aria-label="NovaMart, inicio">
          <span className="brand-name">NovaMart</span>
          <span className="brand-byline"><span>by</span><span className="brand-logo-chip"><img src={`${import.meta.env.BASE_URL}datariders-logo.png`} alt="Data Riders" width="2160" height="720" /></span></span>
        </a>
        <nav className="category-nav" aria-label="Categorías del catálogo">
          {categories.map((category) => <button key={category} className={`category-nav-link ${activeCategory === category ? "is-active" : ""}`} type="button" onClick={() => onCategoryChange?.(category)} aria-pressed={activeCategory === category}>{category}</button>)}
          <a className="category-nav-help" href="#como-funciona">Centro de ayuda</a>
        </nav>
        <button className="header-cart" type="button" onClick={onOpenCart} aria-label={`Abrir carrito, ${cartCount} productos`}>
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 4h2l2.1 10.1a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 1.9-1.4L22 8H6" /><circle cx="10" cy="20" r="1.2" /><circle cx="18" cy="20" r="1.2" /></svg>
          <b aria-hidden="true">{cartCount}</b>
        </button>
      </div>
      <div className="search-row">
        <label className="store-search">
          <span className="sr-only">Buscar en NovaMart</span>
          <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg>
          <input type="search" value={searchQuery} onChange={(event) => onSearchChange?.(event.target.value)} placeholder="¿Qué estás buscando?" />
        </label>
      </div>
    </header>
  );
}
