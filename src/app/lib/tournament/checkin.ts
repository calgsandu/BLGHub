type CheckinTournament = {
  startsAt: Date | null;
  checkinOpensAt: Date | null;
  checkinClosesAt: Date | null;
};

const DERIVED_OPEN_MIN = 60;
const DERIVED_CLOSE_MIN = 15;

/** Fereastra de check-in: explicită sau derivată (start−60min → start−15min). */
export function checkinWindow(t: CheckinTournament): { opensAt: Date; closesAt: Date } | null {
  if (t.checkinOpensAt && t.checkinClosesAt) {
    return { opensAt: t.checkinOpensAt, closesAt: t.checkinClosesAt };
  }
  if (!t.startsAt) return null;
  const start = t.startsAt.getTime();
  return {
    opensAt: new Date(start - DERIVED_OPEN_MIN * 60_000),
    closesAt: new Date(start - DERIVED_CLOSE_MIN * 60_000),
  };
}

export function isCheckinOpen(t: CheckinTournament, now: Date): boolean {
  const w = checkinWindow(t);
  return !!w && now >= w.opensAt && now <= w.closesAt;
}

export function isCheckinClosed(t: CheckinTournament, now: Date): boolean {
  const w = checkinWindow(t);
  return !!w && now > w.closesAt;
}
