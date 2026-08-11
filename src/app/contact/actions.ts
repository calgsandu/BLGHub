"use server";

import {
  submitContactMessage,
  type ContactFieldErrors,
} from "../lib/email/contact";
import { requestIp } from "../lib/request-ip";

export type ContactActionState = {
  revision: number;
  ok?: true;
  error?: string;
  fieldErrors?: ContactFieldErrors;
  values: { name: string; email: string; topic: string; message: string };
};

const emptyValues = { name: "", email: "", topic: "", message: "" };

export async function submitContactAction(
  previousState: ContactActionState,
  formData: FormData,
): Promise<ContactActionState> {
  const ip = await requestIp();

  try {
    const values = {
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      topic: String(formData.get("topic") ?? ""),
      message: String(formData.get("message") ?? ""),
    };
    const result = await submitContactMessage({
      ...values,
      website: String(formData.get("website") ?? ""),
    }, { ip });

    return result.ok
      ? { revision: previousState.revision + 1, ok: true, values: emptyValues }
      : { revision: previousState.revision + 1, fieldErrors: result.fieldErrors, values };
  } catch {
    return {
      revision: previousState.revision + 1,
      error: "Mesajul nu a putut fi trimis momentan. Încearcă din nou.",
      values: {
        name: String(formData.get("name") ?? ""),
        email: String(formData.get("email") ?? ""),
        topic: String(formData.get("topic") ?? ""),
        message: String(formData.get("message") ?? ""),
      },
    };
  }
}
