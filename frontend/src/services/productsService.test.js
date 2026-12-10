import test from "node:test";
import assert from "node:assert/strict";
import { getCatalogProducts, getProduct, getProducts } from "./productsService.js";

test("API catalogue summaries provide selectable colors for manual add", async (t) => {
  t.mock.method(globalThis, "fetch", async () => ({ ok: true, json: async () => ({ products: [{
    id: "nova-buds", name: "Audífonos Nova Buds", price: 110400, currency: "ARS", colors: ["Estándar"], sizes: ["Único"], stock: 25,
  }] }) }));
  const [product] = await getCatalogProducts();
  assert.equal(product.colorOptions[0].name, "Estándar");
  assert.equal(product.sizes[0], "Único");
  assert.match(product.colorOptions[0].image_url, /audifonos-nova-buds.webp$/);
});

test("catalog and detail remain visible when API is offline, with ARS prices", async (t) => {
  t.mock.method(globalThis, "fetch", async () => { throw new TypeError("Failed to fetch"); });
  const catalog = await getCatalogProducts();
  assert.equal(catalog.length, 10);
  const product = await getProduct("nova-x1");
  assert.equal(product.priceValue, 238400);
  assert.equal(product.currency, "ARS");
  assert.equal(product.stock, null);
  assert.match(product.imageUrl, /audifonos-nova-x1.webp$/);
  assert.equal((await getProducts(["nova-x1", "nova-watch-s"])).length, 2);
  await assert.rejects(getProduct("inventado"), /no encontrado/);
});

test("server ARS prices are not converted again and 404 is not hidden", async (t) => {
  const mock = t.mock.method(globalThis, "fetch", async () => ({ ok: true, json: async () => ({id: "nova-x1", price: 238400, currency: "ARS"}) }));
  assert.equal((await getProduct("nova-x1")).priceValue, 238400);
  mock.mock.mockImplementation(async () => ({ok:false, status:404, json: async () => ({detail: "Producto no encontrado"})}));
  await assert.rejects(getProduct("nova-x1"), /no encontrado/);
});
