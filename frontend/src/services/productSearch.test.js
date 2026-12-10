import test from "node:test";
import assert from "node:assert/strict";
import { featuredProducts } from "../models/products.js";
import { resolveCatalogProducts } from "./productSearch.js";

test("knowledge-base product names resolve in the offline catalogue", () => {
  const names = [
    ["Cafetera de goteo Nova Brew 12", "nova-brew-12"],
    ["Set de vertido Nova Pour-Over", "nova-pour-over"],
    ["Aspiradora robot Nova Clean R5", "nova-clean-r5"],
    ["Barra de sonido Nova SoundBar 300", "nova-soundbar-300"],
    ["Reloj inteligente Nova Watch S", "nova-watch-s"],
    ["Cargador Nova PowerBank 20K", "nova-powerbank-20k"],
  ];
  for (const [name, id] of names) {
    assert.deepEqual(resolveCatalogProducts(featuredProducts, name).map((product) => product.id), [id]);
  }
});

test("broad household request shows all four even if the agent selects only a lamp", () => {
  const products = resolveCatalogProducts(featuredProducts, "nova-glow", "Mostrame productos para el hogar");
  assert.equal(products.length, 4);
  assert.ok(products.every((product) => product.category === "Hogar"));
});
test("category tool arguments return complete categories", () => {
  assert.equal(resolveCatalogProducts(featuredProducts, "Hogar").length, 4);
  assert.equal(resolveCatalogProducts(featuredProducts, "Electrónica").length, 6);
});
test("specific product and price-filtered requests are not expanded", () => {
  assert.deepEqual(resolveCatalogProducts(featuredProducts, "nova-glow", "Mostrame la lámpara para mi casa").map((p) => p.id), ["nova-glow"]);
  assert.equal(resolveCatalogProducts(featuredProducts, "nova-glow", "Productos de hogar de menos de 60000 pesos").length, 1);
  assert.deepEqual(resolveCatalogProducts(featuredProducts, "Nova Watch").map((p) => p.id), ["nova-watch-s"]);
});
