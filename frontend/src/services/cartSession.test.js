import test from "node:test";
import assert from "node:assert/strict";
import { getOrCreateCartSession } from "./cartSession.js";
import { getCart, addCartItem } from "./cartService.js";
import { resolveCartSelection } from "./cartSelection.js";
import { featuredProducts } from "../models/products.js";

test("session survives initial API failure and the next add sends exactly one mutation", async (t) => {
  const values = new Map();
  const storage = { getItem: (key) => values.get(key), setItem: (key, value) => values.set(key, value) };
  const session = getOrCreateCartSession(storage);
  const fetchMock = t.mock.method(globalThis, "fetch", async () => { throw new TypeError("offline"); });
  await assert.rejects(getCart(session), /backend/);
  assert.equal(getOrCreateCartSession(storage), session);
  const selection = resolveCartSelection(featuredProducts, { product_id: "Audífonos Nova Buds", quantity: 1, color: "Estándar", size: "Único" });
  const requests = [];
  fetchMock.mock.mockImplementation(async (url, options) => {
    requests.push({ url, options });
    return { ok: true, json: async () => ({ session_id: session, items: [{ product_id: "nova-buds", quantity: 1 }], total: 110400, currency: "ARS" }) };
  });
  const cart = await addCartItem(session, selection);
  assert.equal(requests.length, 1);
  assert.ok(requests[0].url.includes(`/carts/${session}/items`));
  assert.equal(JSON.parse(requests[0].options.body).product_id, "nova-buds");
  assert.equal(cart.total, 110400);
  assert.equal(cart.items[0].quantity, 1);
});

test("failed add is not retried or reported as successful", async (t) => {
  const mock = t.mock.method(globalThis, "fetch", async () => { throw new TypeError("offline"); });
  await assert.rejects(addCartItem("session", { productId: "nova-buds", color: "Estándar", size: "Único" }), /backend/);
  assert.equal(mock.mock.callCount(), 1);
});

test("blocked browser storage still allows an in-memory session", () => {
  const storage = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };
  assert.match(getOrCreateCartSession(storage), /^novamart-/);
});

test("cart accepts the same knowledge-base aliases as detail", () => {
  assert.equal(resolveCartSelection(featuredProducts, { product_id: "Cafetera de goteo Nova Brew 12" }).productId, "nova-brew-12");
  assert.throws(() => resolveCartSelection(featuredProducts, { product_id: "Hogar" }), /no encontrado/);
});
