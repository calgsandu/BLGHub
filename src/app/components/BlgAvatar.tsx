import { normalizeAvatarConfig, type AvatarConfig } from "../lib/avatar";

type BlgAvatarProps = {
  config?: unknown;
  label?: string;
  size?: "md" | "lg";
};

export function BlgAvatar({ config, label = "Avatar BLG", size = "lg" }: BlgAvatarProps) {
  const avatar = normalizeAvatarConfig(config);

  const face = (
    <div
      className={`blg-avatar blg-avatar-${size}`}
      data-skin={avatar.skin}
      data-hair={avatar.hair}
      data-hair-color={avatar.hairColor}
      data-eyes={avatar.eyes}
      data-gear={avatar.gear}
      data-jersey={avatar.jersey}
      data-background={avatar.background}
      role="img"
      aria-label={label}
    >
      <span className="blg-avatar-bg" />
      <span className="blg-avatar-shoulders" />
      <span className="blg-avatar-neck" />
      <span className="blg-avatar-head" />
      <span className="blg-avatar-ear left" />
      <span className="blg-avatar-ear right" />
      <span className="blg-avatar-hair" />
      <span className="blg-avatar-eye left" />
      <span className="blg-avatar-eye right" />
      <span className="blg-avatar-mouth" />
      <span className="blg-avatar-gear band" />
      <span className="blg-avatar-gear cup left" />
      <span className="blg-avatar-gear cup right" />
      <span className="blg-avatar-gear visor" />
    </div>
  );

  // The face is drawn at a fixed 240px canvas (every inner part is positioned
  // in absolute px against it). "md" scales that whole canvas down inside a
  // clipped frame instead of shrinking the box directly, otherwise the inner
  // parts render past the smaller box and get clipped instead of miniaturized.
  if (size === "md") return <span className="blg-avatar-frame-md">{face}</span>;
  return face;
}

export type { AvatarConfig };
