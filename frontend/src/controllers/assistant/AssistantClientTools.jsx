import { useConversationClientTool } from "@elevenlabs/react";
import { useAssistantExperience } from "../context/AssistantExperienceContext";
import { getCatalogProducts } from "../../services/productsService";

function waitForRender() {
  return new Promise((resolve) => window.requestAnimationFrame(resolve));
}

function parseProductIds(productIds) {
  return String(productIds ?? "").split(",").map((id) => id.trim()).filter(Boolean);
}

function normalize(value) {
  return String(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es").trim();
}

async function resolveProducts(values) {
  const catalog = await getCatalogProducts();
  return values.flatMap((value) => {
    const query = normalize(value);
    const exact = catalog.find((product) => product.id === value || normalize(product.name) === query);
    if (exact) return [exact];
    const terms = query.split(/\s+/).filter((term) => term.length > 2);
    const matches = catalog.filter((product) => terms.some((term) => normalize(product.name).includes(term)));
    return matches.slice(0, 5);
  }).filter((product, index, all) => all.findIndex((item) => item.id === product.id) === index);
}

export default function AssistantClientTools({ onAssistantVisibilityChange }) {
  const { selectProductVariant, showCart, showCheckout, showError, showHelpCard, showOrderSummary, showProductDetail, showProducts } = useAssistantExperience();

  useConversationClientTool("mostrar_resumen_pedido", async ({ order_id, status_label, expected_delivery_date, items_summary }) => {
    try {
      onAssistantVisibilityChange(true);
      await showOrderSummary({ orderId: String(order_id ?? ""), status: String(status_label ?? ""), deliveryDate: String(expected_delivery_date ?? ""), items: String(items_summary ?? "") });
      await waitForRender();
      return "El resumen del pedido quedó visible. No se mostró ninguna dirección guardada ni otro dato de cuenta.";
    } catch {
      return "No se pudo mostrar el resumen del pedido; la consulta original no se modificó.";
    }
  });

  useConversationClientTool("mostrar_info_ayuda", async ({ title, summary }) => {
    try {
      onAssistantVisibilityChange(true);
      await showHelpCard({ title: String(title ?? "Información NovaMart").slice(0, 100), summary: String(summary ?? "").slice(0, 1200) });
      await waitForRender();
      return "La información de NovaMart quedó visible en pantalla.";
    } catch {
      return "No se pudo mostrar la información en pantalla.";
    }
  });

  useConversationClientTool("mostrar_productos", async ({ product_ids: productIds }) => {
    try {
      // Si el agente pudo llamar una Client Tool, la interfaz debe quedar
      // visible incluso si Safari demoró en propagar el estado de WebRTC.
      onAssistantVisibilityChange(true);
      const values = parseProductIds(productIds);
      if (!values.length) throw new Error("La herramienta no recibió productos.");
      const products = await resolveProducts(values);
      if (!products.length) throw new Error("No encontramos esos productos en el catálogo.");
      const ids = products.map((product) => product.id);
      await showProducts(ids);
      await waitForRender();
      return `Panel actualizado con ${products.length} producto(s) real(es) del catálogo: ${products.map((product) => product.name).join(", ")}.`;
    } catch {
      showError("No pudimos cargar las recomendaciones reales.");
      return "No se pudo actualizar el panel de productos.";
    }
  });

  useConversationClientTool("mostrar_detalle_producto", async ({ product_id: productId }) => {
    try {
      onAssistantVisibilityChange(true);
      const matches = await resolveProducts([productId]);
      if (!matches.length) throw new Error("No encontramos el producto en el catálogo.");
      const selected = matches.find((product) => normalize(product.name) === normalize(productId) || product.id === productId) ?? matches[0];
      await showProductDetail(selected.id);
      await waitForRender();
      return `Panel actualizado con el detalle real de ${selected.name} (product_id=${selected.id}).`;
    } catch {
      showError("No pudimos cargar el detalle real del producto.");
      return "No se pudo actualizar el detalle en pantalla.";
    }
  });

  useConversationClientTool("seleccionar_color_producto", async ({ color, product_id: productId }) => {
    try {
      onAssistantVisibilityChange(true);
      const selection = await selectProductVariant(productId, { color });
      await waitForRender();
      return `Color ${selection.color} seleccionado para ${selection.product.name}.`;
    } catch (error) {
      return error instanceof Error ? error.message : "No se pudo cambiar el color en pantalla.";
    }
  });

  useConversationClientTool("mostrar_carrito", async ({ session_id: sessionId }) => {
    try {
      onAssistantVisibilityChange(true);
      const cart = await showCart(sessionId);
      await waitForRender();
      const related = cart.recommendation;
      return related
        ? `Panel actualizado con el carrito real. También se muestra la recomendación ${related.name}, color sugerido ${related.suggested_color} (product_id=${related.id}); ofrecela una sola vez antes del checkout.`
        : "Panel actualizado con el carrito real de esta conversación.";
    } catch {
      showError("No pudimos cargar el carrito real.");
      return "No se pudo actualizar el carrito en pantalla.";
    }
  });

  useConversationClientTool("mostrar_checkout", async ({ checkout_id: checkoutId }) => {
    try {
      onAssistantVisibilityChange(true);
      await showCheckout(checkoutId);
      await waitForRender();
      return "La pantalla muestra el checkout de demostración validado por el servidor.";
    } catch {
      showError("No pudimos cargar el checkout de demostración.");
      return "No se pudo actualizar la pantalla de checkout.";
    }
  });

  return null;
}
