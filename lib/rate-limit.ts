const lastByUser = new Map<string, number>();

export function tryConsume(userId: string, minIntervalMs = 1000): boolean {
  const now = Date.now();
  const last = lastByUser.get(userId);
  if (last && now - last < minIntervalMs) return false;
  lastByUser.set(userId, now);
  return true;
}
