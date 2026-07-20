# Full Resend Emailing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace BLG Hub's simulated newsletter/contact behavior and add reliable Resend-backed auth, transactional, tournament, and marketing email flows.

**Architecture:** Business actions enqueue typed messages in a Neon-backed outbox, then make a best-effort immediate delivery while a protected cron retries failures. React Email owns application templates, Neon Auth owns security tokens while using Resend as its email provider, and Resend Contacts/Segments/Topics own confirmed marketing delivery.

**Tech Stack:** Next.js 16.2.6 App Router, React 19.2.4, TypeScript 5, Drizzle ORM 0.45, Neon serverless Postgres, Neon Auth 0.4.1-beta, Resend 6.17.2, React Email Components 1.0.12, React Email Render 2.1.0, Vitest 4.1.9.

## Global Constraints

- Read the relevant local Next.js 16 guides in `node_modules/next/dist/docs/` before editing route handlers, Server Actions, or environment handling.
- Preserve every unrelated local modification in the dirty worktree; stage and commit only files belonging to the current task.
- Use TDD for every behavior change: failing test, observed RED, minimal implementation, observed GREEN.
- Keep all Resend credentials and webhook/cron secrets server-side.
- Normalize stored recipient emails with `trim().toLowerCase()`.
- Never persist raw newsletter tokens, raw IP addresses, full webhook bodies, or provider secrets.
- Public auth/reset responses must not reveal whether an account exists.
- Marketing contacts enter Resend only after double opt-in confirmation.
- Transactional business mutations succeed independently of provider availability.
- Sender identity changes from `onboarding@resend.dev` to `hello@blghub.md` only through environment configuration.
- Romanian copy is concise and consistent with the existing CRT/arcade product UI.

---

## File map

### New application files

- `emails/components/EmailLayout.tsx` — email-safe BLG Hub shell.
- `emails/account.tsx` — welcome email.
- `emails/newsletter.tsx` — double opt-in confirmation.
- `emails/contact.tsx` — contact acknowledgment and internal notification.
- `emails/teams.tsx` — team invitation.
- `emails/tournaments.tsx` — registration lifecycle and check-in templates.
- `src/app/lib/email/types.ts` — message kind/payload contracts.
- `src/app/lib/email/config.ts` — validated, lazy server configuration.
- `src/app/lib/email/token.ts` — random token creation and SHA-256 digest.
- `src/app/lib/email/catalogue.tsx` — payload-to-template/subject mapping.
- `src/app/lib/email/provider.ts` — Resend adapter and contact synchronization.
- `src/app/lib/email/outbox.ts` — enqueue, claim, immediate attempt, retry/backoff.
- `src/app/lib/email/rate-limit.ts` — database fixed-window rate limiting.
- `src/app/lib/email/newsletter.ts` — subscription and confirmation service.
- `src/app/lib/email/contact.ts` — contact persistence and email enqueue.
- `src/app/lib/email/preferences.ts` — player email preferences.
- `src/app/lib/email/events.ts` — welcome/team/tournament event enqueue helpers.
- `src/app/lib/email/webhook.ts` — verified event projection into local state.
- `src/app/lib/email/reminders.ts` — deterministic check-in reminder enqueue.
- `src/app/newsletter/actions.ts` — newsletter Server Action.
- `src/app/newsletter/confirm/page.tsx` — confirmation result page.
- `src/app/contact/actions.ts` — contact Server Action.
- `src/app/autentificare/ForgotPasswordForm.tsx` — password reset request.
- `src/app/autentificare/ResetPasswordForm.tsx` — set new password.
- `src/app/autentificare/resetare/page.tsx` — reset token page.
- `src/app/autentificare/verifica/page.tsx` — check-inbox/resend verification UI.
- `src/app/cont/EmailPreferencesForm.tsx` — transactional preference controls.
- `src/app/api/cron/email/route.ts` — protected outbox/reminder worker.
- `src/app/api/webhooks/resend/route.ts` — raw-body signed webhook receiver.
- `vercel.json` — cron schedule.

### Existing files modified

- `package.json`, `pnpm-lock.yaml` — Resend and React Email dependencies/scripts.
- `.env.example`, `README.md` — non-secret configuration and operational setup.
- `src/app/lib/db/schema.ts`, `drizzle/0018_*.sql`, `drizzle/meta/*` — email persistence.
- `src/app/components/Newsletter.tsx` — real action state.
- `src/app/contact/ContactForm.tsx` — real action state, validation feedback, honeypot.
- `src/app/lib/auth/actions.ts`, `src/app/autentificare/page.tsx`, `src/app/autentificare/LoginForm.tsx` — verification and reset UX.
- `src/app/cont/layout.tsx`, `src/app/cont/setari/page.tsx`, `src/app/cont/actions.ts`, `src/app/lib/db/queries/account.ts` — welcome and preferences.
- `src/app/cont/echipe/actions.ts` — team invitation enqueue.
- `src/app/turnee/[slug]/inscriere/actions.ts` — submitted/check-in/withdrawal emails.
- `src/app/admin/registrations/actions.ts`, `src/app/lib/db/queries/enrollment.ts` — approval/rejection/waitlist emails.
- `src/app/globals.css` — form and preference states matching existing styles.

---

### Task 1: Dependencies, persistence schema, and pure primitives

**Files:**
- Modify: `package.json`
- Modify: `pnpm-lock.yaml`
- Modify: `.env.example`
- Modify: `src/app/lib/db/schema.ts`
- Create: `src/app/lib/email/types.ts`
- Create: `src/app/lib/email/config.ts`
- Create: `src/app/lib/email/token.ts`
- Create: `src/app/lib/email/retry.ts`
- Test: `src/app/lib/email/primitives.test.ts`
- Create: `drizzle/0018_*.sql`
- Modify: `drizzle/meta/_journal.json`
- Create: `drizzle/meta/0018_snapshot.json`

