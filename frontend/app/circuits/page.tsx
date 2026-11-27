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
      title="Circuit Studio"
      subtitle="Manage and reopen your saved quantum circuits"
      actions={
        <div className="flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1 dark:border-slate-700 dark:bg-slate-800">
          <Link href="/studio" className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium text-[#64748B] hover:text-[#0F172A] dark:text-slate-300">
            <Atom className="h-3.5 w-3.5" /> Circuit Editor
          </Link>
          <Link href="/circuits" className="inline-flex items-center gap-1.5 rounded-md bg-[#4F46E5] px-3 py-1.5 text-[13px] font-semibold text-white">
            <FolderKanban className="h-3.5 w-3.5" /> Saved Circuits
          </Link>
        </div>
      }
    >
      {!authLoading && !user ? (
        <div className="mx-auto max-w-lg rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <FolderKanban className="mx-auto h-10 w-10 text-[#4F46E5]" />
          <h2 className="mt-3 text-[20px] font-semibold">Sign In to View Saved Circuits</h2>
          <p className="mt-1 text-[14px] text-[#64748B]">Your saved circuits are stored cleanly under your account.</p>
          <Link href="/login" className="mt-4 inline-flex rounded-lg bg-[#4F46E5] px-5 py-2.5 text-[14px] font-semibold text-white">
            Sign In
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search saved circuits..."
            className="w-full max-w-md rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2 text-[14px] dark:border-slate-700 dark:bg-slate-900"
          />

          {loading ? (
            <div className="py-10 text-center text-[15px] text-[#64748B]">Loading circuits...</div>
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-10 text-center text-[15px] text-[#64748B] dark:border-slate-800 dark:bg-slate-900">
              No saved circuits yet. Build one in Circuit Studio!
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-[16px] font-semibold truncate">{c.name}</h3>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(c)}
                        title="Toggle favorite"
                        className="p-1 text-[#64748B] hover:text-amber-500"
                      >
                        <Star className={`h-4 w-4 ${c.is_favorite ? "fill-amber-400 text-amber-400" : ""}`} />
                      </button>
                    </div>
                    <p className="mt-1 text-[13px] text-[#64748B] line-clamp-2">
                      {c.description || "No description"}
                    </p>
                    <div className="mt-3 flex gap-2 text-[12px] font-mono">
                      <span className="rounded bg-[#EEF2FF] px-2 py-0.5 text-[#4F46E5] dark:bg-indigo-500/20 dark:text-indigo-300">
                        {c.num_qubits} qubits
                      </span>
                      <span className="rounded bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 text-[#64748B] dark:border-slate-700 dark:bg-slate-800">
                        {c.circuit.operations.length} gates
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3 dark:border-slate-800">
                    <Link
                      href={`/studio?circuitId=${c.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3.5 py-1.5 text-[13px] font-semibold text-white hover:bg-indigo-700"
                    >
                      <Play className="h-3.5 w-3.5" /> Open in Studio
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id)}
                      className="rounded-lg p-1.5 text-[#64748B] hover:bg-red-50 hover:text-[#DC2626]"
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
