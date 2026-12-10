import { resolveCatalogProducts } from "./productSearch.js";
const normalize = (value) => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLocaleLowerCase("es");

export function resolveCartSelection(catalog, { product_id, quantity = 1, color, size } = {}) {
  const matches = resolveCatalogProducts(catalog, [product_id]);
  const product = matches.length === 1 ? matches[0] : null;
  if (!product) throw new Error("Producto no encontrado. Usá el ID o nombre exacto del catálogo.");
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) throw new Error("La cantidad debe ser un entero entre 1 y 10.");
  const choice = (requested, options, label) => {
    if (!requested && options.length === 1) return options[0];
    const match = options.find((option) => normalize(option) === normalize(requested));
    if (!match) throw new Error(`Pedile al cliente que elija ${label}: ${options.join(", ")}.`);
    return match;
  };
  return {
    productId: product.id, quantity,
    color: choice(color, product.colors ?? [], "color"),
    size: choice(size, product.sizes ?? product.variants ?? [], "variante"),
  };
}

export function cartToolResult(cart) {
  const related = cart.recommendation;
  return JSON.stringify({
    ok: true, session_id: cart.session_id, total: cart.total, currency: cart.currency,
    items: cart.items.map(({ product_id, name, quantity }) => ({ product_id, name, quantity })),
    recommendation: related ? {
      product_id: related.id, name: related.name, price: related.price, currency: related.currency,
      reason: related.reason, source_product_id: related.source_product_id,
      source_product_name: related.source_product_name, colors: related.colors,
    } : null,
    instruction: related
      ? "El carrito y el complemento están visibles. Ofrecé este complemento con su motivo en una frase y una pregunta, una sola vez. No lo agregues sin aceptación; si rechaza o pide checkout, seguí sin insistir. Después preguntá si quiere seguir viendo otros productos o finalizar la compra. Si elige finalizar, llamá mostrar_checkout y esperá ok:true y checkout_opened:true antes de despedirte."
      : "El carrito está visible. Preguntá si quiere seguir viendo otros productos o finalizar la compra. Si elige finalizar, llamá mostrar_checkout y esperá ok:true y checkout_opened:true antes de despedirte.",
  });
}
