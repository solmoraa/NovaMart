import { featuredProducts } from "../models/products.js";
import { formatPrice } from "../utils/currency.js";
import { apiRequest } from "./apiClient.js";
import { getProductImage } from "../models/productAssets.js";

const productVideos = {
  "run-aero-celeste": `${(import.meta.env?.BASE_URL ?? "/")}videos/running-celeste.mp4`,
  "futbol-strike-verde": `${(import.meta.env?.BASE_URL ?? "/")}videos/botin-strike-negro.mp4`,
};

const productIcons = {
  "nova-x1": "🎧", "nova-buds": "🎵", "nova-mini": "🔊", "nova-soundbar-300": "📻",
  "nova-watch-s": "⌚", "nova-powerbank-20k": "🔋", "nova-brew-12": "☕",
  "nova-pour-over": "🫖", "nova-clean-r5": "🧹", "nova-glow": "💡",
};

function normalizeProduct(product) {
  return {
    ...product,
    colorOptions: product.color_options?.length ? product.color_options : (product.colors ?? []).map((name) => ({ name, image_url: getProductImage(product.id) || product.image_url })),
    imageUrl: getProductImage(product.id) || product.image_url,
    priceValue: product.price,
    price: formatPrice(product.price),
    videoUrl: productVideos[product.id],
    icon: productIcons[product.id],
  };
}

export async function getProduct(productId) {
  const product = await readCatalog(`/products/${encodeURIComponent(productId)}`, () => {
    const item = fallbackCatalog.find((item) => item.id === productId);
    if (!item) throw new Error("Producto no encontrado.");
    return item;
  });
  return normalizeProduct(product);
}

export async function getProducts(productIds) {
  const ids = [...new Set(productIds)].filter(Boolean);
  if (!ids.length) return [];
  const products = await readCatalog(`/products/batch?ids=${encodeURIComponent(ids.join(","))}`, () => ids.map((id) => {
    const item = fallbackCatalog.find((item) => item.id === id);
    if (!item) throw new Error("Producto no encontrado.");
    return item;
  }));
  return products.map(normalizeProduct);
}

export async function getCatalogProducts() {
  const response = await readCatalog("/products?limit=50", () => ({ products: fallbackCatalog }));
  return response.products.map(normalizeProduct);
}

const fallbackCatalog = featuredProducts.map((item) => ({
  ...item, price: item.priceValue, sizes: item.variants, image_url: item.imageUrl,
  color_options: item.colors.map((name) => ({ name, image_url: item.imageUrl })),
  catalogFallback: true, stock: null,
}));

async function readCatalog(path, fallback) {
  try { return await apiRequest(path); } catch (error) {
    if (!error.apiUnavailable) throw error;
    return fallback();
  }
}
