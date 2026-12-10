import { formatPrice } from "../utils/currency.js";

import { getProductImage } from "./productAssets.js";

const item = (id, name, category, priceValue, description, icon, colors = ["Estándar"]) => ({
  id, name, category, currency: "ARS", priceValue: priceValue * 1600, price: formatPrice(priceValue * 1600),
  imageUrl: getProductImage(id), colors, variants: ["Único"], description, stock: 25, icon,
});

export const featuredProducts = [
  item("nova-x1", "Audífonos Nova X1", "Electrónica", 149, "Cancelación activa de ruido y hasta 30 horas de batería.", "🎧", ["Negro", "Blanco"]),
  item("nova-buds", "Audífonos Nova Buds", "Electrónica", 69, "Sonido inalámbrico para todos los días, con estuche de carga.", "🎵"),
  item("nova-mini", "Parlante Nova Mini", "Electrónica", 79, "Sonido portátil resistente al agua, con hasta 12 horas de batería.", "🔊"),
  item("nova-soundbar-300", "Nova SoundBar 300", "Electrónica", 229, "Barra 2.1 con subwoofer y modo diálogo.", "📻"),
  item("nova-watch-s", "Nova Watch S", "Electrónica", 199, "Pantalla AMOLED, GPS y hasta siete días de batería.", "⌚"),
  item("nova-powerbank-20k", "Nova PowerBank 20K", "Electrónica", 49, "Batería externa de 20.000 mAh con carga rápida.", "🔋"),
  item("nova-brew-12", "Cafetera Nova Brew 12", "Hogar", 89, "Cafetera programable para 12 tazas con jarra térmica.", "☕"),
  item("nova-pour-over", "Set Nova Pour-Over", "Hogar", 39, "Set de vertido con gotero de cerámica y jarra de vidrio.", "🫖"),
  item("nova-clean-r5", "Nova Clean R5", "Hogar", 279, "Robot que aspira y trapea con mapeo láser.", "🧹"),
  item("nova-glow", "Lámpara inteligente Nova Glow", "Hogar", 35, "Luz regulable, temporizador y puerto USB.", "💡"),
];
