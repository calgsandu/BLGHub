import { getCurrentUser } from "../../lib/auth/session";
import { getPlayerByUserId } from "../../lib/db/queries/account";
import { AccountHero, AccountTitle } from "../AccountHero";
import { ConnectionsCard } from "../ConnectionsCard";
import { ProfileForm } from "../ProfileForm";
import { SecurityForm } from "../SecurityForm";
import { EmailPreferencesForm } from "../EmailPreferencesForm";
import { getEmailPreferences } from "../../lib/email/preferences";

export const dynamic = "force-dynamic";
export const metadata = { title: "Setări cont", robots: { index: false } };

function connectionMessage(provider: string, status: string): { text: string; tone: string } | undefined {
  const messages: Record<string, { text: string; tone: string }> = {
    conectat: { text: `${provider} conectat cu succes.`, tone: "ok" },
    recuperat: { text: `${provider} conectat. Ți-am legat și istoricul din turneele BLG anterioare.`, tone: "ok" },
    esec: { text: `Conectarea ${provider} a eșuat. Încearcă din nou.`, tone: "err" },
    callback: { text: `${provider} nu a trimis codul OAuth înapoi.`, tone: "err" },
    state: { text: `${provider} OAuth a pierdut sesiunea temporară. Reîncearcă din același browser.`, tone: "err" },
    token: { text: `${provider} a refuzat schimbul de token. Verifică secretul și redirect URI.`, tone: "err" },
    userinfo: { text: `${provider} nu a returnat profilul utilizatorului. Verifică scope-urile OAuth.`, tone: "err" },
    profil: { text: "Profilul BLG nu există pentru acest cont. Reautentifică-te și încearcă din nou.", tone: "err" },
    duplicat: { text: `Acest cont ${provider} e deja legat de alt profil.`, tone: "err" },
    neconfigurat: { text: `${provider} OAuth nu e configurat pe server.`, tone: "err" },
  };
  return messages[status];
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ discord?: string; faceit?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) return null;

  const player = await getPlayerByUserId(user.id);
  const emailPreferences = player ? await getEmailPreferences(player.id) : null;
  const params = await searchParams;
  const feedback = [
    params.discord ? connectionMessage("Discord", params.discord) : undefined,
    params.faceit ? connectionMessage("FACEIT", params.faceit) : undefined,
  ].filter((message): message is { text: string; tone: string } => Boolean(message));

  return (
    <>
      <AccountHero>
        <AccountTitle title="Setări" />
      </AccountHero>

      <div className="ac-body ac-settings">
        <section className="ac-block" id="identitate" aria-labelledby="settings-identity">
          <div className="ac-block-head">
            <h2 className="ac-h" id="settings-identity">Profil</h2>
          </div>
          <ProfileForm
            email={user.email}
            name={player?.name ?? ""}
            phone={player?.phone ?? null}
            discord={player?.discord ?? null}
          />
        </section>

        <section className="ac-block" id="conexiuni" aria-labelledby="settings-connections">
          <div className="ac-block-head">
            <h2 className="ac-h" id="settings-connections">Conturi conectate</h2>
          </div>
          {feedback.length > 0 && (
            <ul className="ac-notices" aria-live="polite">
              {feedback.map((message) => (
                <li key={message.text} data-tone={message.tone}>{message.text}</li>
              ))}
            </ul>
          )}
          <ConnectionsCard
            discordUsername={player?.discord ?? null}
            faceit={
              player?.faceitId && player.faceitNickname
                ? { nickname: player.faceitNickname, elo: player.faceitElo, level: player.faceitSkillLevel }
                : null
            }
          />
        </section>

        <section className="ac-block" id="securitate" aria-labelledby="settings-security">
          <div className="ac-block-head">
            <h2 className="ac-h" id="settings-security">Parolă</h2>
          </div>
          <SecurityForm />
        </section>

        {emailPreferences && (
          <section className="ac-block" id="email" aria-labelledby="settings-email">
            <div className="ac-block-head">
              <h2 className="ac-h" id="settings-email">Emailuri</h2>
            </div>
            <EmailPreferencesForm preferences={emailPreferences} />
          </section>
        )}
      </div>
    </>
  );
}
