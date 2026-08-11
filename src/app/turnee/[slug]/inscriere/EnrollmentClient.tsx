"use client";
import { useActionState, startTransition, useState } from "react";
import Link from "next/link";
import { Check, Copy, Crown, LogOut, RotateCcw, Send, UserRound } from "lucide-react";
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
  waitlisted: { text: "Turneul e plin — ești pe lista de așteptare. Te anunțăm când se eliberează un loc.", tone: "warn" },
  rejected: { text: "Înscrierea a fost respinsă.", tone: "err" },
  no_show: { text: "Check-in ratat — locul a fost eliberat.", tone: "err" },
};

export function EnrollTimeline({ state }: { state: string }) {
  const idx = TIMELINE.findIndex((s) => s.id === state);
  const alert = STATE_ALERTS[state];
  return (
    <div>
      <ol className="enr-timeline" aria-label="Starea înscrierii">
        {TIMELINE.map((s, i) => (
          <li
            key={s.id}
            className="enr-step"
            data-done={idx >= 0 && i < idx}
            data-current={i === idx}
          >
            <span className="enr-step-dot" aria-hidden>{idx >= 0 && i < idx ? "✓" : i + 1}</span>
            <span className="enr-step-label">{s.label}</span>
          </li>
        ))}
      </ol>
      {alert && <p className={`enr-alert enr-alert-${alert.tone}`}>{alert.text}</p>}
    </div>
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
      <div className="form-card" style={{ maxWidth: 560 }}>
        <div className="reg-error">{ineligible}</div>
        <Link href="/cont?tab=conturi" className="btn-primary btn-faceit" style={{ display: "inline-flex" }}>
          <FaceitMark />
          Leagă contul FACEIT
        </Link>
      </div>
    );
  }

  return (
    <div className="form-card" style={{ maxWidth: 560 }}>
      {state.error && <div className="reg-error">{state.error}</div>}

      {mode === "team" ? (
        myTeams.length === 0 ? (
          <p style={{ color: "var(--fg-3)", marginBottom: 16 }}>
            Nu ai nicio echipă.{" "}
            <Link href="/cont/echipe/new" style={{ color: "var(--blg-purple-300)" }}>Creează una →</Link>
          </p>
        ) : (
          <div className="form-row" style={{ marginBottom: 16 }}>
            <label>Echipă</label>
            <select value={teamId ?? ""} onChange={(e) => setTeamId(Number(e.target.value))}>
              {myTeams.map((t) => (
                <option key={t.id} value={t.id}>{t.name}{t.tag ? ` [${t.tag}]` : ""}</option>
              ))}
            </select>
            <p className="caption" style={{ color: "var(--fg-4)", marginTop: 8 }}>
              Coechipierii primesc link de invitație și își confirmă singuri locul, cu datele din contul lor.
            </p>
          </div>
        )
      ) : (
        <p style={{ marginBottom: 16, fontSize: 14 }}>
          Te înscrii ca <strong>{playerLabel}</strong> — datele vin din profilul tău.
        </p>
      )}

      <label style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 20, fontSize: 14 }}>
        <input type="checkbox" checked={rules} onChange={(e) => setRules(e.target.checked)} />
        <span>Am citit și accept regulamentul și codul de conduită BLG Hub.</span>
      </label>

      <button
        type="button"
        className="btn-primary"
        style={{ width: "100%", justifyContent: "center" }}
        disabled={pending || !rules || (mode === "team" && !teamId)}
        onClick={() =>
          startTransition(() =>
            dispatch({ tournamentId, teamId: mode === "team" ? (teamId ?? undefined) : undefined, rulesAccepted: rules }),
          )
        }
      >
        {pending ? "Se creează…" : mode === "team" ? "Pornește înscrierea echipei →" : "Confirmă înscrierea →"}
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

  return (
    <div className="enr-dash">
      {teamName && (
        <div className="enr-team-head">
          <TeamBadge name={teamName} tag={teamTag} logoUrl={teamLogoUrl} size={44} />
          <span className="enr-team-name">
            <b>{teamName}</b>
            {teamTag && <span className="team-tag">[{teamTag}]</span>}
          </span>
        </div>
      )}
      <EnrollTimeline state={state} />
      {(submitState.error || withdrawState.error) && (
        <div className="reg-error">{submitState.error ?? withdrawState.error}</div>
      )}

      <div className="enr-slots" role="list" aria-label="Roster">
        {slots.map((s) => {
          const RoleIcon = ROLE_ICON[s.role];
          return (
            <div key={s.id} className="enr-slot" role="listitem" data-confirmed={s.confirmed}>
              {s.avatarConfig || s.confirmed ? (
                <span className="team-card-avatar">
                  <BlgAvatar config={s.avatarConfig} label="" />
                </span>
              ) : (
                <span className="enr-slot-icon" aria-hidden><UserRound size={15} /></span>
              )}
              <span className="enr-slot-main">
                <b>{s.nickname ?? "Loc liber"}</b>
                <span className="enr-slot-role">
                  <RoleIcon size={11} aria-hidden style={{ verticalAlign: "-1px" }} /> {ROLE_LABEL[s.role]}
                  {s.isMe ? " · tu" : ""}
                </span>
              </span>
              <span className="enr-slot-badges">
                {s.faceitElo != null && <span className="pl-elo">{s.faceitElo}</span>}
                {s.faceitLevel != null && <span className={`lvl-badge lvl-${s.faceitLevel}`}>LVL {s.faceitLevel}</span>}
                {s.faceitNickname && <span className="enr-badge" data-on>FACEIT ✓</span>}
                {s.discord && <span className="enr-badge" data-on>Discord ✓</span>}
                {s.confirmed && <span className="enr-slot-check" aria-label="Confirmat"><Check size={13} /></span>}
                {!s.confirmed && <span className="enr-badge">așteaptă confirmarea</span>}
              </span>
            </div>
          );
        })}
      </div>
      <p className="caption" style={{ color: "var(--fg-4)" }}>
        {confirmedCount}/{rosterMin} titulari confirmați{state === "draft" ? " — rosterul nu e complet" : ""}.
      </p>

      {editable && inviteUrl && canManage && (
        <div className="enr-invite">
          <span className="enr-invite-url">{inviteUrl}</span>
          <button
            type="button"
            className="acc-btn acc-btn-sm"
            onClick={() => {
              navigator.clipboard.writeText(inviteUrl);
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            }}
          >
            <Copy size={14} aria-hidden /> {copied ? "Copiat!" : "Copiază linkul"}
          </button>
        </div>
      )}

      {checkinState.error && <div className="reg-error">{checkinState.error}</div>}
      {state === "approved" && checkinOpen && canManage && (
        <div className="enr-alert enr-alert-warn" role="status">
          Check-in-ul e deschis — confirmă prezența echipei, altfel locul se eliberează.
        </div>
      )}

      <div className="enr-actions">
        {state === "approved" && checkinOpen && canManage && (
          <button
            type="button"
            className="btn-primary"
            disabled={checkingIn}
            onClick={() => startTransition(() => checkinDispatch({ tournamentId }))}
          >
            <Check size={15} aria-hidden /> {checkingIn ? "Se confirmă…" : "Check-in"}
          </button>
        )}
        {canManage && canSubmit && (
          <button
            type="button"
            className="btn-primary"
            disabled={submitting}
            onClick={() => startTransition(() => submitDispatch({ tournamentId }))}
          >
            <Send size={15} aria-hidden /> {submitting ? "Se trimite…" : "Trimite spre aprobare"}
          </button>
        )}
        {canManage && editable && (
          <button
            type="button"
            className="acc-btn-ghost"
            disabled={withdrawing}
            onClick={() => startTransition(() => withdrawDispatch({ tournamentId }))}
          >
            Retrage înscrierea
          </button>
        )}
        {!canManage && editable && myToken && (
          <button
            type="button"
            className="acc-btn-ghost"
            disabled={leaving}
            onClick={() => startTransition(() => leaveDispatch({ token: myToken }))}
          >
            <LogOut size={14} aria-hidden /> Părăsește rosterul
          </button>
        )}
      </div>
    </div>
  );
}
