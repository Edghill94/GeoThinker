"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

export function UserBootstrap() {
  const router = useRouter();
  React.useEffect(() => {
    fetch("/api/user/me", { cache: "no-store" })
      .then((r) => r.json())
      .then(() => {
        // refresh the server component so it can read the freshly minted guest cookie
        router.refresh();
      })
      .catch(() => {});
  }, [router]);
  return null;
}
