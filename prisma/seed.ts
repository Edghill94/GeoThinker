import { PrismaClient } from "@prisma/client";
import { readFileSync } from "fs";
import { resolve } from "path";

const prisma = new PrismaClient();

type ManualLocation = {
  city: string;
  country: string;
  continent: string;
  latitude: number;
  longitude: number;
  imageUrl: string;
  difficulty?: number;
  attribution?: string;
};

const FAKE_USERS = [
  { name: "Maya Patel", email: "maya.fakeplayer@example.com", totalPoints: 312, gamesPlayed: 18 },
  { name: "Diego Alvarez", email: "diego.fakeplayer@example.com", totalPoints: 247, gamesPlayed: 14 },
  { name: "Hanna Berg", email: "hanna.fakeplayer@example.com", totalPoints: 189, gamesPlayed: 11 },
];

async function seedManualLocations() {
  const file = resolve(process.cwd(), "data/manual-locations.json");
  const raw = readFileSync(file, "utf-8");
  const locations = JSON.parse(raw) as ManualLocation[];

  let inserted = 0;
  let skipped = 0;
  for (const [i, loc] of locations.entries()) {
    const sourceId = `manual-${i + 1}`;
    const existing = await prisma.location.findUnique({
      where: { source_sourceId: { source: "manual", sourceId } },
    });
    if (existing) {
      skipped++;
      continue;
    }
    await prisma.location.create({
      data: {
        city: loc.city,
        country: loc.country,
        continent: loc.continent,
        latitude: loc.latitude,
        longitude: loc.longitude,
        imageUrl: loc.imageUrl,
        difficulty: loc.difficulty ?? 1,
        attribution: loc.attribution ?? null,
        source: "manual",
        sourceId,
        active: true,
      },
    });
    inserted++;
  }
  console.log(`[seed] manual locations: inserted ${inserted}, skipped ${skipped}`);
}

async function seedFakeUsers() {
  let inserted = 0;
  let skipped = 0;
  for (const fake of FAKE_USERS) {
    const existing = await prisma.user.findUnique({ where: { email: fake.email } });
    if (existing) {
      skipped++;
      continue;
    }
    await prisma.user.create({
      data: {
        email: fake.email,
        name: fake.name,
        totalPoints: fake.totalPoints,
        gamesPlayed: fake.gamesPlayed,
      },
    });
    inserted++;
  }
  console.log(`[seed] fake users: inserted ${inserted}, skipped ${skipped}`);
}

async function main() {
  console.log("[seed] starting...");
  await seedManualLocations();
  await seedFakeUsers();
  console.log("[seed] done.");
}

main()
  .catch((e) => {
    console.error("[seed] failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
