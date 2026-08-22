import { FormatForm } from "../FormatForm";
import { createFormat } from "../actions";

export const metadata = { title: "Format nou" };
export const dynamic = "force-dynamic";
export default function NewFormat() {
  return <div><h1>Format nou</h1><FormatForm action={createFormat} /></div>;
}
