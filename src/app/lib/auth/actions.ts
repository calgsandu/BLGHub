"use server";

import { redirect } from "next/navigation";
import { auth } from "./server";
import { createOrLinkPlayer } from "./player";
import { getEmailConfig } from "../email/config";
import { logEmailFailure } from "../email/events";
import { checkEmailAndIpLimit, type PublicRateLimitScope } from "../email/rate-limit";
import { requestIp } from "../request-ip";
import { safeNext } from "./next";

export type AuthFormState = { error?: string };
export type AuthEmailActionState = { error?: string; ok?: true };

const THROTTLED = "Prea multe încercări. Așteaptă câteva minute și reîncearcă.";
const AUTH_DOWN = "Serviciul de autentificare nu răspunde. Încearcă din nou peste un minut.";

/**
 * Throttles credential endpoints on email + client IP.
 *
 * Fails open: Neon Auth lives outside our database, so a Postgres outage must not
 * become a site-wide lockout. The trade is a rate limit that lapses exactly while
 * the DB is down; the alternative locks every user out of a working auth service.
 */
async function allowAuthAttempt(
  scope: PublicRateLimitScope,
  email: string,
  perEmail = 8,
  windowMs = 15 * 60_000,
): Promise<boolean> {
  try {
    return await checkEmailAndIpLimit({ scope, email, ip: await requestIp(), limit: perEmail, windowMs });
  } catch {
    return true;
  }
}

export async function signInAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) {
    return { error: "Email și parolă sunt obligatorii." };
  }
  if (!(await allowAuthAttempt("auth-signin", email.toLowerCase()))) {
    return { error: THROTTLED };
  }

  const { error } = await auth.signIn.email({ email, password });
  if (error) {
    return { error: (error.status ?? 0) >= 500 ? AUTH_DOWN : "Email sau parolă greșite." };
  }

  redirect(safeNext(formData.get("redirect")));
}

export async function signUpAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const name = String(formData.get("name") ?? "").trim().slice(0, 60);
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
  if (!(await allowAuthAttempt("auth-signup", email.toLowerCase()))) {
    return { error: THROTTLED };
  }

  const { data, error } = await auth.signUp.email({ email, password, name });
  if (error) {
    // Does not say which: confirming that an address has an account is a leak.
    return {
      error: (error.status ?? 0) >= 500
        ? AUTH_DOWN
        : "Contul nu a putut fi creat. Dacă ai deja unul, autentifică-te sau resetează parola.",
    };
  }

  await createOrLinkPlayer({ id: data.user.id, email, name });
  const next = safeNext(formData.get("redirect"));
  await auth.sendVerificationEmail({
    email,
    // Prin /cont, ca la Google: acolo proxy-ul Neon Auth pune sesiunea, apoi ?next duce mai departe.
    callbackURL: `${getEmailConfig().siteUrl}/cont${next === "/cont" ? "" : `?next=${encodeURIComponent(next)}`}`,
  }).catch(logEmailFailure);
  redirect(`/autentificare/verifica?email=${encodeURIComponent(email)}`);
}

export async function requestPasswordResetAction(
  _prev: AuthEmailActionState,
  formData: FormData,
): Promise<AuthEmailActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return { ok: true };

  try {
    if (await allowAuthAttempt("auth-reset", email, 3, 30 * 60_000)) {
      await auth.requestPasswordReset({
        email,
        redirectTo: `${getEmailConfig().siteUrl}/autentificare/resetare`,
      });
    }
  } catch {
    // The public response stays neutral to avoid account enumeration.
  }
  return { ok: true };
}

export async function resetPasswordAction(
  _prev: AuthEmailActionState,
  formData: FormData,
): Promise<AuthEmailActionState> {
  const token = String(formData.get("token") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  if (!token) return { error: "Linkul de resetare este invalid sau a expirat." };
  if (newPassword.length < 8) return { error: "Parola trebuie să aibă cel puțin 8 caractere." };
  if (newPassword !== confirmPassword) return { error: "Parolele nu se potrivesc." };

  try {
    const { error } = await auth.resetPassword({ newPassword, token });
    if (error) return { error: "Linkul de resetare este invalid sau a expirat." };
    return { ok: true };
  } catch {
    return { error: "Parola nu a putut fi resetată momentan." };
  }
}

export async function resendVerificationAction(
  _prev: AuthEmailActionState,
  formData: FormData,
): Promise<AuthEmailActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return { ok: true };

  try {
    if (await allowAuthAttempt("auth-verification", email, 3, 30 * 60_000)) {
      await auth.sendVerificationEmail({
        email,
        callbackURL: `${getEmailConfig().siteUrl}/cont`,
      });
    }
  } catch {
    // Keep the response neutral for both unknown and unavailable accounts.
  }
  return { ok: true };
}
// Logout is client-side (components/LogoutButton) — a server-action signOut throws
// "unexpected response from server" and leaves the client session cache stale.
