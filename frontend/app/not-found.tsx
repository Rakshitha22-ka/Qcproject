import React from "react";
import Link from "next/link";
import { Atom, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center dark:bg-navy-950 dark:text-white">
      <Atom className="h-14 w-14 text-sky-500" />
      <h1 className="mt-4 font-mono text-4xl font-extrabold">404 — State Collapsed</h1>
      <p className="mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
        This quantum route could not be observed in our Hilbert space. Return to the Circuit Studio or Dashboard.
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-sky-500"
        >
          <ArrowLeft className="h-4 w-4" /> Home
        </Link>
        <Link
          href="/studio"
          className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold dark:border-navy-700"
        >
          Open Circuit Studio
        </Link>
      </div>
    </div>
  );
}
