"use client";
import { useActionState, useMemo, useState, startTransition } from "react";
import type { TournamentView } from "../lib/db/queries/tournaments";
import type { RosterRole } from "../lib/db/schema";
import { submitRegistration, type SubmitState, type RegistrationInput } from "./actions";

type Row = { nickname: string; steam: string; discord: string };
const emptyRow = (): Row => ({ nickname: "", steam: "", discord: "" });
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function RegisterForm({ tournaments }: { tournaments: TournamentView[] }) {
  const [state, formAction, pending] = useActionState<SubmitState, RegistrationInput>(
    submitRegistration,
    {},
  );

  const [step, setStep] = useState(0);
  const [stepError, setStepError] = useState<string | null>(null);

  // Step 1 — team / contact
  const [tournamentId, setTournamentId] = useState<number | "">("");
  const [teamName, setTeamName] = useState("");
  const [teamTag, setTeamTag] = useState("");
  const [teamLogoUrl, setTeamLogoUrl] = useState("");
  const [captainName, setCaptainName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactDiscord, setContactDiscord] = useState("");

  // Step 2 — roster
  const [mains, setMains] = useState<Row[]>(() => Array.from({ length: 5 }, emptyRow));
  const [subs, setSubs] = useState<Row[]>([]);
  const [captainIdx, setCaptainIdx] = useState(0);
  const [rulesAccepted, setRulesAccepted] = useState(false);

  const selected = useMemo(
    () => tournaments.find((t) => t.id === tournamentId),
    [tournaments, tournamentId],
  );
  const isTeam = selected?.mode !== "solo";
  const steps = isTeam ? ["Echipă", "Lot", "Confirmă"] : ["Jucător", "Confirmă"];
  const lastStep = steps.length - 1;

  function updateRow(list: Row[], setList: (r: Row[]) => void, i: number, key: keyof Row, val: string) {
    setList(list.map((r, idx) => (idx === i ? { ...r, [key]: val } : r)));
  }

  function validateStep(s: number): string | null {
    if (s === 0) {
      if (!selected) return "Alege turneul.";
      if (isTeam && !teamName.trim()) return "Numele echipei e obligatoriu.";
      if (!captainName.trim()) return isTeam ? "Numele căpitanului e obligatoriu." : "Numele / nick e obligatoriu.";
      if (!EMAIL_RE.test(contactEmail.trim())) return "Email de contact invalid.";
      return null;
    }
    if (isTeam && s === 1) {
      const filled = mains.filter((r) => r.nickname.trim());
      if (filled.length < 1) return "Adaugă cel puțin un jucător.";
      if (!mains[captainIdx]?.nickname.trim()) return "Căpitanul selectat trebuie să aibă un nickname.";
      return null;
    }
    return null;
  }

  function next() {
    const err = validateStep(step);
    if (err) { setStepError(err); return; }
    setStepError(null);
    setStep((s) => Math.min(s + 1, lastStep));
  }
  function back() {
    setStepError(null);
    setStep((s) => Math.max(s - 1, 0));
  }

  function buildPayload(): RegistrationInput {
    const roster = isTeam
      ? [
          ...mains
            .filter((r) => r.nickname.trim())
            .map((r, i): { nickname: string; steam: string; discord: string; role: RosterRole } => ({
              ...r,
              role: i === captainIdx ? "captain" : "player",
            })),
          ...subs
            .filter((r) => r.nickname.trim())
            .map((r): { nickname: string; steam: string; discord: string; role: RosterRole } => ({
              ...r,
              role: "sub",
            })),
        ]
      : [];
    // If captain row got filtered out (empty), promote first remaining.
    if (isTeam && !roster.some((r) => r.role === "captain") && roster[0]) roster[0].role = "captain";
    return {
      tournamentId: Number(tournamentId),
      teamName, teamTag, teamLogoUrl,
      captainName, contactEmail, contactPhone, contactDiscord,
      roster,
      rulesAccepted,
    };
  }

  function submit() {
    if (!rulesAccepted) { setStepError("Trebuie să accepți regulamentul."); return; }
    setStepError(null);
    const payload = buildPayload();
    startTransition(() => formAction(payload));
  }

  if (state.ok) {
    return (
      <div className="form-card" style={{ maxWidth: 720, textAlign: "center" }}>
        <div className="form-msg-ok" style={{ marginBottom: 0 }}>
          ✓ Înscriere primită. Echipa noastră o va verifica și vei primi confirmarea pe email / Discord.
        </div>
      </div>
    );
  }

  const dateStr = (t: TournamentView) =>
    t.startsAt
      ? t.startsAt.toLocaleDateString("ro-RO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
      : "—";

  return (
    <div className="form-card" style={{ maxWidth: 720 }}>
      {/* Stepper */}
      <div className="reg-steps">
        {steps.map((label, i) => (
          <div key={label} className={`reg-step${i === step ? " is-active" : ""}${i < step ? " is-done" : ""}`}>
            <span className="reg-step-num">{i < step ? "✓" : i + 1}</span>
            <span className="reg-step-label">{label}</span>
          </div>
        ))}
      </div>

      {(stepError || state.error) && (
        <div className="reg-error">{stepError ?? state.error}</div>
      )}

      {/* STEP 0 — team / contact */}
      {step === 0 && (
        <>
          <div className="form-row">
            <label htmlFor="tn">Turneu</label>
            <select
              id="tn" required value={tournamentId}
              onChange={(e) => setTournamentId(e.target.value ? Number(e.target.value) : "")}
            >
              <option value="" disabled>Alege turneul</option>
              {tournaments.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} · {dateStr(t)} · {t.mode === "solo" ? "solo" : "echipă"}
                </option>
              ))}
            </select>
          </div>

          {isTeam && (
            <div className="form-grid-2">
              <div className="form-row">
                <label htmlFor="team">Nume echipă</label>
                <input id="team" type="text" required value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="Nemesis MD" />
              </div>
              <div className="form-row">
                <label htmlFor="tag">Tag (3-5 litere)</label>
                <input id="tag" type="text" maxLength={5} value={teamTag} onChange={(e) => setTeamTag(e.target.value)} placeholder="NMSS" />
              </div>
            </div>
          )}

          {isTeam && (
            <div className="form-row">
              <label htmlFor="logo">URL logo echipă (opțional)</label>
              <input id="logo" type="url" value={teamLogoUrl} onChange={(e) => setTeamLogoUrl(e.target.value)} placeholder="https://…" />
            </div>
          )}

          <div className="form-grid-2">
            <div className="form-row">
              <label htmlFor="captain">{isTeam ? "Căpitan" : "Nume / Nick"}</label>
              <input id="captain" type="text" required value={captainName} onChange={(e) => setCaptainName(e.target.value)} placeholder="Andrei Popescu" />
            </div>
            <div className="form-row">
              <label htmlFor="email">Email contact</label>
              <input id="email" type="email" required value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="captain@example.md" />
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-row">
              <label htmlFor="phone">Telefon (opțional)</label>
              <input id="phone" type="tel" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="+373 …" />
            </div>
            <div className="form-row">
              <label htmlFor="discord">Discord</label>
              <input id="discord" type="text" value={contactDiscord} onChange={(e) => setContactDiscord(e.target.value)} placeholder="@andreipops" />
            </div>
          </div>
        </>
      )}

      {/* STEP 1 — roster (team only) */}
      {isTeam && step === 1 && (
        <>
          <RosterSection
            title="Jucători principali"
            rows={mains}
            captainIdx={captainIdx}
            onCaptain={setCaptainIdx}
            onChange={(i, k, v) => updateRow(mains, setMains, i, k, v)}
            onAdd={mains.length < 8 ? () => setMains([...mains, emptyRow()]) : undefined}
            onRemove={mains.length > 1 ? (i) => {
              setMains(mains.filter((_, idx) => idx !== i));
              if (captainIdx >= mains.length - 1) setCaptainIdx(0);
            } : undefined}
          />
          <RosterSection
            title="Rezerve (opțional, max 2)"
            rows={subs}
            onChange={(i, k, v) => updateRow(subs, setSubs, i, k, v)}
            onAdd={subs.length < 2 ? () => setSubs([...subs, emptyRow()]) : undefined}
            onRemove={(i) => setSubs(subs.filter((_, idx) => idx !== i))}
          />
        </>
      )}

      {/* LAST STEP — review + rules */}
      {step === lastStep && (
        <div className="reg-review">
          <ReviewRow k="Turneu" v={selected?.name ?? "—"} />
          {isTeam && <ReviewRow k="Echipă" v={`${teamName}${teamTag ? ` [${teamTag}]` : ""}`} />}
          <ReviewRow k={isTeam ? "Căpitan" : "Jucător"} v={captainName} />
          <ReviewRow k="Email" v={contactEmail} />
          {contactDiscord && <ReviewRow k="Discord" v={contactDiscord} />}
          {isTeam && (
            <ReviewRow
              k="Lot"
              v={mains.filter((r) => r.nickname.trim()).map((r, i) => (i === captainIdx ? `${r.nickname} (C)` : r.nickname)).join(", ")
                + (subs.filter((r) => r.nickname.trim()).length ? ` · rezerve: ${subs.filter((r) => r.nickname.trim()).map((r) => r.nickname).join(", ")}` : "")}
            />
          )}

          <label className="reg-rules">
            <input type="checkbox" checked={rulesAccepted} onChange={(e) => setRulesAccepted(e.target.checked)} />
            <span>Am citit și accept regulamentul + codul de conduită BLG Hub.</span>
          </label>
        </div>
      )}

      {/* Nav */}
      <div className="reg-nav">
        {step > 0 && (
          <button type="button" className="reg-btn-ghost" onClick={back} disabled={pending}>← Înapoi</button>
        )}
        {step < lastStep ? (
          <button type="button" className="btn-primary reg-btn-grow" onClick={next}>Continuă →</button>
        ) : (
          <button type="button" className="btn-primary reg-btn-grow" onClick={submit} disabled={pending}>
            {pending ? "Se trimite…" : "Trimite înscrierea →"}
          </button>
        )}
      </div>
    </div>
  );
}

