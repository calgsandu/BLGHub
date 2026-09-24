"use client";
import { useActionState, startTransition, useState } from "react";
import Link from "next/link";
import { Check, Copy, Crown, LogOut, RotateCcw, Send, ShieldAlert, UserRound, Users } from "lucide-react";
import { FaceitMark } from "../../../components/BrandMarks";
import { BlgAvatar } from "../../../components/BlgAvatar";
import { TeamBadge } from "../../../components/TeamBadge";
import {
  checkInMyEnrollment, leaveMySlot, startEnrollment, submitMyEnrollment,
  withdrawMyEnrollment, type EnrollActionState,
} from "./actions";

type SlotView = {
  id: number;
  role: "captain" | "player" | "sub";
  nickname: string | null;
  faceitNickname: string | null;
  faceitElo: number | null;
  faceitLevel: number | null;
  discord: string | null;
  confirmed: boolean;
  isMe: boolean;
  avatarConfig: unknown;
};

const ROLE_ICON = { captain: Crown, player: UserRound, sub: RotateCcw } as const;

const ROLE_LABEL = { captain: "căpitan", player: "jucător", sub: "rezervă" } as const;
const TIMELINE: Array<{ id: string; label: string }> = [
  { id: "draft", label: "Roster" },
  { id: "complete", label: "Complet" },
  { id: "pending", label: "În review" },
  { id: "approved", label: "Aprobat" },
  { id: "checked_in", label: "Check-in" },
];
const STATE_ALERTS: Record<string, { text: string; tone: "warn" | "err" | "ok" }> = {
  waitlisted: { text: "Turneul e plin, ești pe lista de așteptare. Te anunțăm când se eliberează un loc.", tone: "warn" },
  rejected: { text: "Înscrierea a fost respinsă.", tone: "err" },
  no_show: { text: "Check-in ratat — locul a fost eliberat.", tone: "err" },
};

export function EnrollTimeline({ state }: { state: string }) {
  const idx = TIMELINE.findIndex((s) => s.id === state);
  const alert = STATE_ALERTS[state];
  return (
    <div className="enr-progress-wrap">
      <ol className="enr-progress" aria-label="Starea înscrierii">
        {TIMELINE.map((s, i) => (
          <li
            key={s.id}
            className="enr-seg"
            data-done={idx >= 0 && i < idx}
            data-current={i === idx}
            aria-current={i === idx ? "step" : undefined}
          >
            <span className="enr-seg-bar" aria-hidden />
            <span className="enr-seg-label">
              {idx >= 0 && i < idx && <Check size={12} aria-hidden />}
              {s.label}
            </span>
          </li>
        ))}
      </ol>
      {alert && <p className={`enr-alert enr-alert-${alert.tone}`}>{alert.text}</p>}
    </div>
  );
}

function RulesCheck({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="enr-check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        Accept <Link href="/termeni" target="_blank">regulamentul</Link> și codul de conduită BLG Hub.
      </span>
    </label>
  );
}

