"use client";
import { useActionState } from "react";
import type { MatchView } from "../../../../lib/db/queries/matches";
import type { Commentary } from "../../../../lib/db/schema";
import { youtubeIdFromUrl } from "../../../../lib/tournament/live";
import { SubmitButton, ErrorMsg } from "../../../ui";
import { setMatchLive, setMatchStream, addCommentary, deleteCommentary } from "./actions";

export function MatchLiveCard({
  m, tournamentId, comments,
}: {
  m: MatchView;
  tournamentId: number;
  comments: Commentary[];
}) {
  const p1 = m.participants.find((p) => p.slot === 1);
  const p2 = m.participants.find((p) => p.slot === 2);
  const [streamState, streamAction] = useActionState(setMatchStream.bind(null, m.id, tournamentId), {});
  const [cmtState, cmtAction] = useActionState(addCommentary.bind(null, m.id, tournamentId), {});
  const isDone = m.status === "done";
  const isLive = m.status === "live";
  const ytId = youtubeIdFromUrl(m.streamUrl);

  return (
    <div className={`adm-live-card${isLive ? " is-live" : ""}`}>
      <div className="adm-live-head">
        <div className="adm-live-teams">
          <span>{p1?.name ?? "TBD"} <b>{p1?.score ?? "–"}</b></span>
          <span className="vs">vs</span>
          <span><b>{p2?.score ?? "–"}</b> {p2?.name ?? "TBD"}</span>
        </div>
        <span className={`adm-badge ${isLive ? "is-open" : isDone ? "is-past" : "is-tag"}`}>
          {isLive ? "LIVE" : isDone ? "Terminat" : "În așteptare"}
        </span>
      </div>

      {!isDone && (
        <form action={setMatchLive.bind(null, m.id, tournamentId, !isLive)}>
          <button type="submit" className={`adm-btn adm-btn-sm ${isLive ? "adm-btn-ghost" : "adm-btn-primary"}`}>
            {isLive ? "Oprește live" : "Marchează live"}
          </button>
        </form>
      )}

      <form action={streamAction} className="adm-live-stream">
        <input name="streamUrl" defaultValue={m.streamUrl ?? ""} placeholder="https://youtube.com/watch?v=…" className="adm-input" />
        <SubmitButton>Salvează stream</SubmitButton>
        {ytId && <span className="adm-hint">YouTube ✓</span>}
        <ErrorMsg state={streamState} />
      </form>

      <div className="adm-live-cmt">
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
