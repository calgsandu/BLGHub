export const AVATAR_OPTIONS = {
  skin: ["light", "warm", "tan", "deep"],
  hair: ["crop", "fade", "waves", "long", "buzz", "undercut", "curly", "mohawk"],
  hairColor: ["black", "brown", "white", "purple", "blue", "red"],
  eyes: ["calm", "focus", "sharp", "sleepy"],
  gear: ["none", "headset", "visor"],
  jersey: ["purple", "cyan", "white", "black", "amber", "magenta"],
  background: ["grid", "ring", "split", "void", "diagonal", "scanline"],
} as const;

type AvatarOptions = typeof AVATAR_OPTIONS;
export type AvatarConfig = {
  [K in keyof AvatarOptions]: AvatarOptions[K][number];
};

export const DEFAULT_AVATAR: AvatarConfig = {
  skin: "light",
  hair: "crop",
  hairColor: "black",
  eyes: "calm",
  gear: "none",
  jersey: "purple",
  background: "grid",
};

export const FIELD_LABELS: Record<keyof AvatarConfig, string> = {
  skin: "Ton",
  hair: "Păr",
  hairColor: "Culoare păr",
  eyes: "Privire",
  gear: "Gear",
  jersey: "Jersey",
  background: "Fundal",
};

export const OPTION_LABELS: Record<keyof AvatarConfig, Record<string, string>> = {
  skin: { light: "Light", warm: "Warm", tan: "Tan", deep: "Deep" },
  hair: { crop: "Crop", fade: "Fade", waves: "Waves", long: "Long", buzz: "Buzz", undercut: "Undercut", curly: "Curly", mohawk: "Mohawk" },
  hairColor: { black: "Black", brown: "Brown", white: "White", purple: "Purple", blue: "Blue", red: "Red" },
  eyes: { calm: "Calm", focus: "Focus", sharp: "Sharp", sleepy: "Sleepy" },
  gear: { none: "None", headset: "Headset", visor: "Visor" },
  jersey: { purple: "Purple", cyan: "Cyan", white: "White", black: "Black", amber: "Amber", magenta: "Magenta" },
  background: { grid: "Grid", ring: "Ring", split: "Split", void: "Void", diagonal: "Diagonal", scanline: "Scanline" },
};

function isRecord(input: unknown): input is Record<string, unknown> {
  return typeof input === "object" && input !== null && !Array.isArray(input);
}

function pickOption<K extends keyof AvatarOptions>(
  key: K,
  value: unknown,
): AvatarConfig[K] {
  const options = AVATAR_OPTIONS[key] as readonly string[];
  return typeof value === "string" && options.includes(value)
    ? value as AvatarConfig[K]
    : DEFAULT_AVATAR[key];
}

export function normalizeAvatarConfig(input: unknown): AvatarConfig {
  const raw = isRecord(input) ? input : {};
  return {
    skin: pickOption("skin", raw.skin),
    hair: pickOption("hair", raw.hair),
    hairColor: pickOption("hairColor", raw.hairColor),
    eyes: pickOption("eyes", raw.eyes),
    gear: pickOption("gear", raw.gear),
    jersey: pickOption("jersey", raw.jersey),
    background: pickOption("background", raw.background),
  };
}

export function toClientAvatarConfig(input: unknown): AvatarConfig {
  const avatar = normalizeAvatarConfig(input);
  return {
    skin: avatar.skin,
    hair: avatar.hair,
    hairColor: avatar.hairColor,
    eyes: avatar.eyes,
    gear: avatar.gear,
    jersey: avatar.jersey,
    background: avatar.background,
  };
}
