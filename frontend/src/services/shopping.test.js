import test from "node:test";
import assert from "node:assert/strict";
import { featuredProducts } from "../models/products.js";
import { resolveCartSelection, cartToolResult } from "./cartSelection.js";
import { getSessionCheckout } from "./checkoutService.js";

test("exact product ID/name, automatic unique variant, explicit X1 color", () => {
  assert.deepEqual(resolveCartSelection(featuredProducts, {product_id:"Nova Watch S"}), {
    productId:"nova-watch-s", quantity:1, color:"Estándar", size:"Único",
  });
  assert.throws(() => resolveCartSelection(featuredProducts, {product_id:"nova-x1"}), /elija color/);
  assert.equal(resolveCartSelection(featuredProducts, {product_id:"nova-x1", color:"negro"}).color, "Negro");
  assert.throws(() => resolveCartSelection(featuredProducts, {product_id:"Nova"}), /no encontrado/);
  assert.throws(() => resolveCartSelection(featuredProducts, {product_id:"nova-buds", quantity:-1}), /cantidad/);
});

test("tool response includes the server recommendation and reason without adding it", () => {
  const result = JSON.parse(cartToolResult({
    session_id:"one", total:149, currency:"USD", items:[{product_id:"nova-x1",name:"Nova X1",quantity:1}],
    recommendation:{id:"nova-watch-s",name:"Nova Watch S",price:199,currency:"USD",reason:"Música y seguimiento de actividad.",source_product_id:"nova-x1",colors:["Estándar"]},
  }));
  assert.equal(result.recommendation.reason, "Música y seguimiento de actividad.");
  assert.equal(result.items.length, 1);
  assert.equal(result.total, 149);
});

test("checkout without arguments prepares current cart; old checkout IDs still work", async (t) => {
  const calls = [];
  const checkout = {checkout_id:"demo_test",session_id:"current",items:[{product_id:"nova-x1"}],total:149,is_demo:true};
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push({url,options});
    return {ok:true,json:async()=>checkout};
  });
  assert.deepEqual(await getSessionCheckout("current"), checkout);
  assert.match(calls[0].url, /carts\/current\/checkout$/);
  assert.equal(calls[0].options.method, "POST");
  assert.deepEqual(await getSessionCheckout("current","demo_test"), checkout);
  assert.match(calls[1].url, /checkouts\/demo_test$/);
});

test("checkout failures, empty carts and mismatched sessions never report success", async (t) => {
  await assert.rejects(getSessionCheckout(null), /carrito activo/);
  const mock = t.mock.method(globalThis,"fetch",async()=>({ok:false,status:409,json:async()=>({detail:"Carrito vacío."})}));
  await assert.rejects(getSessionCheckout("current"), /vacío/);
  mock.mock.mockImplementation(async()=>({ok:true,json:async()=>({session_id:"other",items:[{}]})}));
  await assert.rejects(getSessionCheckout("current","bad"), /no corresponde/);
  mock.mock.mockImplementation(async()=>({ok:true,json:async()=>({session_id:"current",items:[]})}));
  await assert.rejects(getSessionCheckout("current"), /vacío/);
});
