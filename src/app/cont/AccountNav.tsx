"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Gamepad2, LayoutDashboard, Settings2, UsersRound } from "lucide-react";
import { ACCOUNT_NAV_ITEMS, getAccountNavKey, type AccountNavKey } from "./account-navigation";

const ICONS: Record<AccountNavKey, typeof LayoutDashboard> = {
  overview: LayoutDashboard,
  teams: UsersRound,
  avatar: Gamepad2,
  settings: Settings2,
};

export function AccountNav() {
  const pathname = usePathname();
  const activeKey = getAccountNavKey(pathname);

  return (
    <nav className="aw-nav" aria-label="Navigație cont">
      <span className="aw-nav-signal" aria-hidden>BLG://PLAYER</span>
      <div className="aw-nav-links">
        {ACCOUNT_NAV_ITEMS.map((item) => {
          const Icon = ICONS[item.key];
          const active = item.key === activeKey;
          return (
            <Link
              key={item.key}
              href={item.href}
              className="aw-nav-link"
              data-active={active || undefined}
              aria-current={active ? "page" : undefined}
            >
              <Icon size={16} strokeWidth={1.8} aria-hidden />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
