"use client";
import { useActionState, startTransition } from "react";
import { useRouter } from "next/navigation";
import { joinByToken, type EnrollActionState } from "../../actions";

export function JoinConfirm({
  token, slug, playerLabel, faceitLinked, discordLinked,
}: {
  token: string;
  slug: string;
  playerLabel: string;
  faceitLinked: boolean;
  discordLinked: boolean;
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
    <div>
      {state.error && <div className="reg-error">{state.error}</div>}
      <p style={{ fontSize: 14 }}>
        Îți confirmi locul ca <strong>{playerLabel}</strong>
        {faceitLinked && <span className="enr-badge" data-on> FACEIT ✓</span>}
        {discordLinked && <span className="enr-badge" data-on> Discord ✓</span>}
      </p>
      <button
        type="button"
        className="btn-primary"
        style={{ width: "100%", justifyContent: "center" }}
        disabled={pending}
        onClick={() => startTransition(() => dispatch({ token }))}
      >
        {pending ? "Se confirmă…" : "Confirmă-ți locul →"}
      </button>
    </div>
  );
}
