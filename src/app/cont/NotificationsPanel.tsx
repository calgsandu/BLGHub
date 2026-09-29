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
    <Link key={item.id} href={item.href} className="ac-row ac-notif" data-unread={item.unread || undefined}>
      <span className="ac-row-main">
        <b>{item.title}</b>
        <small>{item.detail}</small>
      </span>
      {item.at && <span className="ac-row-at">{item.at}</span>}
    </Link>
  );

  return (
    <section className="ac-block" aria-labelledby="notifications-title">
      <div className="ac-block-head">
        <h2 className="ac-h" id="notifications-title">Notificări{unreadCount > 0 ? ` (${unreadCount})` : ""}</h2>
        {unreadCount > 0 && (
          <button
            type="button"
            className="ac-link"
            disabled={pending}
            onClick={() => startTransition(() => markNotificationsSeen())}
          >
            {pending ? "Se marchează…" : "Marchează citite"}
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <p className="ac-note">Nimic nou. Revino după următorul turneu.</p>
      ) : (
        <>
          {unreadItems.length > 0 ? (
            <div className="ac-list">{unreadItems.map(renderItem)}</div>
          ) : (
            <p className="ac-note">Nicio notificare nouă.</p>
          )}
          {readItems.length > 0 && (
            <details className="ac-read">
              <summary>
                Citite ({readItems.length})
                <ChevronDown size={14} aria-hidden />
              </summary>
              <div className="ac-list">{readItems.map(renderItem)}</div>
            </details>
          )}
        </>
      )}
    </section>
  );
}
