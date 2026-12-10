export const returnFields = {
  order_id: "Número de pedido",
  contact: "Email o teléfono de contacto",
  product: "Producto a devolver",
  reason: "Motivo de la devolución",
};

export function sanitizeReturnFields(fields = {}) {
  if (!fields || typeof fields !== "object" || Array.isArray(fields)) return {};
  return Object.fromEntries(Object.keys(returnFields)
    .filter((key) => typeof fields[key] === "string")
    .map((key) => [key, fields[key].trim().slice(0, key === "reason" ? 600 : 160)]));
}

export function nextReturnField(draft) {
  return Object.keys(returnFields).find((key) => !draft[key]?.trim()) ?? null;
}

export function missingReturnFields(draft) {
  return Object.entries(returnFields)
    .filter(([key]) => !draft?.[key]?.trim())
    .map(([field, label]) => ({ field, label }));
}
