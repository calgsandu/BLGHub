"use client";
import { useActionState } from "react";
import type { MatchView } from "../../../../lib/db/queries/matches";
import type { Commentary } from "../../../../lib/db/schema";
import { youtubeIdFromUrl } from "../../../../lib/tournament/live";
import { SubmitButton, ErrorMsg } from "../../../ui";
import { setMatchLive, setMatchStream, addCommentary, deleteCommentary, bumpScore, setExactScore, finalizeMatch, declareWinner, reopenMatchAction } from "./actions";

type ScoreMode = "score" | "winner_only";

function ScoreSide({
  m, tournamentId, slot, disabled,
}: {
  m: MatchView; tournamentId: number; slot: number; disabled: boolean;
}) {
  const p = m.participants.find((x) => x.slot === slot);
  const canScore = !disabled && !!p?.entryId;
  return (
    <div className="adm-score-side">
      <span className={`adm-score-name${p?.isWinner ? " is-winner" : ""}`}>{p?.name ?? "TBD"}</span>
      <div className="adm-score-ctrl">
        <form action={bumpScore.bind(null, m.id, tournamentId, slot, -1)}>
          <button type="submit" className="adm-score-btn" disabled={!canScore} aria-label="Scade scorul">−</button>
        </form>
        <span className="adm-score-val">{p?.score ?? 0}</span>
        <form action={bumpScore.bind(null, m.id, tournamentId, slot, 1)}>
          <button type="submit" className="adm-score-btn" disabled={!canScore} aria-label="Crește scorul">+</button>
        </form>
      </div>
    </div>
  );
}

function WinnerSide({
  m, tournamentId, slot, disabled,
}: {
  m: MatchView; tournamentId: number; slot: number; disabled: boolean;
}) {
  const p = m.participants.find((x) => x.slot === slot);
  const bothSet = m.participants.filter((x) => x.entryId).length === 2;
  const [state, action] = useActionState(declareWinner.bind(null, m.id, tournamentId, slot), {});
  return (
    <div className="adm-score-side">
      <span className={`adm-score-name${p?.isWinner ? " is-winner" : ""}`}>{p?.name ?? "TBD"}</span>
      {p?.isWinner ? (
        <span className="adm-winner-tag">Câștigător ✓</span>
      ) : (
        !disabled && (
          <form action={action}>
            <button type="submit" className="adm-btn adm-btn-sm adm-btn-ghost" disabled={!p?.entryId || !bothSet}>
              Declară câștigător
            </button>
            <ErrorMsg state={state} />
          </form>
        )
      )}
    </div>
  );
}

function ExactScoreForm({ m, tournamentId }: { m: MatchView; tournamentId: number }) {
  const [state, action] = useActionState(setExactScore.bind(null, m.id, tournamentId), {});
  const p1 = m.participants.find((x) => x.slot === 1);
  const p2 = m.participants.find((x) => x.slot === 2);
  return (
    <form action={action} className="adm-exact-score">
      <span className="adm-live-label">Scor exact</span>
      <div className="adm-exact-score-row">
        <input name="scoreA" type="number" min={0} inputMode="numeric" defaultValue={p1?.score ?? 0} aria-label="Scor 1" key={`a-${p1?.score}`} />
        <span className="sep">:</span>
        <input name="scoreB" type="number" min={0} inputMode="numeric" defaultValue={p2?.score ?? 0} aria-label="Scor 2" key={`b-${p2?.score}`} />
        <SubmitButton>Setează</SubmitButton>
      </div>
      <ErrorMsg state={state} />
    </form>
  );
}

