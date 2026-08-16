import { AccountPageHeader } from "../../AccountPageHeader";
import { TeamCreateForm } from "./TeamCreateForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Echipă nouă", robots: { index: false } };

export default function NewTeamPage() {
  return (
    <div className="aw-page aw-new-team-page">
      <AccountPageHeader
        title="Echipă nouă"
        description="Configurează semnalul echipei. Rosterul îl construiești imediat după creare."
        backHref="/cont/echipe"
      />
      <TeamCreateForm />
    </div>
  );
}
