"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoutButton } from "../components/LogoutButton";
import { ACCOUNT_NAV_ITEMS, getAccountNavKey } from "./account-navigation";

/** Tab-urile contului, pe rândul de sus al posterului; Admin/Ieșire la capăt. */
export function AccountNav({ admin = false }: { admin?: boolean }) {
  const pathname = usePathname();
  const activeKey = getAccountNavKey(pathname);

  return (
    <nav className="ac-nav" aria-label="Navigație cont">
      <div className="tnt-tabs">
        {ACCOUNT_NAV_ITEMS.map((item) => {
          const active = item.key === activeKey;
          return (
            <Link
              key={item.key}
              href={item.href}
              className="tnt-tab"
              data-active={active}
              aria-current={active ? "page" : undefined}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
      <div className="ac-nav-util">
        {admin && <Link href="/admin">Admin</Link>}
        <LogoutButton label="Ieșire" />
      </div>
    </nav>
  );
}
