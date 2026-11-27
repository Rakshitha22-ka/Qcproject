"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center dark:bg-navy-950 dark:text-white">
      <AlertTriangle className="h-12 w-12 text-rose-500" />
      <h1 className="mt-4 text-2xl font-bold">Quantum Circuit Runtime Error</h1>
      <p className="mt-2 max-w-md text-xs text-slate-500 dark:text-slate-400">{error.message}</p>
      <div className="mt-6 flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500"
        >
          Try Again
        </button>
        <Link
          href="/"
          className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold dark:border-navy-700"
        >
          Return Home
        </Link>
      </div>
    </div>
  );
}
