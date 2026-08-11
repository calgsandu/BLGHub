"use client";
import Image from "next/image";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import {
  subscribeNewsletterAction,
  type NewsletterActionState,
} from "../newsletter/actions";

const initialNewsletterState: NewsletterActionState = { status: "idle", message: "" };

function SubscribeButton() {
  const { pending } = useFormStatus();

  return (
    <button type="submit" disabled={pending} aria-disabled={pending}>
      {pending ? "Se trimite…" : "Abonează-mă"}
    </button>
  );
}

export function Newsletter() {
  const [state, formAction] = useActionState(subscribeNewsletterAction, initialNewsletterState);

  return (
    <section className="ls-section">
      <div className="news-card">
        <Image src="/art/invader.svg" alt="" aria-hidden width={130} height={130} className="news-mascot" />
        <div>
          <h2 className="ls-title">Stai în priză</h2>
          <p className="ls-sub">Turnee și rezultate, săptămânal.</p>
        </div>
        <form className="news-form" action={formAction}>
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="tu@example.md"
            aria-label="Adresa de email"
          />
          <SubscribeButton />
          <p
            className={`news-status${state.status === "error" ? " is-error" : ""}`}
            aria-live="polite"
          >
            {state.message}
          </p>
        </form>
      </div>
    </section>
  );
}