**Interfaces:**
- Produces: `EmailKind`, `EmailPayloadMap`, `EmailQueueInput<K>`, `getEmailConfig()`, `createOpaqueToken()`, `hashOpaqueToken()`, `retryDelayMs()`.
- Produces Drizzle tables: `newsletterSubscriptions`, `emailPreferences`, `emailOutbox`, `contactMessages`, `publicActionRateLimits`, `emailWebhookEvents`.

- [ ] **Step 1: Write the failing primitives/schema test**

```ts
import { describe, expect, it } from "vitest";
import { getTableColumns } from "drizzle-orm";
import { createOpaqueToken, hashOpaqueToken } from "./token";
import { retryDelayMs } from "./retry";
import { emailOutbox, newsletterSubscriptions } from "../db/schema";

describe("email primitives", () => {
  it("creates opaque tokens and only stores stable SHA-256 digests", () => {
    const token = createOpaqueToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(hashOpaqueToken(token)).toMatch(/^[a-f0-9]{64}$/);
    expect(hashOpaqueToken(token)).toBe(hashOpaqueToken(token));
  });

  it("backs off deterministically and caps at one hour", () => {
    expect([1, 2, 3, 10].map(retryDelayMs)).toEqual([60_000, 300_000, 1_800_000, 3_600_000]);
  });

  it("exposes unique subscription and outbox fields", () => {
    expect(Object.keys(getTableColumns(newsletterSubscriptions))).toContain("confirmationTokenHash");
    expect(Object.keys(getTableColumns(emailOutbox))).toContain("idempotencyKey");
  });
});
```

- [ ] **Step 2: Run the focused test and observe RED**

Run: `pnpm test src/app/lib/email/primitives.test.ts`

Expected: FAIL because `./token`, `./retry`, and the email schema exports do not exist.

- [ ] **Step 3: Add current dependencies and preview script**

Run:

```bash
pnpm add resend@^6.17.2 @react-email/components@^1.0.12 @react-email/render@^2.1.0
pnpm add -D react-email@^6.9.0
```

Add to `package.json`:

```json
"email:dev": "email dev --dir emails --port 3001"
```

- [ ] **Step 4: Implement types, config, token, and retry primitives**

```ts
// src/app/lib/email/token.ts
import { createHash, randomBytes } from "node:crypto";
export const createOpaqueToken = () => randomBytes(32).toString("base64url");
export const hashOpaqueToken = (token: string) => createHash("sha256").update(token).digest("hex");
```

```ts
// src/app/lib/email/retry.ts
const DELAYS = [60_000, 300_000, 1_800_000, 3_600_000] as const;
export function retryDelayMs(attempt: number): number {
  return DELAYS[Math.min(Math.max(attempt, 1) - 1, DELAYS.length - 1)];
}
```

```ts
// src/app/lib/email/config.ts
export type EmailConfig = {
  apiKey: string; from: string; replyTo: string; contactTo: string;
  siteUrl: string; webhookSecret: string; segmentId: string; topicId: string;
};
export function getEmailConfig(): EmailConfig {
  const apiKey = process.env.RESEND_API_KEY?.trim() ?? "";
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim() || "onboarding@resend.dev";
  const fromName = process.env.RESEND_FROM_NAME?.trim() || "BLG Hub";
  return {
    apiKey,
    from: `${fromName} <${fromEmail}>`,
    replyTo: process.env.RESEND_REPLY_TO?.trim() || fromEmail,
    contactTo: process.env.CONTACT_TO_EMAIL?.trim() || process.env.RESEND_REPLY_TO?.trim() || fromEmail,
    siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
    webhookSecret: process.env.RESEND_WEBHOOK_SECRET?.trim() ?? "",
    segmentId: process.env.RESEND_NEWSLETTER_SEGMENT_ID?.trim() ?? "",
    topicId: process.env.RESEND_NEWSLETTER_TOPIC_ID?.trim() ?? "",
  };
}
```

```ts
// src/app/lib/email/types.ts
export type EmailPayloadMap = {
  welcome: { name: string; accountUrl: string };
  "newsletter-confirmation": { confirmationUrl: string };
  "contact-received": { name: string; topic: string };
  "contact-notification": { name: string; email: string; topic: string; message: string };
  "team-invitation": { name: string; teamName: string; teamsUrl: string };
  "registration-submitted": TournamentPayload;
  "registration-approved": TournamentPayload;
  "registration-rejected": TournamentPayload & { reason: string };
  "registration-waitlisted": TournamentPayload & { waitlistPosition: number };
  "registration-promoted": TournamentPayload;
  "checkin-open": TournamentPayload & { checkinUrl: string; closesAt: string };
  "checkin-reminder": TournamentPayload & { checkinUrl: string; closesAt: string };
  "checkin-confirmed": TournamentPayload;
  "registration-withdrawn": TournamentPayload;
};
export type TournamentPayload = {
  name: string;
  tournamentName: string;
  tournamentUrl: string;
  startsAt: string | null;
};
export type EmailKind = keyof EmailPayloadMap;
export type EmailQueueInput<K extends EmailKind = EmailKind> = {
  kind: K;
  recipient: string;
  payload: EmailPayloadMap[K];
  idempotencyKey: string;
};
```

- [ ] **Step 5: Add the six schema tables**

