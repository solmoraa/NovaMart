import { resolveCatalogProducts } from "./productSearch.js";

// A detail tool's explicit argument wins over any previous transcript/category.
// This path deliberately does not consume latestUserMessage.
export async function openProductDetail(parameters, { getCatalogProducts, showProductDetail, waitForRender }) {
  const matches = resolveCatalogProducts(await getCatalogProducts(), [parameters?.product_id]);
  if (matches.length !== 1) {
    return JSON.stringify({
      ok: false,
      detail_opened: false,
      error: matches.length ? "Hay varios productos posibles. Preguntá cuál quiere ver y usá su ID exacto." : "No encontramos ese producto. Pedí el nombre o ID exacto; la pantalla anterior se mantiene.",
    });
  }
  const product = matches[0];
  await showProductDetail(product);
  await waitForRender();
  return JSON.stringify({ ok: true, detail_opened: true, product_id: product.id, name: product.name, price: product.priceValue, currency: "ARS", stock_verified: !product.catalogFallback });
}