export function MatchLiveCard({
  m, tournamentId, comments, scoreMode,
}: {
  m: MatchView;
  tournamentId: number;
  comments: Commentary[];
  scoreMode: ScoreMode;
}) {
  const [streamState, streamAction] = useActionState(setMatchStream.bind(null, m.id, tournamentId), {});
  const [cmtState, cmtAction] = useActionState(addCommentary.bind(null, m.id, tournamentId), {});
  const [finState, finAction] = useActionState(finalizeMatch.bind(null, m.id, tournamentId), {});
  const [reopenState, reopenAction, reopening] = useActionState(reopenMatchAction.bind(null, m.id, tournamentId), {});
  const isDone = m.status === "done";
  const isLive = m.status === "live";
  const ytId = youtubeIdFromUrl(m.streamUrl);
  const stage = m.roundLabel ?? `Runda ${m.round}`;
  const winnerOnly = scoreMode === "winner_only";

  return (
    <div className={`adm-live-card${isLive ? " is-live" : ""}`}>
      <div className="adm-live-head">
        <span className="adm-live-stage">{stage}{winnerOnly ? "" : `, BO${m.bestOf}`}</span>
        <span className={`adm-badge ${isLive ? "is-open" : isDone ? "is-past" : "is-tag"}`}>
          {isLive ? "LIVE" : isDone ? "Terminat" : "În așteptare"}
        </span>
      </div>

      <div className="adm-score-panel">
        {winnerOnly ? (
          <>
            <WinnerSide m={m} tournamentId={tournamentId} slot={1} disabled={isDone} />
            <span className="adm-score-vs">vs</span>
            <WinnerSide m={m} tournamentId={tournamentId} slot={2} disabled={isDone} />
          </>
        ) : (
          <>
            <ScoreSide m={m} tournamentId={tournamentId} slot={1} disabled={isDone} />
            <span className="adm-score-vs">vs</span>
            <ScoreSide m={m} tournamentId={tournamentId} slot={2} disabled={isDone} />
          </>
        )}
      </div>

      {!winnerOnly && !isDone && <ExactScoreForm m={m} tournamentId={tournamentId} />}

      {!isDone && (
        <div className="adm-live-actions">
          <form action={setMatchLive.bind(null, m.id, tournamentId, !isLive)}>
            <button type="submit" className={`adm-btn adm-btn-sm ${isLive ? "adm-btn-ghost" : "adm-btn-primary"}`}>
              {isLive ? "Oprește live" : "Pornește live"}
            </button>
          </form>
          {!winnerOnly && (
            <form action={finAction}>
              <button type="submit" className="adm-btn adm-btn-sm adm-btn-ghost">Finalizează meciul</button>
            </form>
          )}
        </div>
      )}
      {isDone && (
        <form action={reopenAction} className="adm-live-actions">
          <button type="submit" className="adm-btn adm-btn-sm adm-btn-ghost" disabled={reopening}>Rezultat greșit? Redeschide</button>
        </form>
      )}
      <ErrorMsg state={isDone ? reopenState : finState} />

      <div className="adm-live-section">
        <span className="adm-live-label">Stream</span>
        <form action={streamAction} className="adm-live-stream">
          <input name="streamUrl" defaultValue={m.streamUrl ?? ""} placeholder="https://youtube.com/watch?v=…" className="adm-input" />
          <SubmitButton>Salvează</SubmitButton>
          {ytId && <span className="adm-hint">YouTube ✓</span>}
          <ErrorMsg state={streamState} />
        </form>
      </div>

      <div className="adm-live-section adm-live-cmt">
        <span className="adm-live-label">Comentarii live, {comments.length}</span>
        <form action={cmtAction} className="adm-cmt-form">
          <textarea name="body" rows={2} placeholder="Play-by-play…" className="adm-input" />
          <select name="kind" className="adm-input adm-input-sm" defaultValue="info">
            <option value="info">Info</option>
            <option value="score">Scor</option>
            <option value="highlight">Highlight</option>
          </select>
          <SubmitButton>Adaugă</SubmitButton>
        </form>
        <ErrorMsg state={cmtState} />
        <ul className="adm-cmt-list">
          {comments.map((c) => (
            <li key={c.id} className={`adm-cmt-item kind-${c.kind}`}>
              <span className="adm-cmt-body">{c.body}</span>
              <form action={deleteCommentary.bind(null, c.id, tournamentId)}>
                <button type="submit" className="adm-cmt-del" aria-label="Șterge">×</button>
              </form>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
