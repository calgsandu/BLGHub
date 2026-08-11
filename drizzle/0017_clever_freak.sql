ALTER TABLE "tournaments" ADD COLUMN "counts_for_ranking" boolean DEFAULT true NOT NULL;
--> statement-breakpoint
-- Linia de start a clasamentului: tot ce există în momentul migrării e arhivă
-- pre-lansare. Turneele rămân publice cu jucători, bracket și rezultate, doar
-- că nu alimentează clasamentul. Turneele create de acum încolo contează.
UPDATE "tournaments" SET "counts_for_ranking" = false;
--> statement-breakpoint
-- Punctele deja acordate turneelor de arhivă. Reversibil: bifează la loc
-- „Contează la clasament" și rulează recalcularea — punctele se re-derivă din meciuri.
DELETE FROM "player_ranking_points"
WHERE "tournament_id" IN (SELECT "id" FROM "tournaments" WHERE "counts_for_ranking" = false);
