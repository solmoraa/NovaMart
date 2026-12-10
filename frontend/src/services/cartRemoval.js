import { normalizeSearch, resolveCatalogProducts } from "./productSearch.js";

// Build and validate the entire plan before sending any mutations.
export function planCartRemoval(cart, catalog, { mode = "remove", items = [] } = {}) {
  // ElevenLabs can describe nested inputs as serialized JSON strings.
  // Accept both that wire format and the native array used by the app.
  if (typeof items === "string") {
    try { items = JSON.parse(items); }
    catch { throw new Error("items debe ser una lista JSON válida de productos."); }
  }
  if (!["remove", "keep", "clear"].includes(mode)) throw new Error("Modo inválido: remove, keep o clear.");
  if (!Array.isArray(items) || (mode !== "clear" && !items.length) || (mode === "clear" && items.length)) throw new Error("Indicá los productos para remove/keep; clear no acepta productos.");
  const selected = new Map();
  for (const item of items) {
    const products = resolveCatalogProducts(catalog, [item?.product_id]);
    if (products.length !== 1) throw new Error("Identificá un producto exacto por cada elemento.");
    const lines = cart.items.filter((line) => line.product_id === products[0].id
      && (!item.color || normalizeSearch(line.selected_color) === normalizeSearch(item.color))
      && (!item.size || normalizeSearch(line.selected_size) === normalizeSearch(item.size)));
    if (!lines.length) throw new Error(`${products[0].name} no está en el carrito con esa variante.`);
    if (item.quantity != null && (!Number.isInteger(item.quantity) || item.quantity < 1)) throw new Error("La cantidad debe ser un entero positivo.");
    if (item.quantity != null && lines.length > 1) throw new Error("Hay varias variantes: preguntá el color y la variante antes de cambiar cantidades.");
    for (const line of lines) {
      if (selected.has(line)) throw new Error("El mismo producto y variante aparece más de una vez en la solicitud.");
      if (item.quantity > line.quantity) throw new Error("La cantidad indicada supera las unidades del carrito.");
      selected.set(line, item.quantity ?? line.quantity);
    }
  }
  return cart.items.flatMap((line) => {
    const quantity = mode === "clear" ? line.quantity : mode === "keep"
      ? line.quantity - (selected.get(line) ?? 0) : (selected.get(line) ?? 0);
    return quantity > 0 ? [{ productId: line.product_id, color: line.selected_color, size: line.selected_size, quantity }] : [];
  });
}

export async function executeCartRemoval(parameters, { sessionId, getCart, getCatalogProducts, removeItem }) {
  let cart = await getCart(sessionId);
  const plan = planCartRemoval(cart, await getCatalogProducts(), parameters);
  let completed = 0;
  for (const removal of plan) {
    try { cart = await removeItem(removal); completed += 1; }
    catch (error) {
      // A timeout may have happened after the server mutation. Never replay blindly.
      let refreshed = null;
      try { refreshed = await getCart(sessionId); } catch { /* State remains unknown. */ }
      return { ok: false, completed_operations: completed, cart: refreshed, error: error.message, instruction: "No repitas la eliminación automáticamente. Consultá el carrito actual y verificá qué falta antes de continuar." };
    }
  }
  return { ok: true, completed_operations: completed, cart };
}
