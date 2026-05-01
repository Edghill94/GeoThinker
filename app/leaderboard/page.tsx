import { LeaderboardTable } from "@/components/leaderboard-table";
import { getCurrentUser, displayName } from "@/lib/current-user";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "GeoThinker — Leaderboard",
};

export default async function LeaderboardPage() {
  const me = await getCurrentUser();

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
    averageScore: u.gamesPlayed > 0 ? Math.round((u.totalPoints / u.gamesPlayed) * 10) / 10 : 0,
  }));

  let requesterRank: number | null = null;
  if (me && !entries.some((e) => e.id === me.user.id)) {
    const better = await prisma.user.count({
      where: {
        OR: [
          { totalPoints: { gt: me.user.totalPoints } },
          { totalPoints: me.user.totalPoints, gamesPlayed: { lt: me.user.gamesPlayed } },
        ],
      },
    });
    requesterRank = better + 1;
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-semibold">Global Leaderboard</h1>
      <LeaderboardTable
        entries={entries}
        currentUserId={me?.user.id ?? null}
        requesterRank={requesterRank}
        updatedAt={new Date().toISOString()}
      />
    </div>
  );
}
