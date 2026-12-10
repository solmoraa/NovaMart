import { useEffect, useId, useRef, useState } from "react";
import "./ConversationTranscript.css";

export default function ConversationTranscript({ messages, compact = false, onSend, connected = false }) {
  const scrollContainerRef = useRef(null);
  const inputId = useId();
  const [draft, setDraft] = useState("");
  const [sendError, setSendError] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !connected || !onSend) return;
    try { onSend(text); setDraft(""); setSendError(""); }
    catch { setSendError("No se pudo enviar el mensaje. Intentá nuevamente."); }
  };

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (container) container.scrollTop = container.scrollHeight;
  }, [messages]);

  return (
    <section className={`conversation-transcript ${compact ? "conversation-transcript--compact" : ""}`} aria-label="Conversación en tiempo real">
      <div className="conversation-transcript-title">
        <span aria-hidden="true" />
        <p>Conversación en vivo</p>
      </div>

      <div className="conversation-transcript-messages" ref={scrollContainerRef} aria-live="polite" aria-relevant="additions text">
        {messages.length ? messages.map((message) => (
          <p className={`conversation-message conversation-message--${message.role}`} key={message.id}>
            {message.content}
          </p>
        )) : (
          <p className="conversation-transcript-empty">Hablá o escribí cuando quieras.</p>
        )}
      </div>
      {!compact && <form className="conversation-composer" onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor={inputId}>Escribir al asistente</label>
        <input id={inputId} type="text" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={connected ? "Escribile a Sol..." : "Conectá la conversación para escribir"} disabled={!connected} />
        <button type="submit" disabled={!connected || !draft.trim()}>Enviar</button>
        {sendError && <p role="alert">{sendError}</p>}
      </form>}
    </section>
  );
}
