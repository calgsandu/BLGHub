"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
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
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const panels: Record<TabId, ReactNode> = {
    prezentare, profil, securitate, notificari,
  };

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const dir = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    event.preventDefault();
    const next = (index + dir + TABS.length) % TABS.length;
    setActive(TABS[next].id);
    tabRefs.current[next]?.focus();
  }

  return (
    <div>
      <div className="acc-nav" role="tablist" aria-label="Secțiuni cont">
        {TABS.map((tab, index) => {
          const { Icon } = tab;
          return (
            <button
              key={tab.id}
              ref={(el) => { tabRefs.current[index] = el; }}
              type="button"
              role="tab"
              className="acc-tab"
              data-active={active === tab.id}
              aria-selected={active === tab.id}
              tabIndex={active === tab.id ? 0 : -1}
              onClick={() => setActive(tab.id)}
              onKeyDown={(event) => onTabKeyDown(event, index)}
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
      <div key={active} className="acc-panel" role="tabpanel">
        {panels[active]}
      </div>
    </div>
  );
}
