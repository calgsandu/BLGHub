"use client";

import Link from "next/link";
import { useTransition } from "react";
import { ChevronDown } from "lucide-react";
import { markNotificationsSeen } from "./actions";

export type NotificationItem = {
  id: string;
  title: string;
  detail: string;
  href: string;
  at: string;
  unread: boolean;
};

export function NotificationsPanel({ items, unreadCount }: { items: NotificationItem[]; unreadCount: number }) {
  const [pending, startTransition] = useTransition();
  const unreadItems = items.filter((item) => item.unread);
  const readItems = items.filter((item) => !item.unread);

  const renderItem = (item: NotificationItem) => (
    <Link key={item.id} href={item.href} className="acc-notif-row" data-unread={item.unread}>
      <span className="acc-notif-dot" aria-hidden />
      <span className="acc-notif-body">
        <span className="acc-notif-title">{item.title}</span>
        <span className="acc-notif-detail">{item.detail}</span>
      </span>
      <span className="acc-notif-at">{item.at}</span>
    </Link>
  );

  return (
    <section className="acc-card">
      <div className="acc-notif-head">
        <h2 className="acc-card-title">Notificări</h2>
        {unreadCount > 0 && (
          <button
            type="button"
            className="acc-btn-ghost acc-btn-sm"
            disabled={pending}
            onClick={() => startTransition(() => markNotificationsSeen())}
          >
            {pending ? "Se marchează..." : "Marchează ca citite"}
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <p className="acc-empty">Nimic nou momentan — revino după următorul turneu sau meci.</p>
      ) : (
        <>
          {unreadItems.length > 0 ? (
            <div className="acc-notif-list">{unreadItems.map(renderItem)}</div>
          ) : (
            <p className="acc-empty">Nu ai notificări noi.</p>
          )}

          {readItems.length > 0 && (
            <details className="acc-notif-read">
              <summary>
                <span>Notificări citite</span>
                <span className="acc-notif-read-count">{readItems.length}</span>
                <ChevronDown size={14} className="acc-notif-read-chev" aria-hidden />
              </summary>
              <div className="acc-notif-list acc-notif-list-read">
                {readItems.map(renderItem)}
              </div>
            </details>
          )}
        </>
      )}
    </section>
  );
}
