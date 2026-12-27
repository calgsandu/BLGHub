import { FormatForm } from "../FormatForm";
import { createFormat } from "../actions";
import { requireAdmin } from "../../../lib/auth/session";

export const metadata = { title: "Format nou" };
export const dynamic = "force-dynamic";
export default async function NewFormat() {
  await requireAdmin();
  return <div><h1>Format nou</h1><FormatForm action={createFormat} /></div>;
}
