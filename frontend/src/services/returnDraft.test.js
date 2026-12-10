import test from "node:test";
import assert from "node:assert/strict";
import { missingReturnFields, nextReturnField, sanitizeReturnFields } from "./returnDraft.js";

test("return draft collects only allowed confirmed text and preserves prior answers", () => {
  const first = sanitizeReturnFields({ order_id: " NM-123 ", password: "ignored", contact: null });
  assert.deepEqual(first, { order_id: "NM-123" });
  assert.equal(nextReturnField(first), "contact");
  const second = { ...first, ...sanitizeReturnFields({ contact: "test@example.com", product: "Nova Glow", reason: "No enciende" }) };
  assert.equal(second.order_id, "NM-123");
  assert.equal(nextReturnField(second), null);
  assert.equal(nextReturnField({ ...second, reason: "  " }), "reason");
});

test("missing return fields reports every required field in collection order", () => {
  assert.deepEqual(missingReturnFields({ order_id: "NM-123", product: "Nova Glow" }), [
    { field: "contact", label: "Email o teléfono de contacto" },
    { field: "reason", label: "Motivo de la devolución" },
  ]);
  assert.deepEqual(missingReturnFields({ order_id: "NM-123", contact: "a@b.com", product: "Lámpara", reason: "Defecto" }), []);
  assert.deepEqual(missingReturnFields(null).map(({ field }) => field), ["order_id", "contact", "product", "reason"]);
});
