import { revalidatePath } from "next/cache";

/**
 * Purge every cached page after a content edit.
 *
 * Public pages are ISR (15s–5m), so without this an admin save is invisible
 * until the TTL expires. The per-route `revalidatePath` calls this replaces kept
 * missing routes — editing a tournament refreshed only /admin/tournaments, so
 * the new hero image sat behind /turnee's 60s cache, and a game image edit
 * behind /jocuri's 5m one. Content edits are rare; the fast-moving live score
 * actions keep their own narrow revalidatePath instead of flushing the site.
 */
export function revalidateSite(): void {
  revalidatePath("/", "layout");
}
