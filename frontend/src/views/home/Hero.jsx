import AgentButton from "../assistant/AgentButton";
import "./home.css";

export default function Hero({ onAssistantVisibilityChange, onConversationError, onNewConversation }) {
  return (
    <section className="assistant-launcher" id="atencion" aria-label="Atención al cliente NovaMart">
      <div className="hero-copy">
        <p className="eyebrow">TU ASISTENTE DE VOZ</p>
        <h1>Una mano con tus compras.<br /><em>Una charla con Sol.</em></h1>
        <p>Encontrá tu producto o resolvé una consulta. Así de fácil.</p>
        <AgentButton onAssistantVisibilityChange={onAssistantVisibilityChange} onConversationError={onConversationError} onNewConversation={onNewConversation} />
        <span className="hero-caption">Tocá el botón y empezá a hablar</span>
      </div>
    </section>
  );
}
