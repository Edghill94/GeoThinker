"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Flag } from "lucide-react";
import { OptionButton, type OptionState } from "@/components/option-button";
import { RoundImage, preloadImage } from "@/components/round-image";
import { ScoreSummary, type Summary } from "@/components/score-summary";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";

type RoundPayload = {
  gameId: string;
  roundNumber: number;
  totalRounds: number;
  imageUrl: string;
  locationId: string;
  options: string[];
  score: number;
  readyToFinish?: boolean;
};

type AnswerResponse = {
  correct: boolean;
  correctAnswer: string;
  currentScore: number;
  isFinalRound: boolean;
  nextRound: RoundPayload | null;
};

const SHORTCUTS = ["1", "2", "3", "4"] as const;

export function GameBoard() {
  const { toast } = useToast();
  const [round, setRound] = React.useState<RoundPayload | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = React.useState(0);
  const [chosen, setChosen] = React.useState<string | null>(null);
  const [revealedCorrect, setRevealedCorrect] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [score, setScore] = React.useState(0);
  const [summary, setSummary] = React.useState<Summary | null>(null);
  const [reportOpen, setReportOpen] = React.useState(false);

  const startGame = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/game/start", { method: "POST" });
      if (res.status === 429) {
        const data = await res.json();
        setCooldownSeconds(data.secondsRemaining ?? 0);
        setError("cooldown");
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data?.message ?? "Failed to start game");
        return;
      }
      const data: RoundPayload = await res.json();
      setRound(data);
      setScore(data.score);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    startGame();
  }, [startGame]);

  // Preload next-round image after we get an answer response
  const advanceTo = React.useCallback((next: RoundPayload | null) => {
    if (!next) return;
    preloadImage(next.imageUrl);
    setRound(next);
    setScore(next.score);
    setChosen(null);
    setRevealedCorrect(null);
  }, []);

  const finish = React.useCallback(async (gameId: string) => {
    const res = await fetch(`/api/game/${gameId}/finish`, { method: "POST" });
    if (!res.ok) {
      toast({ variant: "destructive", title: "Couldn't finish game", description: "Try refreshing." });
      return;
    }
    const data: Summary = await res.json();
    setSummary(data);
    // refresh cooldown
    const me = await fetch("/api/user/me", { cache: "no-store" }).then((r) => r.json());
    setCooldownSeconds(me.cooldownSecondsRemaining ?? 0);
  }, [toast]);

  const submit = React.useCallback(
    async (answer: string) => {
      if (!round || busy || chosen) return;
      setBusy(true);
      setChosen(answer);
      try {
        const res = await fetch(`/api/game/${round.gameId}/answer`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ roundNumber: round.roundNumber, answer }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          toast({ variant: "destructive", title: "Couldn't submit", description: data?.error ?? "Error" });
          setChosen(null);
          return;
        }
        const data: AnswerResponse = await res.json();
        setRevealedCorrect(data.correctAnswer);
        setScore(data.currentScore);

        if (data.isFinalRound) {
          setTimeout(() => {
            finish(round.gameId);
          }, 1500);
        } else if (data.nextRound) {
          setTimeout(() => {
            advanceTo(data.nextRound);
          }, 1500);
        }
      } finally {
        setBusy(false);
      }
    },
    [round, busy, chosen, advanceTo, finish, toast],
  );

  // Keyboard shortcuts 1-4
  React.useEffect(() => {
    if (!round || chosen) return;
    const onKey = (e: KeyboardEvent) => {
      const idx = SHORTCUTS.indexOf(e.key as (typeof SHORTCUTS)[number]);
      if (idx >= 0 && round.options[idx]) submit(round.options[idx]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [round, chosen, submit]);

  const reportRound = async () => {
    if (!round) return;
    const res = await fetch("/api/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locationId: round.locationId }),
    });
    if (res.ok) {
      toast({ title: "Thanks — report received", description: "We'll review this image." });
    } else {
      toast({ variant: "destructive", title: "Couldn't submit report" });
    }
    setReportOpen(false);
  };

  if (summary) return <ScoreSummary summary={summary} cooldownSeconds={cooldownSeconds} />;

  if (loading) {
    return (
      <div className="container mx-auto max-w-3xl space-y-4 py-6">
        <Skeleton className="aspect-video w-full" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full md:h-14" />
          ))}
        </div>
      </div>
    );
  }

  if (error === "cooldown") {
    const m = Math.floor(cooldownSeconds / 60);
    const s = cooldownSeconds % 60;
    return (
      <div className="container mx-auto max-w-md py-12 text-center">
        <h1 className="text-2xl font-semibold">You're on cooldown</h1>
        <p className="mt-2 text-muted-foreground">Next game in {m}:{String(s).padStart(2, "0")}</p>
        <Button asChild className="mt-6" variant="outline">
          <a href="/">Back home</a>
        </Button>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto max-w-md py-12 text-center">
        <h1 className="text-xl font-semibold">Something went wrong</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error}</p>
        <Button onClick={startGame} className="mt-4">Try again</Button>
      </div>
    );
  }

  if (!round) return null;

  const optionState = (opt: string): OptionState => {
    if (!chosen) return "idle";
    if (opt === chosen && opt === revealedCorrect) return "correct";
    if (opt === chosen && revealedCorrect && opt !== revealedCorrect) return "wrong";
    if (revealedCorrect && opt === revealedCorrect) return "revealed-correct";
    return "idle";
  };

  return (
    <div className="container mx-auto max-w-4xl space-y-4 py-4">
      <div className="flex items-center justify-between text-sm">
        <span className="rounded-full bg-secondary px-3 py-1 font-medium">
          Score: {score}
        </span>
        <span className="text-muted-foreground">
          Round {round.roundNumber} / {round.totalRounds}
        </span>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={round.roundNumber}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
        >
          <RoundImage src={round.imageUrl} roundNumber={round.roundNumber} />
        </motion.div>
      </AnimatePresence>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {round.options.map((opt, i) => (
          <OptionButton
            key={opt}
            label={opt}
            shortcut={SHORTCUTS[i]}
            state={optionState(opt)}
            onClick={() => submit(opt)}
            disabled={!!chosen || busy}
          />
        ))}
      </div>

      <div className="flex justify-center pt-2">
        <Dialog open={reportOpen} onOpenChange={setReportOpen}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="sm" className="text-xs text-muted-foreground">
              <Flag className="mr-1 h-3 w-3" /> Report bad image
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Report this image?</DialogTitle>
              <DialogDescription>
                We'll review it. Images reported repeatedly are removed automatically.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Cancel</Button>
              </DialogClose>
              <Button variant="destructive" onClick={reportRound}>Submit report</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
