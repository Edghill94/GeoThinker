import { PrismaClient } from "@prisma/client";
import { readFileSync } from "fs";
import { resolve } from "path";
import { mapillarySource } from "../lib/image-sources/mapillary";
import { unsplashSource } from "../lib/image-sources/unsplash";
import type { ImageSource, FetchedImage } from "../lib/image-sources";

const prisma = new PrismaClient();

const PER_CITY = 15;

type TargetCity = {
  city: string;
  country: string;
  continent: string;
  latitude: number;
  longitude: number;
};

async function fetchAll(source: ImageSource, t: TargetCity, count: number): Promise<FetchedImage[]> {
  if (!source.available) return [];
  try {
    return await source.fetchForCity({
      city: t.city,
      country: t.country,
      lat: t.latitude,
      lng: t.longitude,
      count,
    });
  } catch (e) {
    console.warn(`[${source.name}] ${t.city}: error`, e instanceof Error ? e.message : e);
    return [];
  }
}

async function main() {
  const file = resolve(process.cwd(), "data/target-cities.json");
  const cities = JSON.parse(readFileSync(file, "utf-8")) as TargetCity[];

  if (!mapillarySource.available && !unsplashSource.available) {
    console.warn(
      "[seed:locations] No MAPILLARY_ACCESS_TOKEN or UNSPLASH_ACCESS_KEY set. Nothing to fetch.",
    );
    return;
  }

  let totalInserted = 0;
  for (const [i, target] of cities.entries()) {
    const idx = `[${i + 1}/${cities.length}]`;
    let images = await fetchAll(mapillarySource, target, PER_CITY);
    let primary = images.length;
    if (images.length < PER_CITY) {
      const top = await fetchAll(unsplashSource, target, PER_CITY - images.length);
      images = [...images, ...top.map((x) => ({ ...x }))];
    }

    let inserted = 0;
    for (const img of images) {
      const source =
        primary > 0 && images.indexOf(img) < primary ? mapillarySource.name : unsplashSource.name;
      try {
        const existing = await prisma.location.findUnique({
          where: { source_sourceId: { source, sourceId: img.sourceId } },
        });
        if (existing) continue;
        await prisma.location.create({
          data: {
            city: target.city,
            country: target.country,
            continent: target.continent,
            latitude: target.latitude,
            longitude: target.longitude,
            imageUrl: img.imageUrl,
            source,
            sourceId: img.sourceId,
            attribution: img.attribution ?? null,
            difficulty: 2,
            active: true,
          },
        });
        inserted++;
        totalInserted++;
      } catch (e) {
        console.warn(`${idx} ${target.city}: insert error`, e instanceof Error ? e.message : e);
      }
    }
    console.log(`${idx} ${target.city}, ${target.country} — fetched ${images.length}, inserted ${inserted} new`);
  }

  console.log(`[seed:locations] done. inserted ${totalInserted} new locations.`);
}

main()
  .catch((e) => {
    console.error("[seed:locations] failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
