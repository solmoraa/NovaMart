import AgentButton from "../assistant/AgentButton";
import "./home.css";

export default function Hero({ onAssistantVisibilityChange, onConversationError }) {
  return (
    <section className="assistant-launcher" id="atencion" aria-label="Atención al cliente NovaMart">
      <p className="eyebrow">ATENCIÓN NOVAMART, TODOS LOS DÍAS</p>
      <h1>Su tienda, con una voz que le ayuda.</h1>
      <p>Consulte pedidos, cambios y devoluciones, productos del catálogo o preguntas frecuentes con Sol.</p>
      <AgentButton
        onAssistantVisibilityChange={onAssistantVisibilityChange}
        onConversationError={onConversationError}
      />
    </section>
  );
}
