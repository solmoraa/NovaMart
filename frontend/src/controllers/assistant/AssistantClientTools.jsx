import { executeCartRemoval } from "../../services/cartRemoval.js";
import { openProductDetail } from "../../services/productDetailTool.js";
import { missingReturnFields, nextReturnField, sanitizeReturnFields } from "../../services/returnDraft.js";
import { normalizeSearch as normalize, resolveCatalogProducts } from "../../services/productSearch.js";
import { useConversationClientTool } from "@elevenlabs/react";
import { useAssistantExperience } from "../context/AssistantExperienceContext";
import { getCatalogProducts } from "../../services/productsService";
import { useCart } from "../context/CartContext";
import { cartToolResult, resolveCartSelection } from "../../services/cartSelection";

function waitForRender() {
  return new Promise((resolve) => window.requestAnimationFrame(resolve));
}

export default function AssistantClientTools({ onAssistantVisibilityChange, onCheckoutReady, latestUserMessage = "" }) {
  const { returnDraft, startReturnDraft, updateReturnDraft, submitReturnDraft, selectProductVariant, showCart, showCheckout, showError, showHelpCard, showOrderSummary, showProductDetail, showProducts } = useAssistantExperience();
  const { addItem, removeItem, syncCart, sessionId } = useCart();

  useConversationClientTool("agregar_al_carrito", async (parameters = {}) => {
    try {
      const selection = resolveCartSelection(await getCatalogProducts(), parameters);
      const cart = await addItem(selection);
      // Si falla la pantalla después de agregar, no inducir a repetir la mutación.
      try {
        onAssistantVisibilityChange(true);
        await showCart(cart.session_id);
        await waitForRender();
        return cartToolResult(cart);
      } catch {
        return JSON.stringify({ ok: true, added: true, session_id: cart.session_id, total: cart.total, warning: "Producto agregado. No se pudo mostrar el carrito; reintentá mostrar_carrito, no agregar_al_carrito." });
      }
    } catch (error) {
      return JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "No se pudo agregar el producto." });
    }
  });

  useConversationClientTool("quitar_del_carrito", async (parameters = {}) => {
    try {
      const result = await executeCartRemoval(parameters, { sessionId, getCart: syncCart, getCatalogProducts, removeItem });
      onAssistantVisibilityChange(true);
      let warning;
      try { await showCart(sessionId); await waitForRender(); }
      catch { warning = "No se pudo actualizar la pantalla. No repitas la eliminación; reintentá mostrar_carrito."; }
      const cart = result.cart;
      return JSON.stringify({
        ok: result.ok, completed_operations: result.completed_operations, warning, error: result.error,
        items: cart?.items, total: cart?.total, currency: cart?.currency,
        instruction: result.instruction ?? "Confirmá solo lo que quedó en el carrito. No vuelvas a ofrecer lo eliminado. Preguntá si quiere seguir viendo o finalizar compra.",
      });
    } catch (error) {
      return JSON.stringify({ ok: false, error: error.message, instruction: "No se inició la eliminación. Aclará el producto, variante o cantidad." });
    }
  });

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
      // Reuse the agent's existing help tool; no extra remote tool is required.
      if (normalize(title).includes("devolucion")) {
        let fields = {};
        if (String(summary ?? "").trim().startsWith("{")) {
          try { fields = sanitizeReturnFields(JSON.parse(summary)); }
          catch { return JSON.stringify({ ok: false, error: "Datos inválidos. Enviá summary como un objeto JSON de campos, sin texto adicional." }); }
        }
        if (String(summary ?? "").trim() === "{}") await startReturnDraft();
        else await updateReturnDraft(fields);
        await waitForRender();
        return JSON.stringify({ ok: true, next_field: nextReturnField(String(summary ?? "").trim() === "{}" ? {} : { ...returnDraft, ...fields }), message: "Formulario visible. Pedí el siguiente dato y actualizalo con mostrar_info_ayuda. Cuando esté completo, pedí confirmación y llamá enviar_devolucion. El cliente también puede enviarlo manualmente." });
      }
      await showHelpCard({ title: String(title ?? "Información NovaMart").slice(0, 100), summary: String(summary ?? "").slice(0, 1200) });
      await waitForRender();
      return "La información de NovaMart quedó visible en pantalla.";
    } catch {
      return "No se pudo mostrar la información en pantalla.";
    }
  });

  useConversationClientTool("enviar_devolucion", async (parameters = {}) => {
    try {
      const submission = submitReturnDraft(parameters);
      await waitForRender();
      return JSON.stringify({ ok: true, status: "submitted", request_id: submission.id, demo_only: true, message: "Solicitud registrada. Informá el número de solicitud y ofrecé ayuda con otra cosa. No repitas el envío." });
    } catch (error) {
      const missingFields = missingReturnFields(returnDraft);
      return JSON.stringify({
        ok: false,
        error: error.message,
        missing_fields: missingFields,
        instruction: missingFields.length
          ? "missing_fields enumera todos los datos requeridos que faltan. Pedí solamente el primero, actualizá el formulario y esperá el sí del cliente antes de volver a enviar."
          : "No confirmes el envío. Explicá el error y pedí que lo intenten de nuevo más tarde.",
      });
    }
  });

  useConversationClientTool("mostrar_productos", async ({ product_ids: productIds } = {}) => {
    try {
      // Si el agente pudo llamar una Client Tool, la interfaz debe quedar
      // visible incluso si Safari demoró en propagar el estado de WebRTC.
      onAssistantVisibilityChange(true);
      const products = resolveCatalogProducts(await getCatalogProducts(), productIds, latestUserMessage);
      if (!products.length) throw new Error("No encontramos esos productos en el catálogo.");
      await showProducts(products);
      await waitForRender();
      return `Panel actualizado con ${products.length} producto(s) real(es) del catálogo: ${products.map((product) => `${product.name}: ${product.priceValue} ARS`).join(", ")}. ${products.some((product) => product.catalogFallback) ? "Catálogo de respaldo: stock sin verificar; el carrito requiere conexión con la API." : ""}`;
    } catch (error) {
      console.error("mostrar_productos:", error);
      showError(error.message || "No pudimos cargar los productos.");
      return "No se pudo actualizar el panel de productos.";
    }
  });

  useConversationClientTool("mostrar_detalle_producto", async (parameters = {}) => {
    try {
      onAssistantVisibilityChange(true);
      return await openProductDetail(parameters, { getCatalogProducts, showProductDetail, waitForRender });
    } catch (error) {
      console.error("mostrar_detalle_producto:", error);
      // Preserve the catalogue/detail so the customer can still select manually.
      return JSON.stringify({ ok: false, detail_opened: false, error: error.message || "No pudimos abrir el detalle. La pantalla anterior se mantiene." });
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

  useConversationClientTool("mostrar_carrito", async ({ session_id: sessionId } = {}) => {
    try {
      onAssistantVisibilityChange(true);
      const cart = await showCart(sessionId);
      await waitForRender();
      return cartToolResult(cart);
    } catch {
      showError("No pudimos cargar el carrito real.");
      return "No se pudo actualizar el carrito en pantalla.";
    }
  });

  useConversationClientTool("mostrar_checkout", async ({ checkout_id: checkoutId } = {}) => {
    try {
      onAssistantVisibilityChange(true);
      const checkout = await showCheckout(checkoutId);
      onCheckoutReady(checkout);
      await waitForRender();
      return JSON.stringify({ ok: true, checkout_opened: true, checkout_id: checkout.checkout_id, total: checkout.total, currency: checkout.currency, is_demo: true, message: "Checkout de demostración visible. No procesa pagos ni crea pedidos." });
    } catch {
      showError("No pudimos cargar el checkout de demostración.");
      return "No se pudo actualizar la pantalla de checkout.";
    }
  });

  return null;
}
