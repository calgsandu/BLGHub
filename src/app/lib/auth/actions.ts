"use server";

import { redirect } from "next/navigation";
import { auth } from "./server";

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

  redirect("/admin");
}

export async function signOutAction(): Promise<void> {
  await auth.signOut();
  redirect("/autentificare");
}
