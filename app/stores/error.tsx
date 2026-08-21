"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function StoresError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main style={{ padding: 24, fontFamily: "system-ui, sans-serif" }}>
      <h1>Stores are temporarily unavailable</h1>
      <p>Check the database connection and try again.</p>
      <button type="button" onClick={reset} style={{ marginRight: 12 }}>
        Try again
      </button>
      <Link href="/">Return home</Link>
    </main>
  );
}
