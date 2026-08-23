import { BlgAvatar } from "./BlgAvatar";
import { cdn, IMG_W } from "../lib/img";
import { toClientAvatarConfig } from "../lib/avatar";

/**
 * Chipul jucătorului: poza încărcată din admin, altfel avatarul BLG generat.
 * Fără asta `avatarUrl` se salva în baza de date și nu se vedea nicăieri.
 */
export function PlayerFace({
  photo,
  config,
  size = "lg",
}: {
  photo?: string | null;
  config?: unknown;
  size?: "md" | "lg";
}) {
  if (photo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={cdn(photo, IMG_W.face)} alt="" className="pl-photo" loading="lazy" />;
  }
  return <BlgAvatar config={toClientAvatarConfig(config)} label="" size={size} />;
}
