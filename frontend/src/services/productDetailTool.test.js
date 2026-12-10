import test from "node:test";
import assert from "node:assert/strict";
import { openProductDetail } from "./productDetailTool.js";
import { getCatalogProducts } from "./productsService.js";
import { resolveCatalogProducts } from "./productSearch.js";

test("replay actual call: Hogar, cafetera, then detail again with API offline", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new TypeError("Failed to fetch"); };
  try {
    const catalog = await getCatalogProducts();
    const products = resolveCatalogProducts(catalog, "Hogar");
    assert.equal(products.length, 4);
    const displayed = [];
    const dependencies = {
      getCatalogProducts,
      showProductDetail: async (product) => { displayed.push(product); },
      waitForRender: async () => {},
      // Reproduces a stale category transcript. Detail must ignore it.
      latestUserMessage: "Busco algo para el hogar",
    };
    for (const product_id of ["Cafetera de goteo Nova Brew 12", "Cafetera de goteo Nova Brew 12", "nova-brew-12", "la cafetera"]) {
      const result = JSON.parse(await openProductDetail({ product_id }, dependencies));
      assert.equal(result.ok, true);
      assert.equal(result.detail_opened, true);
      assert.equal(result.product_id, "nova-brew-12");
      assert.equal(result.price, 142400);
      assert.equal(result.currency, "ARS");
      assert.equal(result.stock_verified, false);
      const product = displayed.at(-1);
      assert.ok(product.imageUrl);
      assert.ok(product.colorOptions.length);
      assert.ok(product.sizes.length);
    }
    assert.equal(displayed.length, 4);
  } finally { globalThis.fetch = originalFetch; }
});

test("unknown, missing and ambiguous detail requests preserve the previous screen", async () => {
  const { featuredProducts } = await import("../models/products.js");
  const dependencies = {
    getCatalogProducts: async () => featuredProducts,
    showProductDetail: async () => assert.fail("Must not replace the previous view"),
    waitForRender: async () => assert.fail("Must not claim render"),
  };
  for (const parameters of [{}, null, { product_id: "Hogar" }, { product_id: "Audífonos" }, { product_id: "Cafetera Nova Brew 99" }]) {
    const result = JSON.parse(await openProductDetail(parameters, dependencies));
    assert.equal(result.ok, false);
    assert.equal(result.detail_opened, false);
  }
});
