const productImages = {
  "nova-x1": "audifonos-nova-x1.webp",
  "nova-buds": "audifonos-nova-buds.webp",
  "nova-mini": "parlante-nova-mini.webp",
  "nova-soundbar-300": "barra-de-sonido-nova-soundbar-300.webp",
  "nova-watch-s": "reloj-inteligente-nova-watch-s.webp",
  "nova-powerbank-20k": "cargador-nova-powerbank-20k.webp",
  "nova-brew-12": "cafetera-de-goteo-nova-brew-12.webp",
  "nova-pour-over": "set-de-vertido-nova-pour-over.webp",
  "nova-clean-r5": "aspiradora-robot-nova-clean-r5.webp",
  "nova-glow": "lampara-inteligente-nova-glow.webp",
};
export function getProductImage(productId) {
  const filename = productImages[productId];
  return filename ? `${import.meta.env?.BASE_URL ?? "/"}products/${filename}` : "";
}