function RosterSection({
  title, rows, captainIdx, onCaptain, onChange, onAdd, onRemove,
}: {
  title: string;
  rows: Row[];
  captainIdx?: number;
  onCaptain?: (i: number) => void;
  onChange: (i: number, key: keyof Row, val: string) => void;
  onAdd?: () => void;
  onRemove?: (i: number) => void;
}) {
  return (
    <div className="reg-roster">
      <div className="reg-roster-head">{title}</div>
      {rows.length === 0 && <div className="reg-roster-empty">Niciun jucător adăugat.</div>}
      {rows.map((r, i) => (
        <div key={i} className="reg-player">
          {onCaptain && (
            <label className="reg-cap" title="Căpitan">
              <input type="radio" name="captain-pick" checked={captainIdx === i} onChange={() => onCaptain(i)} />
              <span>C</span>
            </label>
          )}
          <input className="reg-pin" placeholder="Nickname" value={r.nickname} onChange={(e) => onChange(i, "nickname", e.target.value)} />
          <input className="reg-pin" placeholder="Steam / FACEIT" value={r.steam} onChange={(e) => onChange(i, "steam", e.target.value)} />
          <input className="reg-pin" placeholder="Discord" value={r.discord} onChange={(e) => onChange(i, "discord", e.target.value)} />
          {onRemove && (
            <button type="button" className="reg-rm" onClick={() => onRemove(i)} title="Elimină">×</button>
          )}
        </div>
      ))}
      {onAdd && (
        <button type="button" className="reg-add" onClick={onAdd}>+ Adaugă jucător</button>
      )}
    </div>
  );
}

function ReviewRow({ k, v }: { k: string; v: string }) {
  return (
    <div className="reg-review-row">
      <span className="reg-review-k">{k}</span>
      <span className="reg-review-v">{v}</span>
    </div>
  );
}
