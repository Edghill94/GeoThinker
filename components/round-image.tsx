"use client";

import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export function RoundImage({ src, roundNumber }: { src: string; roundNumber: number }) {
  const [loaded, setLoaded] = React.useState(false);

  React.useEffect(() => {
    setLoaded(false);
  }, [src]);

  return (
    <div className="relative w-full overflow-hidden rounded-xl bg-muted shadow-md">
      {!loaded && <Skeleton className="aspect-video w-full" />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={`Street view image — guess the city (round ${roundNumber})`}
        onLoad={() => setLoaded(true)}
        className={`block w-full ${loaded ? "opacity-100" : "absolute inset-0 opacity-0"}`}
        style={{ maxHeight: "70vh", objectFit: "cover" }}
      />
    </div>
  );
}

export function preloadImage(url: string) {
  if (typeof window === "undefined") return;
  const img = new window.Image();
  img.src = url;
}
