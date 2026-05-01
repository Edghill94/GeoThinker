import { NextResponse } from "next/server";
import { z } from "zod";
import { getOrCreateUser } from "@/lib/current-user";
import { prisma } from "@/lib/db";
import { ROUNDS_PER_GAME, parseOptions } from "@/lib/game-logic";
import { tryConsume } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  roundNumber: z.number().int().min(1).max(ROUNDS_PER_GAME),
  answer: z.string().min(1).max(120),
});

export async function POST(
  req: Request,
  { params }: { params: { gameId: string } },
) {
  const { user } = await getOrCreateUser();

  if (!tryConsume(user.id)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  const { roundNumber, answer } = parsed.data;

  const game = await prisma.game.findUnique({
    where: { id: params.gameId },
    include: { rounds: { orderBy: { roundNumber: "asc" }, include: { location: true } } },
  });
  if (!game || game.userId !== user.id) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  if (game.completed) {
    return NextResponse.json({ error: "already_finished" }, { status: 400 });
  }

  const round = game.rounds.find((r) => r.roundNumber === roundNumber);
  if (!round) return NextResponse.json({ error: "round_not_found" }, { status: 404 });
  if (round.userAnswer !== null) {
    return NextResponse.json({ error: "already_answered" }, { status: 400 });
  }

  const options = parseOptions(round.options);
  if (!options.includes(answer)) {
    return NextResponse.json({ error: "invalid_answer" }, { status: 400 });
  }

  const isCorrect = answer === round.correctAnswer;

  const [updatedGame] = await prisma.$transaction([
    isCorrect
      ? prisma.game.update({
          where: { id: game.id },
          data: { score: { increment: 1 } },
          include: { rounds: { orderBy: { roundNumber: "asc" }, include: { location: true } } },
        })
      : prisma.game.findUniqueOrThrow({
          where: { id: game.id },
          include: { rounds: { orderBy: { roundNumber: "asc" }, include: { location: true } } },
        }),
    prisma.round.update({
      where: { id: round.id },
      data: {
        userAnswer: answer,
        isCorrect,
        answeredAt: new Date(),
      },
    }),
  ]);

  const isFinalRound = roundNumber === ROUNDS_PER_GAME;
  const nextRound = isFinalRound
    ? null
    : updatedGame.rounds.find((r) => r.roundNumber === roundNumber + 1)!;

  return NextResponse.json({
    correct: isCorrect,
    correctAnswer: round.correctAnswer,
    currentScore: updatedGame.score,
    isFinalRound,
    nextRound: nextRound
      ? {
          gameId: game.id,
          roundNumber: nextRound.roundNumber,
          totalRounds: ROUNDS_PER_GAME,
          imageUrl: nextRound.location.imageUrl,
          locationId: nextRound.locationId,
          options: parseOptions(nextRound.options),
          score: updatedGame.score,
        }
      : null,
  });
}
