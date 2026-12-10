const API_BASE_URL = import.meta.env?.VITE_API_URL ?? "http://127.0.0.1:8000/api/v1";

export async function apiRequest(path, options) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { signal: AbortSignal.timeout(8000), ...options });
  } catch {
    const error = new Error("No se pudo conectar con la API de NovaMart. Verificá que el backend esté iniciado en el puerto 8000.");
    error.apiUnavailable = true;
    throw error;
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const error = new Error(body?.detail || `La API respondió con estado ${response.status}.`);
    error.apiUnavailable = response.status >= 500;
    throw error;
  }

  return response.json();
}
