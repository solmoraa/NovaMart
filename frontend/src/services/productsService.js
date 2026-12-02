import { formatPrice } from "../utils/currency";
import { apiRequest } from "./apiClient";

const productVideos = {
  "run-aero-celeste": `${import.meta.env.BASE_URL}videos/running-celeste.mp4`,
  "futbol-strike-verde": `${import.meta.env.BASE_URL}videos/botin-strike-negro.mp4`,
};

const productIcons = {
  "nova-x1": "🎧", "nova-buds": "🎵", "nova-mini": "🔊", "nova-soundbar-300": "📻",
  "nova-watch-s": "⌚", "nova-powerbank-20k": "🔋", "nova-brew-12": "☕",
  "nova-pour-over": "🫖", "nova-clean-r5": "🧹", "nova-glow": "💡",
};

function normalizeProduct(product) {
  return {
    ...product,
    colorOptions: product.color_options ?? [],
    imageUrl: product.image_url,
    priceValue: product.price,
    price: formatPrice(product.price),
    videoUrl: productVideos[product.id],
    icon: productIcons[product.id],
  };
}

export async function getProduct(productId) {
  const product = await apiRequest(`/products/${encodeURIComponent(productId)}`);
  return normalizeProduct(product);
}

export async function getProducts(productIds) {
  const ids = [...new Set(productIds)].filter(Boolean);
  if (!ids.length) return [];
  const products = await apiRequest(`/products/batch?ids=${encodeURIComponent(ids.join(","))}`);
  return products.map(normalizeProduct);
}

export async function getCatalogProducts() {
  const response = await apiRequest("/products?limit=50");
  return response.products.map(normalizeProduct);
}
