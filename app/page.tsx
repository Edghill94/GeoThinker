import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CooldownTimer } from "@/components/cooldown-timer";
import { UserBootstrap } from "@/components/user-bootstrap";
import { getCurrentUser, displayName } from "@/lib/current-user";
import { cooldownRemainingSeconds } from "@/lib/cooldown";
import { googleEnabled } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const resolved = await getCurrentUser();

  if (!resolved) {
    return (
      <>
        <UserBootstrap />
        <Hero remaining={0} />
      </>
    );
  }

  const { user, isGuest } = resolved;
  const remaining = cooldownRemainingSeconds(user.lastGameAt);

  const better = await prisma.user.count({
    where: {
      OR: [
        { totalPoints: { gt: user.totalPoints } },
        { totalPoints: user.totalPoints, gamesPlayed: { lt: user.gamesPlayed } },
      ],
    },
  });
  const rank = better + 1;
  const avg = user.gamesPlayed > 0 ? Math.round((user.totalPoints / user.gamesPlayed) * 10) / 10 : 0;

  return (
    <Hero
      remaining={remaining}
      showStats
      stats={{ name: displayName(user), totalPoints: user.totalPoints, gamesPlayed: user.gamesPlayed, avg, rank }}
      googleSignInVisible={googleEnabled && isGuest}
    />
  );
}

function Hero({
  remaining,
  showStats,
  stats,
  googleSignInVisible,
}: {
  remaining: number;
  showStats?: boolean;
  stats?: { name: string; totalPoints: number; gamesPlayed: number; avg: number; rank: number };
  googleSignInVisible?: boolean;
}) {
  return (
    <div className="container mx-auto max-w-3xl px-4 py-10 text-center md:py-16">
      <h1 className="bg-gradient-to-br from-primary to-accent bg-clip-text text-5xl font-bold tracking-tight text-transparent md:text-6xl">
        GeoThinker
      </h1>
      <p className="mt-3 text-lg text-muted-foreground">Guess the city. Climb the leaderboard.</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
        25 rounds. 4 options each. Pick the city in the photo. New game every 5 minutes.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        {remaining > 0 ? (
          <div className="flex flex-col items-center gap-2">
            <Button size="xl" disabled>Play Now</Button>
            <CooldownTimer initialSeconds={remaining} />
          </div>
        ) : (
          <Button asChild size="xl" variant="accent">
            <Link href="/game">Play Now</Link>
          </Button>
        )}
        <Button asChild size="lg" variant="outline">
          <Link href="/leaderboard">View Leaderboard</Link>
        </Button>
        {googleSignInVisible && (
          <Button asChild size="lg" variant="ghost">
            <Link href="/api/auth/signin">Sign in with Google</Link>
          </Button>
        )}
      </div>

      {showStats && stats && (
        <Card className="mx-auto mt-10 max-w-md text-left">
          <CardContent className="grid grid-cols-2 gap-4 p-6 text-sm md:grid-cols-4">
            <div>
              <div className="text-xs uppercase text-muted-foreground">Player</div>
              <div className="font-semibold">{stats.name}</div>
            </div>
            <div>
              <div className="text-xs uppercase text-muted-foreground">Lifetime</div>
              <div className="font-semibold">{stats.totalPoints}</div>
            </div>
            <div>
              <div className="text-xs uppercase text-muted-foreground">Games</div>
              <div className="font-semibold">{stats.gamesPlayed}</div>
            </div>
            <div>
              <div className="text-xs uppercase text-muted-foreground">Avg / Rank</div>
              <div className="font-semibold">{stats.avg} · #{stats.rank}</div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
