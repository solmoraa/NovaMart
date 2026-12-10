export const normalizeSearch = (value) => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

// Names used in the agent's knowledge base and in the offline catalogue differ.
// Keep explicit aliases rather than dropping arbitrary words from an unknown model.
const productAliases = {
  "nova-brew-12": ["Cafetera de goteo Nova Brew 12", "la cafetera", "cafetera"],
  "nova-pour-over": ["Set de vertido Nova Pour-Over"],
  "nova-clean-r5": ["Aspiradora robot Nova Clean R5", "aspiradora"],
  "nova-watch-s": ["Reloj inteligente Nova Watch S", "reloj"],
  "nova-powerbank-20k": ["Cargador Nova PowerBank 20K", "cargador"],
  "nova-soundbar-300": ["Barra de sonido Nova SoundBar 300"],
};

export function requestedCategory(message) {
  const text = normalizeSearch(message);
  // Only broad category requests; a named product must keep its own detail.
  if (/precio|barat|caro|menos|hasta|presupuesto|\d/.test(text)) return null;
  if (/nova|lampara|cafetera|aspiradora|pour.over|audifonos|parlante|reloj|cargador/.test(text)) return null;
  if (/\b(hogar|casa)\b/.test(text)) return "Hogar";
  if (/\belectronica\b/.test(text)) return "Electrónica";
  return null;
}

export function resolveCatalogProducts(catalog, values, userMessage = "") {
  const category = requestedCategory(userMessage);
  if (category) return catalog.filter((product) => product.category === category);
  const queries = Array.isArray(values) ? values : String(values ?? "").split(",");
  return queries.flatMap((value) => {
    const query = normalizeSearch(value);
    if (!query) return [];
    if (["todos", "todo", "catalogo"].includes(query)) return catalog;
    const category = requestedCategory(query);
    if (category) return catalog.filter((product) => product.category === category);
    const exact = catalog.find((product) => normalizeSearch(product.id) === query || normalizeSearch(product.name) === query || productAliases[product.id]?.some((alias) => normalizeSearch(alias) === query));
    if (exact) return [exact];
    const terms = query.split(/[\s-]+/).filter((term) => term && term !== "nova");
    return catalog.filter((product) => terms.length && terms.every((term) => normalizeSearch(`${product.name} ${product.id}`).includes(term)));
  }).filter((product, index, all) => all.findIndex((item) => item.id === product.id) === index);
}
