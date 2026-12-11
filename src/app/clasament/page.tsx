import { pageMeta } from "../lib/seo";
import { ClasamentView } from "./ClasamentView";

export const revalidate = 60;

export const metadata = pageMeta({
  title: "Clasament FACEIT CS2 Moldova & BLG Index",
  path: "/clasament",
  description:
    "Clasamentul FACEIT CS2 al jucătorilor din Republica Moldova, actualizat din oră în oră, plus BLG Index și topul echipelor din turneele esports BLG Hub.",
});

export default function ClasamentPage() {
  return <ClasamentView activeSlug="cs2" />;
}
