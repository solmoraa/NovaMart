import "./layout.css";

export default function Header({ cartCount = 0, onOpenCart }) {
  return (
    <header className="site-header">
      <a className="brand" href="#inicio" aria-label="NovaMart, inicio">
        <span className="brand-mark" aria-hidden="true">N</span>
        <span>NovaMart</span>
      </a>
      <nav aria-label="Navegación principal">
        <a href="#coleccion">Catálogo</a>
        <a href="#como-funciona">Atención</a>
      </nav>
      <span className="header-status"><span></span> Sol, asistente virtual</span>
      <button className="header-cart" type="button" onClick={onOpenCart} aria-label={`Abrir carrito, ${cartCount} productos`}>Carrito <span>{cartCount}</span></button>
    </header>
  );
}
