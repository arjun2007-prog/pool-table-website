// src/app/(dashboard)/tournaments/[id]/setup/page.tsx
"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, Users, Zap } from "lucide-react";
import Link from "next/link";
import type { PlayerRow } from "@/types/database";

export default function TournamentSetupPage() {
  const { id: tournamentId } = useParams<{ id: string }>();
  const router = useRouter();

  const [tournament, setTournament] = useState<{ name: string; status: string } | null>(null);
  const [allPlayers, setAllPlayers] = useState<PlayerRow[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [playersAdded, setPlayersAdded] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      const [tRes, pRes] = await Promise.all([
        fetch(`/api/tournaments/${tournamentId}`),
        fetch("/api/players"),
      ]);

      if (tRes.ok) {
        const t = await tRes.json();
        setTournament(t);
      }
      if (pRes.ok) {
        const players = await pRes.json();
        setAllPlayers(players);
      }
      setLoading(false);
    }
    load();
  }, [tournamentId]);

  function togglePlayer(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleAddPlayers() {
    if (selectedIds.size < 2) {
      setError("Select at least 2 players");
      return;
    }
    setError("");
    setSaving(true);

    try {
      const res = await fetch(`/api/tournaments/${tournamentId}/players`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ player_ids: Array.from(selectedIds) }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to add players");
        return;
      }

      setPlayersAdded(true);
    } finally {
      setSaving(false);
    }
  }

  async function handleGenerate() {
    setError("");
    setGenerating(true);

    try {
      const res = await fetch(`/api/tournaments/${tournamentId}/generate`, {
        method: "POST",
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to generate schedule");
        return;
      }

      router.push("/matches");
    } finally {
      setGenerating(false);
    }
  }

  const matchCount =
    selectedIds.size >= 2
      ? (selectedIds.size * (selectedIds.size - 1)) / 2
      : 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin h-6 w-6 border-2 border-zinc-600 border-t-zinc-200 rounded-full" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/" className="text-zinc-600 hover:text-zinc-300 transition-colors duration-150">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-xl font-semibold text-zinc-50 tracking-tight">Tournament Setup</h1>
          {tournament && (
            <p className="text-zinc-500 text-sm">{tournament.name}</p>
          )}
        </div>
      </div>

      {/* Step 1: Select players */}
      <div
        className={`rounded-xl bg-zinc-900 border p-6 transition-colors duration-200 ${
          playersAdded ? "border-zinc-700" : "border-zinc-800"
        }`}
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                playersAdded
                  ? "bg-zinc-200 text-zinc-900"
                  : "bg-white text-zinc-900"
              }`}
            >
              {playersAdded ? <Check className="h-3.5 w-3.5" /> : "1"}
            </div>
            <h2 className="text-sm font-medium text-zinc-200">Select Players</h2>
          </div>
          {selectedIds.size > 0 && (
            <span className="text-xs text-zinc-500">
              {selectedIds.size} selected · {matchCount} matches
            </span>
          )}
        </div>

        {allPlayers.length === 0 ? (
          <div className="text-center py-8">
            <Users className="h-8 w-8 text-zinc-700 mx-auto mb-3" />
            <p className="text-zinc-500 text-sm mb-3">No players in the system yet</p>
            <Link
              href="/players"
              className="text-zinc-300 hover:text-zinc-50 text-sm font-medium transition-colors duration-150"
            >
              Go add players first →
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
              {allPlayers.map((player) => {
                const selected = selectedIds.has(player.id);
                return (
                  <button
                    key={player.id}
                    onClick={() => !playersAdded && togglePlayer(player.id)}
                    disabled={playersAdded}
                    className={`flex items-center justify-between rounded-lg border px-4 py-3 text-left transition-all duration-150 ${
                      selected
                        ? "border-zinc-400 bg-zinc-800"
                        : "border-zinc-800 hover:border-zinc-600 hover:bg-zinc-800/50"
                    } ${playersAdded ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
                  >
                    <div>
                      <p className="text-sm font-medium text-zinc-100">{player.name}</p>
                      <p className="text-xs text-zinc-600">
                        Rating: {Number(player.rating).toFixed(0)}
                      </p>
                    </div>
                    {selected && (
                      <Check className="h-4 w-4 text-zinc-300 flex-shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {!playersAdded && (
              <>
                {error && (
                  <p className="text-sm text-red-400 mb-3">{error}</p>
                )}
                <button
                  onClick={handleAddPlayers}
                  disabled={saving || selectedIds.size < 2}
                  className="w-full rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-zinc-900 hover:bg-zinc-100 disabled:opacity-40 transition-colors duration-150"
                >
                  {saving ? "Adding..." : `Confirm ${selectedIds.size} Players`}
                </button>
              </>
            )}

            {playersAdded && (
              <p className="text-sm text-zinc-300 font-medium">
                ✓ {selectedIds.size} players added to tournament
              </p>
            )}
          </>
        )}
      </div>

      {/* Step 2: Generate schedule */}
      <div
        className={`rounded-xl bg-zinc-900 border border-zinc-800 p-6 transition-opacity duration-200 ${
          playersAdded ? "opacity-100" : "opacity-30 pointer-events-none"
        }`}
      >
        <div className="flex items-center gap-3 mb-5">
          <div className="w-6 h-6 rounded-full bg-zinc-700 text-zinc-200 flex items-center justify-center text-xs font-bold">
            2
          </div>
          <h2 className="text-sm font-medium text-zinc-200">Generate Schedule</h2>
        </div>

        <div className="rounded-lg bg-zinc-800/50 border border-zinc-800 p-4 mb-4 text-sm text-zinc-500 space-y-1">
          <p>
            <span className="text-zinc-300 font-medium">{selectedIds.size} players</span> will produce{" "}
            <span className="text-zinc-300 font-medium">{matchCount} league matches</span>
          </p>
          <p>Each player plays every other player exactly once</p>
          <p>All matches created as pending — activate each when ready to play</p>
        </div>

        {error && playersAdded && (
          <p className="text-sm text-red-400 mb-3">{error}</p>
        )}

        <button
          onClick={handleGenerate}
          disabled={generating || !playersAdded}
          className="w-full rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-zinc-900 hover:bg-zinc-100 disabled:opacity-40 transition-colors duration-150 flex items-center justify-center gap-2"
        >
          <Zap className="h-4 w-4" />
          {generating ? "Generating..." : "Generate All Matches →"}
        </button>
      </div>
    </div>
  );
}
