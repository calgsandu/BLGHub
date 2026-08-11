export type TournamentEmailPayload = {
  name: string;
  tournamentName: string;
  tournamentUrl: string;
  startsAt: string | null;
};

export type EmailPayloadMap = {
  welcome: { name: string; accountUrl: string };
  "newsletter-confirmation": { confirmationUrl: string };
  "contact-received": { name: string; topic: string };
  "contact-notification": {
    name: string;
    email: string;
    topic: string;
    message: string;
  };
  "team-invitation": { name: string; teamName: string; teamsUrl: string };
  "registration-submitted": TournamentEmailPayload;
  "registration-approved": TournamentEmailPayload;
  "registration-rejected": TournamentEmailPayload & { reason: string };
  "registration-waitlisted": TournamentEmailPayload & { waitlistPosition: number };
  "registration-promoted": TournamentEmailPayload;
  "checkin-open": TournamentEmailPayload & { checkinUrl: string; closesAt: string };
  "checkin-reminder": TournamentEmailPayload & { checkinUrl: string; closesAt: string };
  "checkin-confirmed": TournamentEmailPayload;
  "registration-withdrawn": TournamentEmailPayload;
};

export type EmailKind = keyof EmailPayloadMap;

export type EmailQueueInput<K extends EmailKind = EmailKind> = {
  kind: K;
  recipient: string;
  payload: EmailPayloadMap[K];
  idempotencyKey: string;
};
