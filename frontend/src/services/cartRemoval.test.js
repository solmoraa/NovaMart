import test from "node:test";
import assert from "node:assert/strict";
import { planCartRemoval, executeCartRemoval } from "./cartRemoval.js";
import { featuredProducts as catalog } from "../models/products.js";

const line = (product_id, quantity, color = "Estándar") => ({ product_id, quantity, selected_color: color, selected_size: "Único" });
const cart = { items: [line("nova-brew-12", 2), line("nova-glow", 1), line("nova-buds", 3)] };

test("ElevenLabs serialized items match native arrays for remove, keep and clear", () => {
  for (const params of [
    { mode: "remove", items: [{ product_id: "nova-buds" }] },
    { mode: "remove", items: [{ product_id: "nova-buds", quantity: 1 }] },
    { mode: "remove", items: [{ product_id: "nova-buds" }, { product_id: "nova-glow" }] },
    { mode: "keep", items: [{ product_id: "nova-brew-12", quantity: 1 }] },
    { mode: "clear", items: [] },
  ]) assert.deepEqual(planCartRemoval(cart, catalog, { ...params, items: JSON.stringify(params.items) }), planCartRemoval(cart, catalog, params));
});

test("malformed serialized inputs never start a removal", async () => {
  let mutations = 0;
  for (const items of ['[', 'null', '{}', '"nova-buds"', '[{"product_id":"unknown"}]']) {
    await assert.rejects(executeCartRemoval({ mode: "remove", items }, {
      sessionId: "test", getCart: async () => cart, getCatalogProducts: async () => catalog,
      removeItem: async () => { mutations++; },
    }));
  }
  assert.equal(mutations, 0);
});
test("actual call: keep just ONE coffee maker removes extra unit and all other products", () => {
  const plan = planCartRemoval(cart, catalog, { mode: "keep", items: [{ product_id: "Cafetera de goteo Nova Brew 12", quantity: 1 }] });
  assert.deepEqual(plan.map((item) => [item.productId, item.quantity]), [["nova-brew-12", 1], ["nova-glow", 1], ["nova-buds", 3]]);
});
test("keep without quantity preserves all units; remove supports one, multiple and clear", () => {
  assert.equal(planCartRemoval(cart, catalog, { mode: "keep", items: [{ product_id: "nova-brew-12" }] }).length, 2);
  assert.equal(planCartRemoval(cart, catalog, { items: [{ product_id: "nova-buds", quantity: 1 }] })[0].quantity, 1);
  assert.equal(planCartRemoval(cart, catalog, { items: [{ product_id: "nova-buds" }, { product_id: "nova-glow" }] }).length, 2);
  assert.equal(planCartRemoval(cart, catalog, { mode: "clear" }).length, 3);
  assert.deepEqual(planCartRemoval({ items: [] }, catalog, { mode: "clear" }), []);
});
test("unknown items, quantities and ambiguous variants fail before any change", () => {
  for (const parameters of [
    { mode: "keep", items: [] },
    { items: [{ product_id: "nova-glow" }, { product_id: "unknown" }] },
    { items: [{ product_id: "nova-buds", quantity: 0 }] },
    { items: [{ product_id: "nova-buds", quantity: 99 }] },
    { items: [{ product_id: "nova-buds" }, { product_id: "nova-buds" }] },
  ]) assert.throws(() => planCartRemoval(cart, catalog, parameters));
  const variants = { items: [line("nova-x1", 2, "Negro"), line("nova-x1", 1, "Blanco")] };
  assert.throws(() => planCartRemoval(variants, catalog, { items: [{ product_id: "nova-x1", quantity: 1 }] }), /variantes/);
  assert.equal(planCartRemoval(variants, catalog, { items: [{ product_id: "nova-x1", color: "Negro", quantity: 1 }] }).length, 1);
});
test("partial failures stop and refresh the cart without repeating mutations", async () => {
  let calls = 0;
  let reads = 0;
  const result = await executeCartRemoval({ mode: "clear" }, {
    sessionId: "test", getCatalogProducts: async () => catalog,
    getCart: async () => { reads++; return cart; },
    removeItem: async () => { calls++; if (calls === 2) throw new Error("timeout"); return cart; },
  });
  assert.equal(result.ok, false);
  assert.equal(result.completed_operations, 1);
  assert.equal(calls, 2);
  assert.equal(reads, 2);
});
