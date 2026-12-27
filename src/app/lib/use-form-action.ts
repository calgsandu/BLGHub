"use client";
import { startTransition, useActionState, type FormEvent } from "react";

/**
 * useActionState pentru formulare cu text. React golește câmpurile după orice acțiune, și când
 * serverul întoarce o eroare, deci un articol sau un email scris s-ar pierde. Trimis din
 * onSubmit, formularul rămâne cum l-a lăsat omul. `action` rămâne pentru browserul fără JS.
 */
export function useFormAction<S>(action: (prev: Awaited<S>, fd: FormData) => S | Promise<S>, initial: Awaited<S>) {
  const [state, dispatch, pending] = useActionState(action, initial);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  };
  return [state, { action: dispatch, onSubmit }, pending] as const;
}
