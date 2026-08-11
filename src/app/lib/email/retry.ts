const RETRY_DELAYS_MS = [60_000, 300_000, 1_800_000, 3_600_000] as const;

export function retryDelayMs(attempt: number): number {
  const index = Math.min(Math.max(attempt, 1) - 1, RETRY_DELAYS_MS.length - 1);
  return RETRY_DELAYS_MS[index];
}
