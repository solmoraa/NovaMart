import { useEffect, useRef, useState } from "react";
import { useConversationControls, useConversationStatus } from "@elevenlabs/react";
import { useCart } from "../../controllers/context/CartContext";
import "./assistant.css";

const AGENT_ID = import.meta.env.VITE_ELEVENLABS_AGENT_ID ?? "agent_1201m8vz53wqec3afxxdhprepbz9";

export default function AgentButton({ onAssistantVisibilityChange, onConversationError, onNewConversation }) {
  const { startSession, endSession, sendContextualUpdate } = useConversationControls();
  const { sessionId } = useCart();
  const { status } = useConversationStatus();
  const [errorMessage, setErrorMessage] = useState("");
  const isConnected = status === "connected";
  const isConnecting = status === "connecting";

  const contextSent = useRef(false);
  useEffect(() => {
    if (status !== "connected") {
      contextSent.current = false;
      return;
    }
    setErrorMessage("");
    onConversationError("");
    if (contextSent.current) return;
    try {
      sendContextualUpdate("Los precios de la tienda están en pesos argentinos (ARS): convertir USD por 1600 solo si el importe de origen es USD. Una consulta general de Hogar debe mostrar TODOS los productos de Hogar con mostrar_productos, no elegir una sola recomendación; lo mismo para Electrónica. Después el cliente puede filtrar. Para una categoría, enviá Hogar o Electrónica en product_ids. Para un producto concreto usá mostrar_detalle_producto.");
      sendContextualUpdate('Interfaz de esta demo: al elegir un producto por voz, abrí mostrar_detalle_producto con su ID exacto. Si dice "este" y hay varias opciones sin selección, preguntá cuál; no elijas al azar. Para una devolución, abrí mostrar_info_ayuda con title "Devolución" y summary "{}". Pedí de a un dato: número de pedido, email o teléfono de contacto, producto y motivo. Actualizá el formulario con mostrar_info_ayuda y summary JSON con order_id, contact, product y reason. Al completar, resumí y pedí confirmación. Si el cliente confirma, llamá la client tool enviar_devolucion sin parámetros y esperá ok:true y request_id antes de decir "Listo, envié tu solicitud de devolución. El número es...". También puede tocar Enviar devolución manualmente. No inventes datos ni pidas tarjetas, contraseñas o documentos; no prometas un reintegro real ni derives al humano si el envío fue exitoso.');
      if (sessionId) sendContextualUpdate(`Sesión de demostración NovaMart: ${sessionId}. El carrito no procesa pagos.`);
      contextSent.current = true;
    } catch (error) {
      // La llamada ya está conectada: un fallo del contexto no es un fallo de inicio.
      console.warn("No se pudo enviar el contexto de la tienda:", error);
    }
  }, [status, sessionId, sendContextualUpdate, onConversationError]);

  const handleConversation = async () => {
    setErrorMessage("");
    onConversationError("");

    try {
      if (isConnected) {
        try {
          await endSession();
        } finally {
          onAssistantVisibilityChange(false);
        }
        return;
      }

      await requestMicrophonePermission();
      if (!sessionId) throw new Error("No encontramos el carrito activo. Recargá la página e intentá de nuevo.");
      onNewConversation();
      onAssistantVisibilityChange(true);
      await startSession({
        agentId: AGENT_ID,
        connectionType: "webrtc",
        dynamicVariables: { cart_session_id: sessionId },
      });

    } catch (error) {
      onAssistantVisibilityChange(false);
      console.error("Error al iniciar la conversación:", error);
      const message = getReadableError(error);
      setErrorMessage(message);
      onConversationError(message);
    }
  };

  return (
    <div className="agent-button-area" aria-live="polite">
      <button
        className={`agent-button ${isConnected ? "agent-button--active" : ""}`}
        type="button"
        onClick={handleConversation}
        disabled={isConnecting}
      >
        <svg className="agent-call-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.8 2.1Z" /></svg>
        <span>{isConnected ? "Finalizar conversación" : isConnecting ? "Conectando..." : "Hablar con Sol"}</span>
        {!isConnected && !isConnecting && <span className="agent-call-arrow" aria-hidden="true">↗</span>}
      </button>
      {errorMessage && <p className="agent-error">{errorMessage}</p>}
    </div>
  );
}

async function requestMicrophonePermission() {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("Tu navegador no permite acceder al micrófono.");
  }

  const microphoneStream = await navigator.mediaDevices.getUserMedia({ audio: true });
  microphoneStream.getTracks().forEach((track) => track.stop());
}

function getReadableError(error) {
  if (error?.name === "NotAllowedError") {
    return "Necesitamos permiso para usar el micrófono. Permitilo desde el navegador e intentá nuevamente.";
  }

  if (error?.name === "NotFoundError") {
    return "No encontramos un micrófono disponible. Conectá uno e intentá nuevamente.";
  }

  return "No pudimos iniciar la conversación. Revisá el permiso del micrófono y el acceso del agente.";
}
