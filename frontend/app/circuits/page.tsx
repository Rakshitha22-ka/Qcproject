"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Atom, FolderKanban, Play, Star, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/components/ui/AuthProvider";
import { apiRequest } from "@/lib/api";
import { SavedCircuitRecord } from "@/types/quantum";

export default function SavedCircuitsPage() {
  const { user, loading: authLoading } = useAuth();
  const [circuits, setCircuits] = useState<SavedCircuitRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  const fetchCircuits = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ circuits: SavedCircuitRecord[] }>("/circuits");
      setCircuits(res.circuits);
    } catch {
      setCircuits([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchCircuits();
  }, [user]);

  const toggleFavorite = async (c: SavedCircuitRecord) => {
    await apiRequest(`/circuits/${c.id}`, {
      method: "PATCH",
      body: JSON.stringify({ is_favorite: !c.is_favorite }),
    });
    fetchCircuits();
  };

  const handleDelete = async (id: string) => {
    await apiRequest(`/circuits/${id}`, { method: "DELETE" });
    setCircuits((prev) => prev.filter((c) => c.id !== id));
  };

  const filtered = circuits.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppShell
      title="Saved Circuits"
      subtitle="Manage, favorite, inspect Qiskit code, and reopen your quantum circuits"
      actions={
        <Link
          href="/studio"
          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-500"
        >
          <Atom className="h-4 w-4" /> New Circuit
        </Link>
      }
    >
      {!authLoading && !user ? (
        <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-navy-800 dark:bg-navy-900">
          <FolderKanban className="mx-auto h-10 w-10 text-sky-500" />
          <h2 className="mt-3 text-lg font-bold">Sign In to View Saved Circuits</h2>
          <p className="mt-1 text-xs text-slate-500">Your personal quantum circuit library is saved to your account.</p>
          <Link href="/login" className="mt-4 inline-flex rounded-xl bg-sky-600 px-5 py-2 text-xs font-semibold text-white">
            Sign In
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search saved circuits by name or description..."
            className="w-full max-w-md rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-navy-700 dark:bg-navy-900"
          />

          {loading ? (
            <div className="py-10 text-center text-sm text-slate-500">Loading circuits...</div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-navy-800 dark:bg-navy-900">
              No saved circuits match your filter. Open Circuit Studio to build and save one!
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold truncate">{c.name}</h3>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(c)}
                        title="Toggle favorite"
                        className="p-1 text-slate-400 hover:text-amber-400"
                      >
                        <Star className={`h-4 w-4 ${c.is_favorite ? "fill-amber-400 text-amber-400" : ""}`} />
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                      {c.description || "No description"}
                    </p>
                    <div className="mt-3 flex gap-2 text-[11px] font-mono">
                      <span className="rounded bg-sky-500/15 px-2 py-0.5 text-sky-400">{c.num_qubits} qubits</span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 dark:bg-navy-800">
                        {c.circuit.operations.length} ops
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 dark:border-navy-800">
                    <Link
                      href={`/studio?circuitId=${c.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
                    >
                      <Play className="h-3.5 w-3.5" /> Open in Studio
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
