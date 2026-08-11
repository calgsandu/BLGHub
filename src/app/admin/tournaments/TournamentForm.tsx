"use client";
import { useActionState } from "react";
import { Field, SubmitButton, ErrorMsg } from "../ui";
import { ImageUpload } from "../../components/ImageUpload";
import type { ActionState } from "../../lib/admin/validation";
import { galleryToText } from "../../lib/admin/gallery";
import type { Game, TournamentFormat, Player, Team, Tournament } from "../../lib/db/schema";

export function TournamentForm({
  action,
  games,
  formats,
  players,
  teams,
  tournament,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  games: Game[];
  formats: TournamentFormat[];
  players: Player[];
  teams: Team[];
  tournament?: Tournament;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(action, {});

  function toLocalInput(d: Date | null | undefined): string {
    if (!d) return "";
    const dt = new Date(d);
    return new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }
  const startsAtDefault = toLocalInput(tournament?.startsAt) || undefined;

  return (
    <form action={formAction} className="adm-form wide adm-card adm-card-pad">
      <ErrorMsg state={state} />

      <Field label="Nume" name="name" required defaultValue={tournament?.name} />
      <Field label="Slug (opțional)" name="slug" defaultValue={tournament?.slug} placeholder="se generează din nume" />

      <div className="adm-field">
        <label htmlFor="description">Descriere</label>
        <textarea id="description" name="description" rows={3} defaultValue={tournament?.description ?? ""} placeholder="Scurtă descriere a turneului" />
      </div>

      <div className="adm-grid-2">
        <div className="adm-field">
          <label htmlFor="gameId">Joc</label>
          <select id="gameId" name="gameId" defaultValue={tournament?.gameId ?? undefined}>
            {games.map((g) => (<option key={g.id} value={g.id}>{g.name}</option>))}
          </select>
        </div>
        <div className="adm-field">
          <label htmlFor="formatId">Format</label>
          <select id="formatId" name="formatId" defaultValue={tournament?.formatId ?? ""}>
            <option value="">— fără format —</option>
            {formats.map((f) => (<option key={f.id} value={f.id}>{f.name}</option>))}
          </select>
        </div>
      </div>

      <div className="adm-grid-2">
        <div className="adm-field">
          <label htmlFor="mode">Mod</label>
          <select id="mode" name="mode" defaultValue={tournament?.mode ?? "team"}>
            <option value="team">Echipe</option>
            <option value="solo">Solo</option>
          </select>
        </div>
        <div className="adm-field">
          <label htmlFor="status">Status</label>
          <select id="status" name="status" defaultValue={tournament?.status ?? "open"}>
            <option value="open">Deschis</option>
            <option value="closing">Se închide</option>
            <option value="full">Plin</option>
            <option value="past">Trecut</option>
          </select>
        </div>
      </div>

      <div className="adm-grid-2">
        <div className="adm-field">
          <label htmlFor="scoreMode">Mod scor</label>
          <select id="scoreMode" name="scoreMode" defaultValue={tournament?.scoreMode ?? "score"}>
            <option value="score">Cu scor (ex. 2 – 1)</option>
            <option value="winner_only">Doar câștigător (fără scor, ex. UFC)</option>
          </select>
        </div>
        <Field label="Data începerii" name="startsAt" type="datetime-local" defaultValue={startsAtDefault} />
      </div>

      <label className="adm-check">
        <input type="checkbox" name="countsForRanking" defaultChecked={tournament?.countsForRanking ?? true} />
        {" "}Contează la clasament (debifat = turneu de arhivă, rămâne public dar nu dă puncte)
      </label>

      <Field label="Premiu" name="prize" defaultValue={tournament?.prize} placeholder="50 000 MDL" />

      <Field label="Locuri maxime" name="maxSlots" type="number" defaultValue={tournament?.maxSlots ?? ""} />

      <div className="adm-grid-2">
        <Field label="Titulari minim (implicit 5)" name="rosterMin" type="number" defaultValue={tournament?.rosterMin ?? ""} placeholder="5" />
        <Field label="Titulari maxim (implicit 5)" name="rosterMax" type="number" defaultValue={tournament?.rosterMax ?? ""} placeholder="5" />
      </div>
      <Field label="Rezerve maxim (implicit 2)" name="subsMax" type="number" defaultValue={tournament?.subsMax ?? ""} placeholder="2" />

      <details className="adm-details">
        <summary>Detalii extra — imagine, locație, FACEIT</summary>
        <div className="adm-details-body">
          <div className="adm-field">
            <label>Imagine principală</label>
            <ImageUpload name="imageUrl" folder="tournaments" defaultValue={tournament?.imageUrl} />
          </div>
          <Field label="Locație" name="location" defaultValue={tournament?.location ?? ""} placeholder="Chișinău" />
          <div className="adm-grid-2">
            <Field
              label="FACEIT Championship ID"
              name="faceitChampionshipId"
              defaultValue={tournament?.faceitChampionshipId ?? ""}
              placeholder="ex: 1a2b3c4d-..."
            />
            <Field
              label="FACEIT game key (opțional)"
              name="faceitGameKey"
              defaultValue={tournament?.faceitGameKey ?? ""}
              placeholder="cs2"
            />
          </div>
        </div>
      </details>

      <details className="adm-details">
        <summary>După turneu — câștigători, recap, galerie</summary>
        <div className="adm-details-body">
          <div className="adm-grid-2">
            <div className="adm-field">
              <label htmlFor="winnerPlayerId">Câștigător (jucător)</label>
              <select id="winnerPlayerId" name="winnerPlayerId" defaultValue={tournament?.winnerPlayerId ?? ""}>
                <option value="">— niciunul —</option>
                {players.map((p) => (<option key={p.id} value={p.id}>{p.name}</option>))}
              </select>
            </div>
            <div className="adm-field">
              <label htmlFor="winnerTeamId">Câștigător (echipă)</label>
              <select id="winnerTeamId" name="winnerTeamId" defaultValue={tournament?.winnerTeamId ?? ""}>
                <option value="">— nicio echipă —</option>
                {teams.map((t) => (<option key={t.id} value={t.id}>{t.name}</option>))}
              </select>
            </div>
          </div>
          <div className="adm-field">
            <label htmlFor="recap">Recap (cum a decurs — un paragraf per rând gol)</label>
            <textarea id="recap" name="recap" rows={5} defaultValue={tournament?.recap ?? ""} placeholder="Scrie cum a decurs turneul, momentele cheie, finala..." />
          </div>
          <div className="adm-field">
            <label htmlFor="gallery">Galerie (un rând per imagine: URL | descriere)</label>
            <textarea
              id="gallery"
              name="gallery"
              rows={4}
              defaultValue={galleryToText(tournament?.gallery)}
              placeholder={"/ig/foto1.jpg | Finala 1v1\nhttps://.../foto2.jpg | Premiere"}
            />
          </div>
        </div>
      </details>

      <div className="adm-form-actions"><SubmitButton>{tournament ? "Salvează" : "Adaugă turneu"}</SubmitButton></div>
    </form>
  );
}
