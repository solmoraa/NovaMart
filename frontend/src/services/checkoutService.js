import { apiRequest } from "./apiClient.js";

export function getCheckout(checkoutId) {
  return apiRequest(`/checkouts/${encodeURIComponent(checkoutId)}`);
}

export function prepareCheckout(sessionId) {
  if (!sessionId) throw new Error("No hay un carrito activo para preparar el checkout.");
  return apiRequest(`/carts/${encodeURIComponent(sessionId)}/checkout`, { method: "POST" });
}

export async function getSessionCheckout(sessionId, checkoutId) {
  if (!sessionId) throw new Error("No hay un carrito activo.");
  const checkout = checkoutId ? await getCheckout(checkoutId) : await prepareCheckout(sessionId);
  if (checkout.session_id !== sessionId) throw new Error("El checkout no corresponde a esta sesión.");
  if (!checkout.items?.length) throw new Error("El carrito está vacío.");
  return checkout;
}
