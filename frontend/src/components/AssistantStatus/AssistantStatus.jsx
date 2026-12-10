import {
  useConversationMode,
  useConversationStatus,
} from "@elevenlabs/react";
import "./AssistantStatus.css";

function getConnectionLabel(status, isSpeaking, isListening, hasAgentStarted) {
  if (status === "connecting") return "Conectando con el asistente";
  if (status === "connected" && !hasAgentStarted && !isSpeaking) return "Conectando con Sol";
  if (status === "connected" && isSpeaking) return "El asistente está hablando";
  if (status === "connected" && isListening) return "El asistente está escuchando";
  if (status === "connected") return "Conversación activa";
  return "Panel listo";
}

export default function AssistantStatus({ errorMessage, hasAgentStarted = false }) {
  const { status } = useConversationStatus();
  const { isSpeaking, isListening } = useConversationMode();

  return (
    <div className="assistant-voice-status" aria-live="polite">
      <span className={`voice-orb ${isSpeaking ? "voice-orb--speaking" : ""}`} aria-hidden="true" />
      <span>{getConnectionLabel(status, isSpeaking, isListening, hasAgentStarted)}</span>
      {errorMessage && <span className="agent-error panel-error">{errorMessage}</span>}
    </div>
  );
}
