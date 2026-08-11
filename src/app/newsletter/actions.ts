"use server";

import { requestNewsletterSubscription } from "../lib/email/newsletter";
import { requestIp } from "../lib/request-ip";

export type NewsletterActionState = {
  status: "idle" | "success" | "error";
  message: string;
};

export async function subscribeNewsletterAction(
  _previousState: NewsletterActionState,
  formData: FormData,
): Promise<NewsletterActionState> {
  const email = String(formData.get("email") ?? "");
  const ip = await requestIp();

  try {
    await requestNewsletterSubscription(email, { ip, source: "homepage" });
    return {
      status: "success",
      message: "Dacă adresa este validă, vei primi imediat un link de confirmare.",
    };
  } catch {
    return {
      status: "error",
      message: "Abonarea nu este disponibilă momentan. Încearcă din nou puțin mai târziu.",
    };
  }
}
