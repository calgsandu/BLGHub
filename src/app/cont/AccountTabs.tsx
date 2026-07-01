"use client";

import { useState, type ReactNode } from "react";
import { Bell, IdCard, LayoutDashboard, LockKeyhole } from "lucide-react";

type TabId = "prezentare" | "profil" | "securitate" | "notificari";

const TABS: { id: TabId; label: string; Icon: typeof LayoutDashboard }[] = [
  { id: "prezentare", label: "Prezentare", Icon: LayoutDashboard },
  { id: "profil", label: "Profil", Icon: IdCard },
  { id: "securitate", label: "Securitate", Icon: LockKeyhole },
  { id: "notificari", label: "Notificări", Icon: Bell },
];

export function AccountTabs({
  prezentare, profil, securitate, notificari, unreadCount,
}: {
  prezentare: ReactNode;
  profil: ReactNode;
  securitate: ReactNode;
  notificari: ReactNode;
  unreadCount: number;
}) {
  const [active, setActive] = useState<TabId>("prezentare");
  const panels: Record<TabId, ReactNode> = {
    prezentare, profil, securitate, notificari,
  };

  return (
    <div>
      <div className="acc-tabs" role="tablist" aria-label="Secțiuni cont">
        {TABS.map((tab) => {
          const { Icon } = tab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              className="acc-tab"
              data-active={active === tab.id}
              aria-selected={active === tab.id}
              aria-label={tab.label}
              title={tab.label}
              onClick={() => setActive(tab.id)}
            >
              <Icon size={16} strokeWidth={1.9} aria-hidden />
              <span>{tab.label}</span>
              {tab.id === "notificari" && unreadCount > 0 && (
                <span className="acc-tab-badge">{unreadCount}</span>
              )}
            </button>
          );
        })}
      </div>
      <div className="acc-tab-panel" role="tabpanel">
        {panels[active]}
      </div>
    </div>
  );
}
