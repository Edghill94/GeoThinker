import { NextResponse } from "next/server";
import { getOrCreateUser } from "@/lib/current-user";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

async function buildSummary(gameId: string) {
  const game = await prisma.game.findUnique({
    where: { id: gameId },
    include: { rounds: { orderBy: { roundNumber: "asc" } }, user: true },
  });
  if (!game) return null;

  const rank = await prisma.user.count({
    where: {
      OR: [
        { totalPoints: { gt: game.user.totalPoints } },
        { totalPoints: game.user.totalPoints, gamesPlayed: { lt: game.user.gamesPlayed } },
      ],
    },
  }).then((c) => c + 1);

  return {
    finalScore: game.score,
    totalPoints: game.user.totalPoints,
    rank,
    gamesPlayed: game.user.gamesPlayed,
    breakdown: game.rounds.map((r) => ({
      roundNumber: r.roundNumber,
      correct: r.isCorrect ?? false,
      correctAnswer: r.correctAnswer,
      userAnswer: r.userAnswer,
    })),
  };
}

export async function POST(
  _req: Request,
  { params }: { params: { gameId: string } },
) {
  const { user } = await getOrCreateUser();

  const game = await prisma.game.findUnique({
    where: { id: params.gameId },
    include: { rounds: true },
  });
  if (!game || game.userId !== user.id) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  if (game.completed) {
    const summary = await buildSummary(game.id);
    return NextResponse.json(summary);
  }

  const allAnswered = game.rounds.every((r) => r.userAnswer !== null);
  if (!allAnswered) {
    return NextResponse.json({ error: "rounds_remaining" }, { status: 400 });
  }

  await prisma.$transaction([
    prisma.game.update({
      where: { id: game.id },
      data: { completed: true, finishedAt: new Date() },
    }),
    prisma.user.update({
      where: { id: user.id },
      data: {
        totalPoints: { increment: game.score },
        gamesPlayed: { increment: 1 },
        lastGameAt: new Date(),
      },
    }),
  ]);

  const summary = await buildSummary(game.id);
  return NextResponse.json(summary);
}
