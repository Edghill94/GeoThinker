"use client";

import * as React from "react";
import { Clock } from "lucide-react";

function formatMS(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function CooldownTimer({ initialSeconds, onReady }: { initialSeconds: number; onReady?: () => void }) {
  const [seconds, setSeconds] = React.useState(initialSeconds);

  React.useEffect(() => {
    setSeconds(initialSeconds);
  }, [initialSeconds]);

  React.useEffect(() => {
    if (seconds <= 0) {
      onReady?.();
      return;
    }
    const tick = setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(tick);
  }, [seconds, onReady]);

  React.useEffect(() => {
    const drift = setInterval(async () => {
      try {
        const res = await fetch("/api/user/me", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (typeof data.cooldownSecondsRemaining === "number") {
          setSeconds(data.cooldownSecondsRemaining);
        }
      } catch {
        // ignore network errors
      }
    }, 10000);
    return () => clearInterval(drift);
  }, []);

  if (seconds <= 0) return null;

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground" aria-live="polite">
      <Clock className="h-3 w-3" />
      Next game in {formatMS(seconds)}
    </span>
  );
}
