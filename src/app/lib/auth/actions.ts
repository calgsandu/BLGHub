"use server";

import { redirect } from "next/navigation";
import { auth } from "./server";
import { createOrLinkPlayer } from "./player";

export type AuthFormState = { error?: string };

export async function signInAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) {
    return { error: "Email și parolă sunt obligatorii." };
  }

  const { error } = await auth.signIn.email({ email, password });
  if (error) {
    return { error: error.message ?? "Email sau parolă greșite." };
  }

  redirect("/cont");
}

export async function signUpAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");

  if (!name || !email || !password) {
    return { error: "Toate câmpurile sunt obligatorii." };
  }
  if (password.length < 8) {
    return { error: "Parola trebuie să aibă cel puțin 8 caractere." };
  }
  if (password !== confirm) {
    return { error: "Parolele nu se potrivesc." };
  }

  const { data, error } = await auth.signUp.email({ email, password, name });
  if (error) {
    return { error: error.message ?? "Înregistrarea a eșuat." };
  }

  await createOrLinkPlayer(data.user.id, email, name);
  redirect("/cont");
}
// Logout is client-side (components/LogoutButton) — a server-action signOut throws
// "unexpected response from server" and leaves the client session cache stale.
