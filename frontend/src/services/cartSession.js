export function getOrCreateCartSession(storage = globalThis.sessionStorage) {
  let sessionId;
  try { sessionId = storage?.getItem("novamart_session_id"); } catch { /* Storage may be disabled. */ }
  if (sessionId) return sessionId;
  sessionId = `novamart-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
  try { storage?.setItem("novamart_session_id", sessionId); } catch { /* Keep this session in React memory. */ }
  return sessionId;
}
