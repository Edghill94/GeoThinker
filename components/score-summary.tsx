"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CooldownTimer } from "@/components/cooldown-timer";

export type Summary = {
  finalScore: number;
  totalPoints: number;
  rank: number;
  gamesPlayed: number;
  breakdown: Array<{ roundNumber: number; correct: boolean; correctAnswer: string; userAnswer: string | null }>;
};

export function ScoreSummary({ summary, cooldownSeconds }: { summary: Summary; cooldownSeconds: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="container mx-auto max-w-3xl space-y-6 py-8"
    >
      <Card>
        <CardHeader className="items-center text-center">
          <p className="text-sm uppercase tracking-wider text-muted-foreground">Game complete</p>
          <CardTitle className="text-5xl font-bold">
            {summary.finalScore} <span className="text-2xl text-muted-foreground">/ 25</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-xs uppercase text-muted-foreground">Lifetime</div>
            <div className="text-xl font-semibold">{summary.totalPoints}</div>
          </div>
          <div>
            <div className="text-xs uppercase text-muted-foreground">Games</div>
            <div className="text-xl font-semibold">{summary.gamesPlayed}</div>
          </div>
          <div>
            <div className="text-xs uppercase text-muted-foreground">Rank</div>
            <div className="text-xl font-semibold">#{summary.rank}</div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Round breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {summary.breakdown.map((r) => (
              <li
                key={r.roundNumber}
                className={`flex items-center justify-between rounded-md border px-3 py-2 text-sm ${
                  r.correct ? "border-success/40 bg-success/5" : "border-destructive/40 bg-destructive/5"
                }`}
              >
                <span className="text-muted-foreground">#{r.roundNumber}</span>
                <span className="font-medium">{r.correctAnswer}</span>
                <span className={r.correct ? "text-success" : "text-destructive"}>
                  {r.correct ? "✓" : `✗ ${r.userAnswer ?? "—"}`}
                </span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button asChild variant="outline">
          <Link href="/leaderboard">View Leaderboard</Link>
        </Button>
        {cooldownSeconds > 0 ? (
          <div className="flex items-center gap-2">
            <Button disabled>Play Again</Button>
            <CooldownTimer initialSeconds={cooldownSeconds} />
          </div>
        ) : (
          <Button asChild variant="accent">
            <Link href="/game">Play Again</Link>
          </Button>
        )}
      </div>
    </motion.div>
  );
}
