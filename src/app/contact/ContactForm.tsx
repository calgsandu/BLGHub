"use client";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { CONTACT_TOPICS } from "../lib/email/contact-constants";
import { submitContactAction, type ContactActionState } from "./actions";

const initialContactState: ContactActionState = {
  revision: 0,
  values: { name: "", email: "", topic: "", message: "" },
};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className="btn-primary"
      disabled={pending}
      aria-disabled={pending}
      style={{ width: "100%", justifyContent: "center" }}
    >
      {pending ? "Se trimite…" : "Trimite mesajul →"}
    </button>
  );
}

export function ContactForm() {
  const [state, formAction] = useActionState(submitContactAction, initialContactState);

  return (
    <form
      key={state.revision}
      className="form-card"
      action={formAction}
    >
      {state.ok && (
        <div className="form-msg-ok">
          ✓ Mesajul a fost trimis. Îți răspundem pe email în maxim 24h.
        </div>
      )}
      {state.error && <div className="form-msg-err" role="alert">{state.error}</div>}
      <div style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }} aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="form-grid-2">
        <div className="form-row">
          <label htmlFor="name">Nume</label>
          <input
            id="name"
            name="name"
            type="text"
            required
            minLength={2}
            maxLength={100}
            autoComplete="name"
            placeholder="Andrei Popescu"
            defaultValue={state.values.name}
            aria-describedby={state.fieldErrors?.name ? "name-error" : undefined}
          />
          {state.fieldErrors?.name && <p id="name-error" className="form-field-error">{state.fieldErrors.name}</p>}
        </div>
        <div className="form-row">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="tu@example.md"
            defaultValue={state.values.email}
            aria-describedby={state.fieldErrors?.email ? "email-error" : undefined}
          />
          {state.fieldErrors?.email && <p id="email-error" className="form-field-error">{state.fieldErrors.email}</p>}
        </div>
      </div>
      <div className="form-row">
        <label htmlFor="topic">Subiect</label>
        <select
          id="topic"
          name="topic"
          required
          defaultValue={state.values.topic}
          aria-describedby={state.fieldErrors?.topic ? "topic-error" : undefined}
        >
          <option value="" disabled>Alege un subiect</option>
          {CONTACT_TOPICS.map((topic) => <option key={topic} value={topic}>{topic}</option>)}
        </select>
        {state.fieldErrors?.topic && <p id="topic-error" className="form-field-error">{state.fieldErrors.topic}</p>}
      </div>
      <div className="form-row">
        <label htmlFor="message">Mesaj</label>
        <textarea
          id="message"
          name="message"
          required
          minLength={10}
          maxLength={4000}
          placeholder="Spune-ne ce te interesează…"
          defaultValue={state.values.message}
          aria-describedby={state.fieldErrors?.message ? "message-error" : undefined}
        />
        {state.fieldErrors?.message && <p id="message-error" className="form-field-error">{state.fieldErrors.message}</p>}
      </div>
      <SubmitButton />
      <p className="form-submit-status" aria-live="polite">
        {state.ok ? "Mesaj trimis." : state.error ?? ""}
      </p>
    </form>
  );
}
