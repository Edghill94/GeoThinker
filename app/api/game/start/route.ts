import { NextResponse } from "next/server";
import { getOrCreateUser } from "@/lib/current-user";
import { prisma } from "@/lib/db";
import { cooldownRemainingSeconds } from "@/lib/cooldown";
import {
  ROUNDS_PER_GAME,
  buildOptions,
  generateDistractors,
  parseOptions,
  pickGameLocations,
  serializeOptions,
} from "@/lib/game-logic";

export const dynamic = "force-dynamic";

function roundPayload(round: {
  id: string;
  roundNumber: number;
  options: string;
  locationId: string;
  location: { imageUrl: string };
}, gameId: string, score: number) {
  return {
    gameId,
    roundNumber: round.roundNumber,
    totalRounds: ROUNDS_PER_GAME,
    imageUrl: round.location.imageUrl,
    locationId: round.locationId,
    options: parseOptions(round.options),
    score,
  };
}

export async function POST() {
  const { user } = await getOrCreateUser();

  // Resume unfinished game
  const unfinished = await prisma.game.findFirst({
    where: { userId: user.id, completed: false },
    orderBy: { startedAt: "desc" },
    include: { rounds: { orderBy: { roundNumber: "asc" }, include: { location: true } } },
  });
  if (unfinished) {
    const next = unfinished.rounds.find((r) => r.userAnswer === null);
    if (next) {
      return NextResponse.json(roundPayload(next, unfinished.id, unfinished.score));
    }
    // All rounds answered but not finished — let client call /finish
    const last = unfinished.rounds[ROUNDS_PER_GAME - 1];
    return NextResponse.json({
      gameId: unfinished.id,
      roundNumber: ROUNDS_PER_GAME,
      totalRounds: ROUNDS_PER_GAME,
      imageUrl: last.location.imageUrl,
      locationId: last.locationId,
      options: parseOptions(last.options),
      score: unfinished.score,
      readyToFinish: true,
    });
  }

  // Cooldown check
  const remaining = cooldownRemainingSeconds(user.lastGameAt);
  if (remaining > 0) {
    return NextResponse.json(
      { error: "cooldown", secondsRemaining: remaining },
      { status: 429 },
    );
  }

  // Build a new game
  let locations;
  try {
    locations = await pickGameLocations();
  } catch (e) {
    return NextResponse.json({ error: "not_enough_locations", message: (e as Error).message }, { status: 503 });
  }

  const roundsData = await Promise.all(
    locations.map(async (loc, idx) => {
      const distractors = await generateDistractors({
        city: loc.city,
        country: loc.country,
        continent: loc.continent,
      });
      const options = buildOptions(loc.city, distractors);
      return {
        locationId: loc.id,
        options: serializeOptions(options),
        correctAnswer: loc.city,
        roundNumber: idx + 1,
      };
    }),
  );

  const game = await prisma.$transaction(async (tx) => {
    const created = await tx.game.create({
      data: {
        userId: user.id,
        rounds: { create: roundsData },
      },
      include: { rounds: { orderBy: { roundNumber: "asc" }, include: { location: true } } },
    });
    return created;
  });

  const first = game.rounds[0];
  return NextResponse.json(roundPayload(first, game.id, 0));
}
