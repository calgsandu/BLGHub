// BLG Hub social presence. Single source of truth for the footer, the homepage
// DiscordCTA block and the contact page. Empty DISCORD_INVITE hides the CTA.
export const DISCORD_INVITE = "https://discord.gg/JJKDchN45q";

// Guild ID — unused by the static CTA, kept for a future live-widget upgrade
// (widget.json gives online count once "Enable Server Widget" is turned on).
export const DISCORD_GUILD_ID = "1363987351717679170";

export const SOCIALS = [
  { label: "Twitch", url: "https://www.twitch.tv/blghub" },
  { label: "YouTube", url: "https://www.youtube.com/@blghubmd" },
  { label: "Discord", url: DISCORD_INVITE },
  { label: "Instagram", url: "https://www.instagram.com/blghub.md" },
  { label: "TikTok", url: "https://www.tiktok.com/@blghub.md" },
] as const;
