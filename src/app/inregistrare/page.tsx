import { redirect } from "next/navigation";

/** Fluxul vechi de înscriere a fost unificat pe /turnee/[slug]/inscriere. */
export default function InregistrarePage() {
  redirect("/turnee");
}
