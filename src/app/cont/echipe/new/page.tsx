import { AccountHero, AccountTitle } from "../../AccountHero";
import { TeamCreateForm } from "./TeamCreateForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Echipă nouă", robots: { index: false } };

export default function NewTeamPage() {
  return (
    <>
      <AccountHero>
        <AccountTitle title="Echipă nouă" />
      </AccountHero>
      <div className="ac-body">
        <TeamCreateForm />
      </div>
    </>
  );
}
