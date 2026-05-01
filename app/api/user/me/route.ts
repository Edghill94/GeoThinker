import { NextResponse } from "next/server";
import { getOrCreateUser, displayName } from "@/lib/current-user";
import { cooldownRemainingSeconds } from "@/lib/cooldown";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const { user, isGuest } = await getOrCreateUser();
  const activeGame = await prisma.game.findFirst({
    where: { userId: user.id, completed: false },
    select: { id: true },
    orderBy: { startedAt: "desc" },
  });
  return NextResponse.json({
    id: user.id,
    name: displayName(user),
    email: user.email,
    image: user.image,
    isGuest,
    totalPoints: user.totalPoints,
    gamesPlayed: user.gamesPlayed,
    cooldownSecondsRemaining: cooldownRemainingSeconds(user.lastGameAt),
    activeGameId: activeGame?.id ?? null,
  });
}
