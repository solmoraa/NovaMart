import { nextReturnField, returnFields } from "../../services/returnDraft.js";

export default function ReturnForm({ draft, submission, onChange, onSubmit, onBack }) {
  const missing = nextReturnField(draft);
  return (
    <section className="assistant-view assistant-return-view">
      <p className="assistant-view-kicker">DEVOLUCIÓN</p>
      <h3>{submission ? "Solicitud enviada" : "Preparemos tu devolución"}</h3>
      <p>{submission ? `Número de solicitud: ${submission.id}` : "Contale los datos a Sol o completalos acá."}</p>
      <form onSubmit={(event) => { event.preventDefault(); if (!submission && !missing) onSubmit(); }}>
        {Object.entries(returnFields).map(([key, label]) => (
          <label key={key} className={key === "reason" ? "return-reason" : ""}>
            {label}
            {key === "reason"
              ? <textarea rows={3} maxLength={600} value={draft[key] ?? ""} onChange={(event) => onChange({ [key]: event.target.value })} readOnly={Boolean(submission)} />
              : <input type="text" maxLength={160} value={draft[key] ?? ""} onChange={(event) => onChange({ [key]: event.target.value })} readOnly={Boolean(submission)} />}
          </label>
        ))}
        {!submission && <button type="submit" className="assistant-primary-action" disabled={Boolean(missing)}>Enviar devolución</button>}
      </form>
      <p role="status">{submission ? "Recibimos tu solicitud en esta demostración." : missing ? `Falta completar: ${returnFields[missing].toLowerCase()}.` : "Datos completos. Podés enviarla vos o pedirle a Sol que lo haga."}</p>
      <p className="support-privacy-note">Esta confirmación es parte de la demo: no se envía a una tienda ni genera un reintegro. Se borra al iniciar otra conversación.</p>
      <button type="button" className="assistant-text-button" onClick={onBack}>Volver a la conversación</button>
    </section>
  );
}
