export const ACCOUNT_NAV_ITEMS = [
  { key: "overview", href: "/cont", label: "Overview" },
  { key: "teams", href: "/cont/echipe", label: "Echipe" },
  { key: "avatar", href: "/cont/avatar", label: "Avatar" },
  { key: "settings", href: "/cont/setari", label: "Setări" },
] as const;

export type AccountNavKey = (typeof ACCOUNT_NAV_ITEMS)[number]["key"];

export function getAccountNavKey(pathname: string): AccountNavKey {
  if (pathname.startsWith("/cont/echipe")) return "teams";
  if (pathname.startsWith("/cont/avatar")) return "avatar";
  if (pathname.startsWith("/cont/setari")) return "settings";
  return "overview";
}
