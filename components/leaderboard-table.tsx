"use client";

import * as React from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

type Entry = {
  rank: number;
  id: string;
  name: string;
  totalPoints: number;
  gamesPlayed: number;
  averageScore: number;
};

export function LeaderboardTable({
  entries,
  currentUserId,
  requesterRank,
  updatedAt,
}: {
  entries: Entry[];
  currentUserId: string | null;
  requesterRank: number | null;
  updatedAt: string;
}) {
  const [secondsAgo, setSecondsAgo] = React.useState(0);

  React.useEffect(() => {
    const t0 = new Date(updatedAt).getTime();
    const id = setInterval(() => setSecondsAgo(Math.max(0, Math.floor((Date.now() - t0) / 1000))), 1000);
    return () => clearInterval(id);
  }, [updatedAt]);

  return (
    <div className="space-y-3">
      <div className="text-xs text-muted-foreground">Last updated {secondsAgo}s ago</div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">Rank</TableHead>
            <TableHead>Player</TableHead>
            <TableHead className="text-right">Points</TableHead>
            <TableHead className="text-right">Games</TableHead>
            <TableHead className="text-right">Avg</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map((e) => (
            <TableRow
              key={e.id}
              className={cn(currentUserId && e.id === currentUserId && "bg-primary/10")}
            >
              <TableCell className="font-medium">#{e.rank}</TableCell>
              <TableCell>{e.name}</TableCell>
              <TableCell className="text-right font-semibold">{e.totalPoints}</TableCell>
              <TableCell className="text-right">{e.gamesPlayed}</TableCell>
              <TableCell className="text-right">{e.averageScore}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {requesterRank && (
        <div className="sticky bottom-2 rounded-md border bg-card p-3 text-sm shadow-sm">
          You're ranked <span className="font-semibold">#{requesterRank}</span> — keep playing to climb.
        </div>
      )}
    </div>
  );
}
