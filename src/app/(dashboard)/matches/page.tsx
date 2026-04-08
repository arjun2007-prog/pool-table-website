// src/app/(dashboard)/matches/page.tsx
"use client";

import { ActivateMatchModal } from "@/components/matches/ActivateMatchModal";
import { MatchCard } from "@/components/matches/MatchCard";
import { ResultSubmissionForm } from "@/components/matches/ResultSubmissionForm";
import type { MatchWithPlayers } from "@/types/app";
import { useCallback, useEffect, useState } from "react";

type FilterStatus = "all" | "pending" | "active" | "completed";
type FilterPhase = "all" | "league" | "semi" | "final";

export default function MatchesPage() {
  const [matches, setMatches] = useState<MatchWithPlayers[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all");
  const [filterPhase, setFilterPhase] = useState<FilterPhase>("all");
  const [activatingMatch, setActivatingMatch] = useState<MatchWithPlayers | null>(null);
  const [submittingMatch, setSubmittingMatch] = useState<MatchWithPlayers | null>(null);

  const fetchMatches = useCallback(async () => {
    try {
      const res = await fetch("/api/matches");
      if (res.ok) {
        const data = await res.json();
        setMatches(data);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMatches();
  }, [fetchMatches]);

  const filtered = matches.filter((m) => {
    if (filterStatus !== "all" && m.status !== filterStatus) return false;
    if (filterPhase !== "all" && m.phase !== filterPhase) return false;
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    const order = { active: 0, pending: 1, completed: 2 };
    return order[a.status] - order[b.status];
  });

  const counts = {
    all: matches.length,
    pending: matches.filter((m) => m.status === "pending").length,
    active: matches.filter((m) => m.status === "active").length,
    completed: matches.filter((m) => m.status === "completed").length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin h-6 w-6 border-2 border-zinc-600 border-t-zinc-200 rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-50 tracking-tight">Matches</h1>
        <p className="text-zinc-500 text-sm mt-0.5">
          Activate a match to set the format, then submit the result when done.
        </p>
      </div>

      {matches.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-800 p-16 text-center">
          <p className="text-zinc-400 text-base mb-1.5">No matches yet</p>
          <p className="text-zinc-600 text-sm">
            Create and set up a tournament to generate matches
          </p>
        </div>
      ) : (
        <>
          {/* Status filter tabs */}
          <div className="flex flex-wrap gap-2">
            {(["all", "pending", "active", "completed"] as FilterStatus[]).map((s) => (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-150 capitalize flex items-center gap-1.5 ${
                  filterStatus === s
                    ? "bg-zinc-50 text-zinc-900"
                    : "bg-zinc-900 border border-zinc-800 text-zinc-500 hover:text-zinc-300 hover:border-zinc-700"
                }`}
              >
                {s}
                <span
                  className={`text-xs rounded-full px-1.5 ${
                    filterStatus === s
                      ? "bg-zinc-900/20 text-zinc-600"
                      : "bg-zinc-800 text-zinc-600"
                  }`}
                >
                  {counts[s as keyof typeof counts]}
                </span>
              </button>
            ))}
          </div>

          {/* Phase filter */}
          <div className="flex gap-2 flex-wrap">
            {(["all", "league", "semi", "final"] as FilterPhase[]).map((p) => (
              <button
                key={p}
                onClick={() => setFilterPhase(p)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-all duration-150 capitalize ${
                  filterPhase === p
                    ? "bg-zinc-700 text-zinc-100"
                    : "bg-zinc-900 border border-zinc-800 text-zinc-600 hover:text-zinc-400"
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <p className="text-xs text-zinc-600">
            {sorted.length} match{sorted.length !== 1 ? "es" : ""}
          </p>

          {sorted.length === 0 ? (
            <div className="text-center py-12 text-zinc-600 text-sm">
              No matches match this filter
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {sorted.map((match) => (
                <MatchCard
                  key={match.id}
                  match={match}
                  onActivate={() => setActivatingMatch(match)}
                  onSubmitResult={() => setSubmittingMatch(match)}
                />
              ))}
            </div>
          )}
        </>
      )}

      {activatingMatch && (
        <ActivateMatchModal
          matchId={activatingMatch.id}
          player1Name={activatingMatch.player1.name}
          player2Name={activatingMatch.player2.name}
          onClose={() => setActivatingMatch(null)}
          onSuccess={() => {
            setActivatingMatch(null);
            fetchMatches();
          }}
        />
      )}

      {submittingMatch && (
        <ResultSubmissionForm
          match={submittingMatch}
          onClose={() => setSubmittingMatch(null)}
          onSuccess={() => {
            setSubmittingMatch(null);
            fetchMatches();
          }}
        />
      )}
    </div>
  );
}
