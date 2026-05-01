export const COOLDOWN_MS = 5 * 60 * 1000;

export function cooldownRemainingSeconds(lastGameAt: Date | null | undefined): number {
  if (!lastGameAt) return 0;
  const elapsed = Date.now() - new Date(lastGameAt).getTime();
  if (elapsed >= COOLDOWN_MS) return 0;
  return Math.ceil((COOLDOWN_MS - elapsed) / 1000);
}

export function isOnCooldown(lastGameAt: Date | null | undefined): boolean {
  return cooldownRemainingSeconds(lastGameAt) > 0;
}