Append these declarations after `players` is defined (imports condensed here; retain the schema file's existing import style):

```ts
import type { EmailKind, EmailPayloadMap } from "../email/types";

export const newsletterSubscriptions = pgTable("newsletter_subscriptions", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  status: text("status", { enum: ["pending", "active", "unsubscribed", "suppressed"] }).notNull().default("pending"),
  confirmationTokenHash: text("confirmation_token_hash"),
  confirmationExpiresAt: timestamp("confirmation_expires_at", { withTimezone: true }),
  consentedAt: timestamp("consented_at", { withTimezone: true }),
  unsubscribedAt: timestamp("unsubscribed_at", { withTimezone: true }),
  source: text("source").notNull().default("homepage"),
  resendContactId: text("resend_contact_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const emailPreferences = pgTable("email_preferences", {
  playerId: integer("player_id").primaryKey().references(() => players.id, { onDelete: "cascade" }),
  teamInvites: boolean("team_invites").notNull().default(true),
  tournamentUpdates: boolean("tournament_updates").notNull().default(true),
  checkinReminders: boolean("checkin_reminders").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const emailOutbox = pgTable("email_outbox", {
  id: serial("id").primaryKey(),
  kind: text("kind").$type<EmailKind>().notNull(),
  recipient: text("recipient").notNull(),
  payload: jsonb("payload").$type<EmailPayloadMap[EmailKind]>().notNull(),
  idempotencyKey: text("idempotency_key").notNull().unique(),
  status: text("status", { enum: ["pending", "processing", "sent", "failed", "cancelled"] }).notNull().default("pending"),
  attempts: integer("attempts").notNull().default(0),
  nextAttemptAt: timestamp("next_attempt_at", { withTimezone: true }).notNull().defaultNow(),
  lastError: text("last_error"),
  resendEmailId: text("resend_email_id").unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const contactMessages = pgTable("contact_messages", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(), email: text("email").notNull(),
  topic: text("topic").notNull(), message: text("message").notNull(),
  status: text("status", { enum: ["received", "notified", "failed"] }).notNull().default("received"),
  notificationOutboxId: integer("notification_outbox_id").references(() => emailOutbox.id, { onDelete: "set null" }),
  acknowledgmentOutboxId: integer("acknowledgment_outbox_id").references(() => emailOutbox.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const publicActionRateLimits = pgTable("public_action_rate_limits", {
  id: serial("id").primaryKey(),
  scope: text("scope", { enum: ["newsletter", "contact", "auth-reset", "auth-verification"] }).notNull(),
  fingerprintHash: text("fingerprint_hash").notNull(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
  count: integer("count").notNull().default(1),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [unique("rate_limit_scope_fingerprint_window").on(t.scope, t.fingerprintHash, t.windowStart)]);

export const emailWebhookEvents = pgTable("email_webhook_events", {
  id: serial("id").primaryKey(),
  svixId: text("svix_id").notNull().unique(),
  type: text("type").notNull(),
  resendEmailId: text("resend_email_id"),
  resendContactId: text("resend_contact_id"),
  providerCreatedAt: timestamp("provider_created_at", { withTimezone: true }).notNull(),
  processedAt: timestamp("processed_at", { withTimezone: true }).notNull().defaultNow(),
});
```

- [ ] **Step 6: Generate and inspect the migration**

Run: `pnpm db:generate`

Expected: one new `0018_*.sql` plus the matching snapshot and journal entry; SQL creates six tables and their unique indexes without dropping existing data.

- [ ] **Step 7: Run focused tests and typecheck**

Run: `pnpm test src/app/lib/email/primitives.test.ts && pnpm exec tsc --noEmit`

Expected: PASS and no TypeScript errors.

- [ ] **Step 8: Commit**

```bash
git add package.json pnpm-lock.yaml .env.example src/app/lib/db/schema.ts src/app/lib/email src/app/lib/email/primitives.test.ts drizzle
git commit -m "feat(email): add Resend foundation and persistence"
```

### Task 2: Email-safe BLG templates and typed catalogue

**Files:**
- Create: `emails/components/EmailLayout.tsx`
- Create: `emails/account.tsx`
- Create: `emails/newsletter.tsx`
- Create: `emails/contact.tsx`
- Create: `emails/teams.tsx`
- Create: `emails/tournaments.tsx`
- Create: `src/app/lib/email/catalogue.tsx`
- Test: `src/app/lib/email/catalogue.test.tsx`

**Interfaces:**
- Consumes: `EmailKind`, `EmailPayloadMap`, `EmailConfig`.
- Produces: `buildEmailMessage<K>(kind, payload, config): { subject: string; react: ReactElement; text: string }`.

- [ ] **Step 1: Write failing render tests**

```tsx
import { render } from "@react-email/render";
import { describe, expect, it } from "vitest";
import { buildEmailMessage } from "./catalogue";

const config = { from: "BLG Hub <onboarding@resend.dev>", replyTo: "owner@example.com", contactTo: "owner@example.com", siteUrl: "https://blghub.md" } as never;

describe("email catalogue", () => {
  it("renders escaped newsletter confirmation with an absolute CTA", async () => {
    const message = buildEmailMessage("newsletter-confirmation", { confirmationUrl: "https://blghub.md/newsletter/confirm?token=abc" }, config);
    const html = await render(message.react);
    expect(message.subject).toBe("Confirmă abonarea la BLG Hub");
    expect(html).toContain("https://blghub.md/newsletter/confirm?token=abc");
    expect(message.text).toContain("Confirmă abonarea");
  });

  it("renders the registration rejection reason as text, never raw HTML", async () => {
    const message = buildEmailMessage("registration-rejected", { name: "Ana", tournamentName: "BLG Cup", tournamentUrl: "https://blghub.md/turnee/blg", reason: "<script>alert(1)</script>" }, config);
    expect(await render(message.react)).not.toContain("<script>alert(1)</script>");
  });
});
```

- [ ] **Step 2: Run and observe RED**

Run: `pnpm test src/app/lib/email/catalogue.test.tsx`

Expected: FAIL because the catalogue and templates do not exist.

- [ ] **Step 3: Implement the shared layout and focused templates**

Implement the shell exactly once and compose every focused template through it:

```tsx
import { Body, Button, Container, Head, Heading, Html, Hr, Img, Link, Preview, Section, Text } from "@react-email/components";
import type { ReactNode } from "react";

export function EmailLayout({ preview, siteUrl, heading, children, cta }: {
  preview: string; siteUrl: string; heading: string; children: ReactNode;
  cta?: { label: string; href: string };
}) {
  return <Html lang="ro"><Head /><Preview>{preview}</Preview>
    <Body style={{ margin: 0, backgroundColor: "#09070d", color: "#f4f1ff", fontFamily: "Arial, sans-serif" }}>
      <Container style={{ width: "100%", maxWidth: "560px", margin: "40px auto", padding: "32px", backgroundColor: "#15111d", border: "1px solid #352a46" }}>
        <Link href={siteUrl}><Img src={`${siteUrl}/logo-blghub.png`} width="128" alt="BLG Hub" /></Link>
        <Heading style={{ color: "#f4f1ff", fontSize: "28px", lineHeight: "34px" }}>{heading}</Heading>
        <Section style={{ color: "#d8d1e5", fontSize: "15px", lineHeight: "24px" }}>{children}</Section>
        {cta && <><Button href={cta.href} style={{ backgroundColor: "#a88cff", color: "#09070d", padding: "12px 18px", fontWeight: 700 }}>{cta.label}</Button><Text style={{ color: "#a9a1b8", fontSize: "12px" }}>Dacă butonul nu funcționează: {cta.href}</Text></>}
        <Hr style={{ borderColor: "#352a46", margin: "28px 0 16px" }} />
        <Text style={{ color: "#a9a1b8", fontSize: "12px" }}>BLG Hub · Casa esportului din Moldova · <Link href={`${siteUrl}/contact`} style={{ color: "#a88cff" }}>Contact</Link></Text>
      </Container>
    </Body>
  </Html>;
}
```

Each template accepts only its `EmailPayloadMap` member, passes Romanian preview/heading/CTA copy to `EmailLayout`, and renders user strings as React text nodes. No template uses `dangerouslySetInnerHTML`.

- [ ] **Step 4: Implement the exhaustive catalogue**

Use a `switch(kind)` with a `never` exhaustiveness guard. Return a concrete subject and text alternative for every `EmailKind`; build URLs before rendering and do not accept caller-provided HTML.

- [ ] **Step 5: Run tests and render smoke check**

Run: `pnpm test src/app/lib/email/catalogue.test.tsx && pnpm exec tsc --noEmit`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add emails src/app/lib/email/catalogue.tsx src/app/lib/email/catalogue.test.tsx
git commit -m "feat(email): add BLG React Email templates"
```

### Task 3: Resend provider and reliable outbox

**Files:**
- Create: `src/app/lib/email/provider.ts`
- Create: `src/app/lib/email/outbox.ts`
- Test: `src/app/lib/email/outbox.test.ts`

**Interfaces:**
- Produces: `EmailProvider.send(message, idempotencyKey)`, `enqueueEmail(input)`, `attemptEmail(id)`, `processEmailOutbox({ limit, now })`.
- Provider return: `{ id: string }`; enqueue return: `{ id: number; inserted: boolean }`.

- [ ] **Step 1: Write failing behavior tests with an in-memory repository/provider**

```ts
it("deduplicates business events and persists the provider id", async () => {
  const repo = memoryOutboxRepository();
  const provider = { send: vi.fn().mockResolvedValue({ id: "re_1" }) };
  const first = await enqueueEmail(input, { repo, provider, sendNow: true });
  const second = await enqueueEmail(input, { repo, provider, sendNow: true });
  expect(first.inserted).toBe(true);
  expect(second.inserted).toBe(false);
  expect(provider.send).toHaveBeenCalledTimes(1);
  expect(repo.items[0]).toMatchObject({ status: "sent", resendEmailId: "re_1" });
});

it("keeps a failed send pending with deterministic backoff", async () => {
  const repo = memoryOutboxRepository();
  const provider = { send: vi.fn().mockRejectedValue(new Error("timeout")) };
  await enqueueEmail(input, { repo, provider, sendNow: true, now: new Date("2026-07-20T10:00:00Z") });
  expect(repo.items[0]).toMatchObject({ status: "pending", attempts: 1, lastError: "Provider unavailable" });
  expect(repo.items[0].nextAttemptAt.toISOString()).toBe("2026-07-20T10:01:00.000Z");
});
```

- [ ] **Step 2: Run and observe RED**

Run: `pnpm test src/app/lib/email/outbox.test.ts`

Expected: FAIL because provider/outbox modules do not exist.

- [ ] **Step 3: Implement the lazy Resend adapter**

Initialize `new Resend(config.apiKey)` only inside a send/contact/webhook operation. Throw a sanitized `EmailConfigurationError` when required values are missing. Call `resend.emails.send(payload, { idempotencyKey })`; never log the API key or message body.

- [ ] **Step 4: Implement repository-backed enqueue and processing**

Use `onConflictDoNothing({ target: emailOutbox.idempotencyKey })`, re-select on conflict, and a single SQL CTE `UPDATE ... RETURNING` to claim up to `limit` eligible rows atomically. On provider error: increment attempts, sanitize `lastError`, schedule `retryDelayMs(attempts)`, and mark permanent `failed` at five attempts. On success: set `sent`, provider id, and timestamps.

- [ ] **Step 5: Run RED→GREEN and regression tests**

Run: `pnpm test src/app/lib/email/outbox.test.ts src/app/lib/email/catalogue.test.tsx`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/app/lib/email/provider.ts src/app/lib/email/outbox.ts src/app/lib/email/outbox.test.ts
git commit -m "feat(email): add idempotent outbox delivery"
```

### Task 4: Newsletter double opt-in

**Files:**
- Create: `src/app/lib/email/rate-limit.ts`
- Create: `src/app/lib/email/newsletter.ts`
- Create: `src/app/newsletter/actions.ts`
- Create: `src/app/newsletter/confirm/page.tsx`
- Modify: `src/app/components/Newsletter.tsx`
- Test: `src/app/lib/email/newsletter.test.ts`
- Test: `src/app/components/Newsletter.test.tsx`

**Interfaces:**
- Produces: `requestNewsletterSubscription(email, requestContext)`, `confirmNewsletterSubscription(token)`, `subscribeNewsletterAction(prev, formData)`.
- Confirmation result: `{ status: "confirmed" | "already-confirmed" | "invalid" | "expired" }`.

- [ ] **Step 1: Write failing service tests**

```ts
it("stores only a token hash and queues confirmation", async () => {
  const result = await requestNewsletterSubscription(" Player@Example.com ", ctx);
  expect(result).toEqual({ ok: true });
  expect(repo.subscription).toMatchObject({ email: "player@example.com", status: "pending" });
  expect(repo.subscription.confirmationTokenHash).toMatch(/^[a-f0-9]{64}$/);
  expect(repo.subscription.confirmationTokenHash).not.toBe(ctx.capturedToken);
  expect(queue).toHaveBeenCalledWith(expect.objectContaining({ kind: "newsletter-confirmation", recipient: "player@example.com" }));
});

it("creates the Resend contact only after one-time confirmation", async () => {
  expect(await confirmNewsletterSubscription(ctx.capturedToken)).toEqual({ status: "confirmed" });
  expect(contacts.upsertConfirmed).toHaveBeenCalledWith("player@example.com");
  expect(await confirmNewsletterSubscription(ctx.capturedToken)).toEqual({ status: "already-confirmed" });
});
```

- [ ] **Step 2: Run and observe RED**

Run: `pnpm test src/app/lib/email/newsletter.test.ts`

Expected: FAIL because newsletter service does not exist.

- [ ] **Step 3: Implement database rate limiting and newsletter service**

Use two hashed fingerprints (normalized email and forwarded IP), five requests per 15-minute window, a 24-hour confirmation token, upsert-to-pending semantics, and the constant public response `{ ok: true }`. After successful token validation, clear token fields, set `active/consentedAt`, call Resend Contacts upsert, add Segment, and opt into Topic.

- [ ] **Step 4: Implement action, confirmation page, and real form states**

Use `useActionState` in `Newsletter.tsx`; render pending, neutral success, and configuration/server error states with `aria-live`. The confirmation page awaits `searchParams`, never prints the token, and maps all four statuses to concise Romanian copy.

- [ ] **Step 5: Run tests and typecheck**

Run: `pnpm test src/app/lib/email/newsletter.test.ts src/app/components/Newsletter.test.tsx && pnpm exec tsc --noEmit`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/app/lib/email/rate-limit.ts src/app/lib/email/newsletter.ts src/app/newsletter src/app/components/Newsletter.tsx src/app/components/Newsletter.test.tsx
git commit -m "feat(email): add newsletter double opt-in"
```

### Task 5: Real contact experience

**Files:**
- Create: `src/app/lib/email/contact.ts`
- Create: `src/app/contact/actions.ts`
- Modify: `src/app/contact/ContactForm.tsx`
- Test: `src/app/lib/email/contact.test.ts`
- Test: `src/app/contact/ContactForm.test.tsx`

**Interfaces:**
- Produces: `submitContactMessage(input, requestContext)` and `submitContactAction(prev, formData)`.
- `ContactActionState`: `{ ok?: true; error?: string; fieldErrors?: Partial<Record<"name" | "email" | "topic" | "message", string>> }`.

- [ ] **Step 1: Write failing service tests**

```ts
it("persists the message and queues exactly two different emails", async () => {
  const result = await submitContactMessage({ name: "Ana", email: "ana@example.com", topic: "Suport jucător", message: "Am nevoie de ajutor." }, ctx);
  expect(result).toEqual({ ok: true });
  expect(repo.insert).toHaveBeenCalledOnce();
  expect(queue.mock.calls.map(([mail]) => mail.kind)).toEqual(["contact-notification", "contact-received"]);
});

it("silently accepts a filled honeypot without persisting", async () => {
  expect(await submitContactMessage({ ...valid, website: "spam.example" }, ctx)).toEqual({ ok: true });
  expect(repo.insert).not.toHaveBeenCalled();
});
```

- [ ] **Step 2: Run and observe RED**

Run: `pnpm test src/app/lib/email/contact.test.ts`

Expected: FAIL because contact service does not exist.

- [ ] **Step 3: Implement strict validation, persistence, and queueing**

Allow only the five existing `TOPICS`, trim inputs, require name 2–100 chars, message 10–4000 chars, and a syntactically valid email. Apply three requests per 30-minute email/IP window. Persist before queueing. Use deterministic keys `contact-notification:<messageId>` and `contact-received:<messageId>`.

- [ ] **Step 4: Replace the simulated form**

Convert `ContactForm` to `useActionState`, keep values on validation error, reset on success, add a visually hidden `website` honeypot with `tabIndex={-1}`/`autoComplete="off"`, and disable the button while pending.

- [ ] **Step 5: Verify**

Run: `pnpm test src/app/lib/email/contact.test.ts src/app/contact/ContactForm.test.tsx && pnpm exec tsc --noEmit`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/app/lib/email/contact.ts src/app/contact/actions.ts src/app/contact/ContactForm.tsx src/app/contact/ContactForm.test.tsx src/app/lib/email/contact.test.ts
git commit -m "feat(email): make contact delivery reliable"
```

### Task 6: Welcome, team invitations, and player preferences

**Files:**
- Create: `src/app/lib/email/preferences.ts`
- Create: `src/app/lib/email/events.ts`
- Create: `src/app/cont/EmailPreferencesForm.tsx`
- Modify: `src/app/lib/db/queries/account.ts`
- Modify: `src/app/cont/actions.ts`
- Modify: `src/app/cont/setari/page.tsx`
- Modify: `src/app/cont/layout.tsx`
- Modify: `src/app/cont/echipe/actions.ts`
- Test: `src/app/lib/email/events.test.ts`
- Test: `src/app/cont/echipe/actions.test.ts`

**Interfaces:**
- Produces: `getEmailPreferences(playerId)`, `saveEmailPreferences(playerId, input)`, `queueWelcomeEmail(user)`, `queueTeamInvitation(context)`.

- [ ] **Step 1: Write failing preference/event tests**

```ts
it("queues welcome once with a stable user id key", async () => {
  await queueWelcomeEmail({ id: "u1", email: "ana@example.com", name: "Ana" });
  expect(queue).toHaveBeenCalledWith(expect.objectContaining({ kind: "welcome", idempotencyKey: "welcome:u1" }));
});

it("does not send a team email when the player disabled team invitations", async () => {
  preferences.teamInvites = false;
  await queueTeamInvitation({ teamId: 3, teamName: "CRT", recipientPlayerId: 9, recipient: "ana@example.com", recipientName: "Ana" });
  expect(queue).not.toHaveBeenCalled();
});
```

- [ ] **Step 2: Run and observe RED**

Run: `pnpm test src/app/lib/email/events.test.ts src/app/cont/echipe/actions.test.ts`

Expected: FAIL because helpers and preference behavior are missing.

- [ ] **Step 3: Implement preferences and account UI**

Default all three preferences to true when no row exists. Add `updateEmailPreferences` Server Action guarded by `requireUser`; render three labeled checkboxes in section `04 / EMAIL` of settings and preserve existing sections/styles.

- [ ] **Step 4: Integrate stable welcome and team invite events**

Call `queueWelcomeEmail` from authenticated `/cont/layout.tsx`; the stable outbox key prevents repeats. Expand the team lookup to include target email/name and team name, insert the invitation first, then call `queueTeamInvitation`; email failure must not change the action result.

- [ ] **Step 5: Verify**

Run: `pnpm test src/app/lib/email/events.test.ts src/app/cont/echipe/actions.test.ts src/app/cont/account-integrations.test.ts && pnpm exec tsc --noEmit`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/app/lib/email/preferences.ts src/app/lib/email/events.ts src/app/lib/email/events.test.ts src/app/lib/db/queries/account.ts src/app/cont src/app/cont/echipe/actions.ts src/app/cont/echipe/actions.test.ts
git commit -m "feat(email): add player notifications and team invites"
```

### Task 7: Tournament registration lifecycle emails

**Files:**
- Modify: `src/app/lib/email/events.ts`
- Create: `src/app/lib/email/reminders.ts`
- Modify: `src/app/turnee/[slug]/inscriere/actions.ts`
- Modify: `src/app/admin/registrations/actions.ts`
- Modify: `src/app/lib/db/queries/enrollment.ts`
- Test: `src/app/turnee/[slug]/inscriere/actions.test.ts`
- Create: `src/app/admin/registrations/actions.test.ts`
- Test: `src/app/lib/email/reminders.test.ts`

**Interfaces:**
- Produces: `loadRegistrationEmailContext(registrationId)`, `queueRegistrationEvent(kind, registrationId, suffix?)`, `queueRegistrationEventFromContext(kind, context, suffix?)`, `enqueueDueCheckinReminders(now)`.
- `closeCheckin()` returns `{ noShows: number; promoted: number; promotedIds: number[] }`.

- [ ] **Step 1: Extend failing action tests**

```ts
it("queues the solo submission only after submit succeeds", async () => {
  submitEnrollment.mockResolvedValue(null);
  getEnrollmentForUser.mockResolvedValue({ registration: { id: 31 }, tournament: { slug: "blg-cup" }, slots: [] });
  expect(await submitMyEnrollment({}, { tournamentId: 8 })).toEqual({ ok: true });
  expect(queueRegistrationEvent).toHaveBeenCalledWith("registration-submitted", 31);
});

it("queues check-in confirmation after the state transition", async () => {
  checkInRegistration.mockResolvedValue(null);
  expect(await checkInMyEnrollment({}, { tournamentId: 8 })).toEqual({ ok: true });
  expect(queueRegistrationEvent).toHaveBeenCalledWith("checkin-confirmed", 31);
});

it("captures withdrawal email context before deleting the registration", async () => {
  await withdrawMyEnrollment({}, { tournamentId: 8 });
  expect(loadRegistrationEmailContext).toHaveBeenCalledWith(31);
  expect(withdrawEnrollment).toHaveBeenCalledWith(31);
  expect(queueRegistrationEventFromContext).toHaveBeenCalledWith("registration-withdrawn", registrationEmailContext);
});

it("queues approval, waitlist, rejection, and promotion with their registration ids", async () => {
  await approveRegistration(31);
  expect(queueRegistrationEvent).toHaveBeenCalledWith("registration-approved", 31);
  hasFreeSlot.mockResolvedValue(false);
  await approveRegistration(32);
  expect(queueRegistrationEvent).toHaveBeenCalledWith("registration-waitlisted", 32);
  promoteFromWaitlist.mockResolvedValue(44);
  await rejectRegistration(33, "Roster incomplet");
  expect(queueRegistrationEvent).toHaveBeenCalledWith("registration-rejected", 33);
  expect(queueRegistrationEvent).toHaveBeenCalledWith("registration-promoted", 44);
});
```

- [ ] **Step 2: Run and observe RED**

Run: `pnpm test 'src/app/turnee/[slug]/inscriere/actions.test.ts' src/app/admin/registrations/actions.test.ts`

Expected: FAIL because queue helpers are not called.

- [ ] **Step 3: Implement a single registration-context loader and event mapper**

Load registration, tournament, recipient player/contact email, URLs, dates, waitlist position, and reject reason in one helper. Respect `tournamentUpdates`/`checkinReminders`. Construct deterministic keys using kind, registration id, and the state timestamp or reminder window.

- [ ] **Step 4: Integrate every lifecycle mutation after persistence**

Queue only after the state change succeeds. Modify `promoteFromWaitlist` callers and `closeCheckin` to expose promoted ids without moving email concerns into the DB query layer.

- [ ] **Step 5: Implement reminder selection tests and service**

Select approved registrations whose check-in window is open and not checked in. Emit `checkin-open` once per `checkinOpensAt` and `checkin-reminder` once when `checkinClosesAt` is within 60 minutes; stable keys make repeated cron calls harmless.

- [ ] **Step 6: Verify**

Run: `pnpm test 'src/app/turnee/[slug]/inscriere/actions.test.ts' src/app/admin/registrations/actions.test.ts src/app/lib/email/reminders.test.ts && pnpm exec tsc --noEmit`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/app/lib/email/events.ts src/app/lib/email/reminders.ts src/app/lib/email/reminders.test.ts 'src/app/turnee/[slug]/inscriere/actions.ts' 'src/app/turnee/[slug]/inscriere/actions.test.ts' src/app/admin/registrations src/app/lib/db/queries/enrollment.ts
git commit -m "feat(email): notify tournament registration lifecycle"
```

### Task 8: Neon Auth verification and password recovery UX

**Files:**
- Modify: `src/app/lib/auth/actions.ts`
- Modify: `src/app/autentificare/page.tsx`
- Modify: `src/app/autentificare/LoginForm.tsx`
- Create: `src/app/autentificare/ForgotPasswordForm.tsx`
- Create: `src/app/autentificare/ResetPasswordForm.tsx`
- Create: `src/app/autentificare/resetare/page.tsx`
- Create: `src/app/autentificare/verifica/page.tsx`
- Test: `src/app/lib/auth/email-actions.test.ts`
- Test: `src/app/autentificare/auth-email-ui.test.ts`

**Interfaces:**
- Produces Server Actions: `requestPasswordResetAction`, `resetPasswordAction`, `resendVerificationAction`.

- [ ] **Step 1: Write failing action tests**

```ts
it("returns the same reset response whether Neon knows the email or not", async () => {
  requestPasswordReset.mockResolvedValueOnce({ error: null }).mockResolvedValueOnce({ error: { message: "USER_NOT_FOUND" } });
  expect(await requestPasswordResetAction({}, form("ana@example.com"))).toEqual({ ok: true });
  expect(await requestPasswordResetAction({}, form("missing@example.com"))).toEqual({ ok: true });
});

it("passes the token only to Neon resetPassword", async () => {
  await resetPasswordAction({}, resetForm("token-1", "new-password", "new-password"));
  expect(resetPassword).toHaveBeenCalledWith({ newPassword: "new-password", token: "token-1" });
});
```

- [ ] **Step 2: Run and observe RED**

Run: `pnpm test src/app/lib/auth/email-actions.test.ts src/app/autentificare/auth-email-ui.test.ts`

Expected: FAIL because the actions/routes do not exist and the login link is `#`.

- [ ] **Step 3: Implement actions using exact Neon Auth APIs**

Call `auth.requestPasswordReset({ email, redirectTo: `${siteUrl}/autentificare/resetare` })`, `auth.resetPassword({ newPassword, token })`, and `auth.sendVerificationEmail({ email, callbackURL: `${siteUrl}/cont` })`. Apply the database rate limiter; keep reset request results neutral.

- [ ] **Step 4: Change signup and UI routing**

After successful password signup, redirect to `/autentificare/verifica?email=<encoded>` rather than `/cont`. Replace the dead forgot-password anchor with `/autentificare?tab=forgot`. Render forgot/reset/verify forms with pending, error, expired-token, and success states; never render token values.

- [ ] **Step 5: Verify**

Run: `pnpm test src/app/lib/auth/email-actions.test.ts src/app/autentificare/auth-email-ui.test.ts src/app/lib/auth/session.test.ts && pnpm exec tsc --noEmit`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/app/lib/auth/actions.ts src/app/lib/auth/email-actions.test.ts src/app/autentificare
git commit -m "feat(auth): add email verification and password recovery"
```

### Task 9: Protected cron worker and signed Resend webhooks

**Files:**
- Create: `src/app/api/cron/email/route.ts`
- Create: `src/app/api/webhooks/resend/route.ts`
- Create: `src/app/lib/email/webhook.ts`
- Create: `vercel.json`
- Test: `src/app/api/cron/email/route.test.ts`
- Test: `src/app/api/webhooks/resend/route.test.ts`
- Test: `src/app/lib/email/webhook.test.ts`

**Interfaces:**
- Cron response: `{ queuedReminders: number; processed: number; sent: number; failed: number }`.
- Webhook response: `{ received: true }`; invalid signature/secret returns 400.

- [ ] **Step 1: Write failing route and projector tests**

```ts
it("rejects cron requests without the configured bearer secret", async () => {
  expect((await GET(new Request("https://blghub.md/api/cron/email"))).status).toBe(401);
});

it("deduplicates the same svix id", async () => {
  await projectResendEvent(event, { svixId: "msg_1" });
  await projectResendEvent(event, { svixId: "msg_1" });
  expect(repo.insertWebhookEvent).toHaveBeenCalledTimes(2);
  expect(repo.updateDelivery).toHaveBeenCalledTimes(1);
});
```

- [ ] **Step 2: Run and observe RED**

Run: `pnpm test src/app/api/cron/email/route.test.ts src/app/api/webhooks/resend/route.test.ts src/app/lib/email/webhook.test.ts`

Expected: FAIL because routes/projector do not exist.

- [ ] **Step 3: Implement cron route and schedule**

Require exact `Authorization: Bearer ${CRON_SECRET}` with timing-safe comparison. Run due reminders, process a batch of 25 outbox messages, and delete rate-limit windows older than seven days. Configure `vercel.json` with `{"crons":[{"path":"/api/cron/email","schedule":"*/10 * * * *"}]}`.

- [ ] **Step 4: Implement raw-body webhook verification and projection**

Read `await request.text()` once. Verify `svix-id`, `svix-timestamp`, and `svix-signature` through `resend.webhooks.verify({ payload, headers, webhookSecret })`. Store the svix id before projection. Map email events to outbox state; mark matching newsletter addresses `suppressed` for bounce/complaint/suppression and map `contact.updated` subscribed state to `active/unsubscribed`.

- [ ] **Step 5: Verify**

Run: `pnpm test src/app/api/cron/email/route.test.ts src/app/api/webhooks/resend/route.test.ts src/app/lib/email/webhook.test.ts && pnpm exec tsc --noEmit`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/app/api/cron src/app/api/webhooks src/app/lib/email/webhook.ts src/app/lib/email/webhook.test.ts vercel.json
git commit -m "feat(email): add cron retries and verified webhooks"
```

### Task 10: Styling, docs, full verification, and external configuration

**Files:**
- Modify: `src/app/globals.css`
- Modify: `README.md`
- Modify: `.env.example`
- Modify: `docs/superpowers/plans/2026-07-20-resend-emailing.md` (checkbox progress only)

**Interfaces:**
- Consumes all previous tasks; produces the deploy/configuration runbook and verified feature.

- [ ] **Step 1: Add regression tests for forbidden simulated behavior and env docs**

Create a source contract test that asserts `Newsletter.tsx` imports `subscribeNewsletterAction`, `ContactForm.tsx` imports `submitContactAction`, the login page has no `href="#"`, `.env.example` names every required server variable, and no `NEXT_PUBLIC_RESEND*` variable exists.

- [ ] **Step 2: Run and observe RED**

Run: `pnpm test src/app/lib/email/integration-contract.test.ts`

Expected: FAIL until documentation/source contracts are complete.

- [ ] **Step 3: Finish UI states and operational documentation**

Style `.form-msg-info`, newsletter pending/error, confirmation page, email preference rows, and hidden honeypot without disturbing existing selectors. Document local test sender limitations, React Email preview, Resend resources, Neon Auth provider, production webhook URL, Vercel cron, domain SPF/DKIM activation, and secret rotation.

- [ ] **Step 4: Run the full automated verification suite**

Run:

```bash
pnpm test
pnpm lint
pnpm exec tsc --noEmit
pnpm build
git diff --check
```

Expected: all commands exit 0 with no new warnings attributable to email changes.

- [ ] **Step 5: Configure Resend after action-time confirmation**

In the authenticated Resend dashboard:

1. Create API key `BLG Hub App` and store it only in `.env.local` as `RESEND_API_KEY`.
2. Create Segment `BLG Hub Newsletter`; store its id as `RESEND_NEWSLETTER_SEGMENT_ID`.
3. Create public opt-out Topic `Turnee și rezultate`; store its id as `RESEND_NEWSLETTER_TOPIC_ID`.
4. Configure the branded unsubscribe page.
5. If a public production URL is available, create a webhook for `email.sent`, `email.delivered`, `email.delivery_delayed`, `email.failed`, `email.bounced`, `email.complained`, `email.suppressed`, `contact.created`, `contact.updated`, and `contact.deleted`; store the signing secret as `RESEND_WEBHOOK_SECRET`.
6. Leave domain creation pending until `blghub.md` exists.

- [ ] **Step 6: Configure Neon Auth after action-time confirmation**

In the matching Neon branch Auth configuration, set Resend as the email provider with the current test sender, enable verification for password signups, set verify/reset redirect URLs, and keep Google OAuth behavior unchanged. Do not alter another Neon project/branch.

- [ ] **Step 7: Run end-to-end smoke flows**

Start `pnpm dev`, then verify in Chrome:

1. newsletter request → confirmation email in Resend → confirmation route → active contact;
2. contact submit → persisted success → two outbox messages/provider events;
3. signup → check-inbox page → verification → login → welcome once;
4. forgot password → reset page → login with new password;
5. team invitation and one registration lifecycle transition;
6. signed test webhook updates local state; repeated webhook does not duplicate effects.

- [ ] **Step 8: Review workspace scope**

Run: `git status --short` and `git diff --name-only HEAD~1..HEAD` for each email commit. Confirm unrelated pre-existing files remain untouched by email commits.

- [ ] **Step 9: Commit documentation/styling**

```bash
git add src/app/globals.css README.md .env.example src/app/lib/email/integration-contract.test.ts docs/superpowers/plans/2026-07-20-resend-emailing.md
git commit -m "docs(email): add setup and verification runbook"
```

---

## Completion audit

- Newsletter and contact are persisted and no longer simulated.
- Password verification/reset use Neon Auth with Resend provider configuration.
- Welcome, team, registration, waitlist, rejection, and check-in events are covered.
- Double opt-in, Resend Segment/Topic, unsubscribe, and suppression synchronization work.
- Outbox retry, provider idempotency, cron authorization, webhook signatures, and webhook deduplication are verified.
- Test, lint, typecheck, build, manual browser flow, and Resend dashboard evidence all pass.
- Domain activation remains configuration-only until the user acquires `blghub.md`.
