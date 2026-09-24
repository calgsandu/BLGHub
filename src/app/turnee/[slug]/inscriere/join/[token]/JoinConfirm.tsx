"use client";
import { useActionState, startTransition } from "react";
import { useRouter } from "next/navigation";
import { joinByToken, type EnrollActionState } from "../../actions";

export function JoinConfirm({
  token, slug, playerLabel,
}: {
  token: string;
  slug: string;
  playerLabel: string;
}) {
  const router = useRouter();
  const [state, dispatch, pending] = useActionState<EnrollActionState, { token: string }>(
    async (prev, input) => {
      const res = await joinByToken(prev, input);
      if (res.ok) router.push(`/turnee/${slug}/inscriere`);
      return res;
    },
    {},
  );

  return (
    <>
      {state.error && <div className="reg-error">{state.error}</div>}
      <div className="enr-me">
        <span className="enr-me-mono" aria-hidden>{playerLabel.slice(0, 2).toUpperCase()}</span>
        <b>{playerLabel}</b>
        <span className="enr-me-edit">intri ca jucător</span>
      </div>
      <button
        type="button"
        className="btn-primary enr-submit"
        disabled={pending}
        onClick={() => startTransition(() => dispatch({ token }))}
      >
        {pending ? "Se confirmă…" : "Confirmă-ți locul"}
        <span className="arrow">→</span>
      </button>
    </>
  );
}
