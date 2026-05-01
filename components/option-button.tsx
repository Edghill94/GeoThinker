"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export type OptionState = "idle" | "selected" | "correct" | "wrong" | "revealed-correct";

export function OptionButton({
  label,
  state,
  shortcut,
  onClick,
  disabled,
}: {
  label: string;
  state: OptionState;
  shortcut?: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  const base =
    "relative flex h-16 w-full items-center justify-center rounded-xl border px-4 text-base font-medium transition-all md:h-14";
  const styles: Record<OptionState, string> = {
    idle: "border-border bg-card hover:border-primary hover:bg-primary/5 active:scale-[0.98]",
    selected: "border-primary bg-primary/10",
    correct: "border-success bg-success/15 text-success",
    wrong: "border-destructive bg-destructive/15 text-destructive",
    "revealed-correct": "border-success bg-success/10 text-success",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={`Choose ${label}`}
      className={cn(base, styles[state], disabled && "cursor-not-allowed opacity-90")}
    >
      {shortcut && (
        <span className="absolute left-3 hidden h-6 w-6 items-center justify-center rounded-md bg-muted text-xs text-muted-foreground md:flex">
          {shortcut}
        </span>
      )}
      <span className="truncate">{label}</span>
    </button>
  );
}