export function StartEnrollment({
  tournamentId, mode, myTeams, playerLabel, ineligible,
}: {
  tournamentId: number;
  mode: "solo" | "team";
  myTeams: { id: number; name: string; tag: string | null }[];
  playerLabel: string;
  ineligible: string | null;
}) {
  const [state, dispatch, pending] = useActionState<
    EnrollActionState,
    { tournamentId: number; teamId?: number; rulesAccepted: boolean }
  >(startEnrollment, {});
  const [teamId, setTeamId] = useState<number | null>(myTeams[0]?.id ?? null);
  const [rules, setRules] = useState(false);

  if (ineligible) {
    return (
      <div className="enr-panel enr-blocked">
        <span className="enr-blocked-ico" aria-hidden><ShieldAlert size={22} /></span>
        <h2 className="enr-h">Nu te poți înscrie încă</h2>
        <p>{ineligible}</p>
        <Link href="/cont?tab=conturi" className="btn-primary btn-faceit">
          <FaceitMark />
          Leagă contul FACEIT
        </Link>
      </div>
    );
  }

  if (mode === "team" && myTeams.length === 0) {
    return (
      <div className="enr-panel enr-blocked">
        <span className="enr-blocked-ico" aria-hidden><Users size={22} /></span>
        <h2 className="enr-h">Ai nevoie de o echipă</h2>
        <p>Turneul e pe echipe. Creează echipa în cont, apoi revino aici.</p>
        <Link href="/cont/echipe/new" className="btn-primary">Creează echipa<span className="arrow">→</span></Link>
      </div>
    );
  }

  return (
    <div className="enr-panel">
      {state.error && <div className="reg-error">{state.error}</div>}

      {mode === "team" ? (
        <div className="enr-field">
          <h2 className="enr-h">Alege echipa</h2>
          <div className="enr-teams" role="radiogroup" aria-label="Echipă">
            {myTeams.map((t) => (
              <label key={t.id} className="enr-team-opt" data-checked={teamId === t.id}>
                <input
                  type="radio"
                  name="team"
                  checked={teamId === t.id}
                  onChange={() => setTeamId(t.id)}
                />
                <TeamBadge name={t.name} tag={t.tag} size={40} />
                <span className="enr-team-opt-name">
                  <b>{t.name}</b>
                  {t.tag && <span>[{t.tag}]</span>}
                </span>
                <span className="enr-team-opt-tick" aria-hidden><Check size={14} /></span>
              </label>
            ))}
          </div>
          <p className="enr-note">Primești un link de invitație; coechipierii își confirmă singuri locul.</p>
        </div>
      ) : (
        <div className="enr-field">
          <h2 className="enr-h">Te înscrii ca</h2>
          <div className="enr-me">
            <span className="enr-me-mono" aria-hidden>{playerLabel.slice(0, 2).toUpperCase()}</span>
            <b>{playerLabel}</b>
            <Link href="/cont" className="enr-me-edit">Editează profilul</Link>
          </div>
        </div>
      )}

      <RulesCheck checked={rules} onChange={setRules} />

      <button
        type="button"
        className="btn-primary enr-submit"
        disabled={pending || !rules || (mode === "team" && !teamId)}
        onClick={() =>
          startTransition(() =>
            dispatch({ tournamentId, teamId: mode === "team" ? (teamId ?? undefined) : undefined, rulesAccepted: rules }),
          )
        }
      >
        {pending ? "Se creează…" : mode === "team" ? "Pornește înscrierea echipei" : "Confirmă înscrierea"}
        <span className="arrow">→</span>
      </button>
    </div>
  );
}

