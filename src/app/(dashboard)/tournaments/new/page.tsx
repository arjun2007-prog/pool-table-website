// src/app/(dashboard)/tournaments/new/page.tsx
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function NewTournamentPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Tournament name is required");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/tournaments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to create tournament");
        return;
      }

      const tournament = await res.json();
      router.push(`/tournaments/${tournament.id}/setup`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/"
          className="text-zinc-600 hover:text-zinc-300 transition-colors duration-150"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-semibold text-zinc-50 tracking-tight">New Tournament</h1>
      </div>

      <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-2 uppercase tracking-wide">
              Tournament Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Season 1, Summer Cup 2025"
              autoFocus
              className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-zinc-500 focus:border-zinc-500 transition-colors duration-150"
            />
          </div>

          <div className="rounded-lg bg-zinc-800/50 border border-zinc-800 p-4 text-sm text-zinc-500 space-y-1.5">
            <p className="text-xs font-medium text-zinc-400 uppercase tracking-wide mb-2">What happens next</p>
            <p>→ Select which players join this tournament</p>
            <p>→ System generates all round-robin pairings</p>
            <p>→ All matches start as pending — activate when ready</p>
            <p>→ Top 4 auto-qualify for semi-finals when league ends</p>
          </div>

          {error && (
            <p className="text-sm text-red-400 bg-red-950/50 border border-red-900 rounded-lg px-4 py-2.5">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-zinc-900 hover:bg-zinc-100 disabled:opacity-40 transition-colors duration-150"
          >
            {loading ? "Creating..." : "Create Tournament →"}
          </button>
        </form>
      </div>
    </div>
  );
}
