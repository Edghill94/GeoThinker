import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { displayName } from "@/lib/current-user";

export const revalidate = 60;

export async function GET(req: Request) {
  const url = new URL(req.url);
  const requesterId = url.searchParams.get("userId");

  const top = await prisma.user.findMany({
    take: 100,
    orderBy: [
      { totalPoints: "desc" },
      { gamesPlayed: "asc" },
      { createdAt: "asc" },
    ],
  });

  const entries = top.map((u, i) => ({
    rank: i + 1,
    id: u.id,
    name: displayName(u),
    totalPoints: u.totalPoints,
    gamesPlayed: u.gamesPlayed,
    averageScore:
      u.gamesPlayed > 0 ? Math.round((u.totalPoints / u.gamesPlayed) * 10) / 10 : 0,
  }));

  let requesterRank: number | null = null;
  if (requesterId && !entries.some((e) => e.id === requesterId)) {
    const me = await prisma.user.findUnique({ where: { id: requesterId } });
    if (me) {
      const better = await prisma.user.count({
        where: {
          OR: [
            { totalPoints: { gt: me.totalPoints } },
            { totalPoints: me.totalPoints, gamesPlayed: { lt: me.gamesPlayed } },
          ],
        },
      });
      requesterRank = better + 1;
    }
  }

  return NextResponse.json({
    updatedAt: new Date().toISOString(),
    entries,
    requesterRank,
  });
}