export function EnrollmentDashboard({
  tournamentId, state, slots, inviteUrl, canManage, canSubmit, myToken, rosterMin, checkinOpen,
  teamName, teamTag, teamLogoUrl,
}: {
  tournamentId: number;
  state: string;
  slots: SlotView[];
  inviteUrl: string | null;
  canManage: boolean;
  canSubmit: boolean;
  myToken: string | null;
  rosterMin: number;
  checkinOpen: boolean;
  teamName: string | null;
  teamTag: string | null;
  teamLogoUrl: string | null;
}) {
  const [checkinState, checkinDispatch, checkingIn] = useActionState<EnrollActionState, { tournamentId: number }>(
    checkInMyEnrollment, {},
  );
  const [submitState, submitDispatch, submitting] = useActionState<EnrollActionState, { tournamentId: number }>(
    submitMyEnrollment, {},
  );
  const [withdrawState, withdrawDispatch, withdrawing] = useActionState<EnrollActionState, { tournamentId: number }>(
    withdrawMyEnrollment, {},
  );
  const [, leaveDispatch, leaving] = useActionState<EnrollActionState, { token: string }>(leaveMySlot, {});
  const [copied, setCopied] = useState(false);

  const confirmedCount = slots.filter((s) => s.confirmed && s.role !== "sub").length;
  const editable = state === "draft" || state === "complete";
  const isTeam = slots.length > 1;
  const showCheckin = state === "approved" && checkinOpen && canManage;

  return (
    <div className="enr-dash">
      {teamName && (
        <div className="enr-team-head">
          <TeamBadge name={teamName} tag={teamTag} logoUrl={teamLogoUrl} size={52} />
          <span className="enr-team-name">
            <b>{teamName}</b>
            {teamTag && <span className="team-tag">[{teamTag}]</span>}
          </span>
        </div>
      )}

      <EnrollTimeline state={state} />

      {(submitState.error || withdrawState.error || checkinState.error) && (
        <div className="reg-error">{submitState.error ?? withdrawState.error ?? checkinState.error}</div>
      )}

      {showCheckin && (
        <div className="enr-cta-panel">
          <p>Check-in-ul e deschis. Confirmă prezența, altfel locul se eliberează.</p>
          <button
            type="button"
            className="btn-primary"
            disabled={checkingIn}
            onClick={() => startTransition(() => checkinDispatch({ tournamentId }))}
          >
            <Check size={15} aria-hidden /> {checkingIn ? "Se confirmă…" : "Fă check-in"}
          </button>
        </div>
      )}

      {canManage && canSubmit && (
        <div className="enr-cta-panel">
          <p>Rosterul e complet. Trimite-l organizatorilor spre aprobare.</p>
          <button
            type="button"
            className="btn-primary"
            disabled={submitting}
            onClick={() => startTransition(() => submitDispatch({ tournamentId }))}
          >
            <Send size={15} aria-hidden /> {submitting ? "Se trimite…" : "Trimite spre aprobare"}
          </button>
        </div>
      )}

      {editable && inviteUrl && canManage && (
        <div className="enr-panel enr-invite">
          <h2 className="enr-h">Invită coechipierii</h2>
          <div className="enr-invite-row">
            <input
              className="enr-invite-url"
              readOnly
              value={inviteUrl}
              aria-label="Link de invitație"
              onFocus={(e) => e.currentTarget.select()}
            />
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                navigator.clipboard.writeText(inviteUrl);
                setCopied(true);
                setTimeout(() => setCopied(false), 1600);
              }}
            >
              {copied ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
              {copied ? "Copiat" : "Copiază"}
            </button>
          </div>
        </div>
      )}

      <div className="enr-panel enr-roster">
        <div className="enr-roster-head">
          <h2 className="enr-h">{isTeam ? "Roster" : "Înscrierea ta"}</h2>
          {isTeam && (
            <span className="enr-count">
              <b>{confirmedCount}</b>/{rosterMin} titulari
            </span>
          )}
        </div>
        {isTeam && (
          <span className="tnt-bar" aria-hidden>
            <span
              className="tnt-bar-fill"
              style={{ display: "block", width: `${Math.min(100, (confirmedCount / Math.max(1, rosterMin)) * 100)}%` }}
            />
          </span>
        )}
        <ul className="enr-slots" aria-label="Roster">
          {slots.map((s) => {
            const RoleIcon = ROLE_ICON[s.role];
            const empty = !s.nickname;
            return (
              <li key={s.id} className="enr-slot" data-confirmed={s.confirmed} data-empty={empty}>
                {s.avatarConfig || s.confirmed ? (
                  <span className="team-card-avatar">
                    <BlgAvatar config={s.avatarConfig} label="" />
                  </span>
                ) : (
                  <span className="enr-slot-icon" aria-hidden><RoleIcon size={15} /></span>
                )}
                <span className="enr-slot-main">
                  <b>{s.nickname ?? "Loc liber"}</b>
                  <span className="enr-slot-role">
                    {ROLE_LABEL[s.role]}{s.isMe ? ", tu" : ""}
                  </span>
                </span>
                {s.faceitElo != null && (
                  <span className="enr-slot-elo">
                    {s.faceitLevel != null && <span className={`lvl-badge lvl-${s.faceitLevel}`}>LVL {s.faceitLevel}</span>}
                    <b>{s.faceitElo}</b>
                  </span>
                )}
                <span className="enr-slot-status">
                  {s.confirmed ? (
                    <><Check size={14} aria-hidden /> Confirmat</>
                  ) : empty ? (
                    "Liber"
                  ) : (
                    "Așteaptă"
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {(canManage ? editable : editable && myToken) && (
        <div className="enr-danger">
          {canManage ? (
            <button
              type="button"
              className="enr-link-danger"
              disabled={withdrawing}
              onClick={() => {
                if (confirm("Retragi înscrierea? Locurile confirmate se pierd.")) {
                  startTransition(() => withdrawDispatch({ tournamentId }));
                }
              }}
            >
              Retrage înscrierea
            </button>
          ) : (
            <button
              type="button"
              className="enr-link-danger"
              disabled={leaving}
              onClick={() => startTransition(() => leaveDispatch({ token: myToken! }))}
            >
              <LogOut size={14} aria-hidden /> Părăsește rosterul
            </button>
          )}
        </div>
      )}
    </div>
  );
}
