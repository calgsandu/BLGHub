import { AtSign, Fingerprint, Link2, Mail } from "lucide-react";
import { getCurrentUser } from "../../lib/auth/session";
import { getPlayerByUserId } from "../../lib/db/queries/account";
import { AccountPageHeader } from "../AccountPageHeader";
import { ConnectionsCard } from "../ConnectionsCard";
import { ProfileForm } from "../ProfileForm";
import { SecurityForm } from "../SecurityForm";
import { EmailPreferencesForm } from "../EmailPreferencesForm";
import { getEmailPreferences } from "../../lib/email/preferences";

export const dynamic = "force-dynamic";
export const metadata = { title: "Setări cont - BLG Hub", robots: { index: false } };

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
    <div className="aw-page aw-settings-page">
      <AccountPageHeader
        index="04 / SYSTEM"
        title="Setări cont"
        description="Identitatea, conexiunile și accesul tău într-un singur loc."
      />

      <div className="aw-settings-layout">
        <aside className="aw-settings-index" aria-label="Secțiuni setări">
          <span>Index</span>
          <a href="#identitate"><AtSign size={15} aria-hidden /> Identitate <b>01</b></a>
          <a href="#conexiuni"><Link2 size={15} aria-hidden /> Conexiuni <b>02</b></a>
          <a href="#securitate"><Fingerprint size={15} aria-hidden /> Securitate <b>03</b></a>
          <a href="#email"><Mail size={15} aria-hidden /> Email <b>04</b></a>
        </aside>

        <div className="aw-settings-stack">
          <section className="aw-settings-section" id="identitate" aria-labelledby="settings-identity">
            <header>
              <span>01</span>
              <div><h2 id="settings-identity">Identitate</h2><p>Date folosite în roster și la înscriere.</p></div>
            </header>
            <ProfileForm
              email={user.email}
              name={player?.name ?? ""}
              phone={player?.phone ?? null}
              discord={player?.discord ?? null}
            />
          </section>

          <section className="aw-settings-section" id="conexiuni" aria-labelledby="settings-connections">
            <header>
              <span>02</span>
              <div><h2 id="settings-connections">Conexiuni</h2><p>Conturi verificate pentru turnee și statistici.</p></div>
            </header>
            {feedback.length > 0 && (
              <div className="aw-settings-feedback" aria-live="polite">
                {feedback.map((message) => (
                  <p key={message.text} data-tone={message.tone}>{message.text}</p>
                ))}
              </div>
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

          <section className="aw-settings-section" id="securitate" aria-labelledby="settings-security">
            <header>
              <span>03</span>
              <div><h2 id="settings-security">Securitate</h2><p>Schimbă parola contului curent.</p></div>
            </header>
            <SecurityForm />
          </section>

          {emailPreferences && (
            <section className="aw-settings-section" id="email" aria-labelledby="settings-email">
              <header>
                <span>04</span>
                <div><h2 id="settings-email">Email</h2><p>Alege notificările operaționale pe care vrei să le primești.</p></div>
              </header>
              <EmailPreferencesForm preferences={emailPreferences} />
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
