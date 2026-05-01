import { prisma } from "@/lib/db";
import type { Location } from "@prisma/client";

export const ROUNDS_PER_GAME = 25;

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export async function pickGameLocations(count = ROUNDS_PER_GAME): Promise<Location[]> {
  const all = await prisma.location.findMany({ where: { active: true } });
  const byCity = new Map<string, Location[]>();
  for (const loc of all) {
    const key = `${loc.city}|${loc.country}`;
    if (!byCity.has(key)) byCity.set(key, []);
    byCity.get(key)!.push(loc);
  }
  const cityGroups = shuffle(Array.from(byCity.values()));
  if (cityGroups.length < count) {
    throw new Error(
      `Not enough distinct cities to start a game: have ${cityGroups.length}, need ${count}. Run db:seed.`,
    );
  }
  return cityGroups.slice(0, count).map((group) => group[Math.floor(Math.random() * group.length)]);
}

export async function generateDistractors(
  correct: { city: string; country: string; continent: string },
  count = 3,
): Promise<string[]> {
  const candidates = await prisma.location.findMany({
    where: { active: true, NOT: { city: correct.city } },
    select: { city: true, country: true, continent: true },
    distinct: ["city", "country"],
  });
  const sameCountry = candidates.filter((c) => c.country === correct.country);
  const sameContinent = candidates.filter(
    (c) => c.country !== correct.country && c.continent === correct.continent,
  );
  const other = candidates.filter((c) => c.continent !== correct.continent);
  const tiered = [...shuffle(sameCountry), ...shuffle(sameContinent), ...shuffle(other)];

  const seen = new Set<string>();
  const picks: string[] = [];
  for (const c of tiered) {
    if (picks.length >= count) break;
    if (c.city === correct.city) continue;
    if (seen.has(c.city)) continue;
    seen.add(c.city);
    picks.push(c.city);
  }
  return picks;
}

export function buildOptions(correct: string, distractors: string[]): string[] {
  return shuffle([correct, ...distractors]);
}

export function parseOptions(json: string): string[] {
  try {
    const parsed = JSON.parse(json);
    if (Array.isArray(parsed)) return parsed.map(String);
    return [];
  } catch {
    return [];
  }
}

export function serializeOptions(options: string[]): string {
  return JSON.stringify(options);
}
