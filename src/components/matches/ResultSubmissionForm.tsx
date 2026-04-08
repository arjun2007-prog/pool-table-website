// components/matches/ResultSubmissionForm.tsx
"use client";

import { calculateGameDominance } from "@/lib/algorithms/dominance";
import type { MatchGameInput, MatchWithPlayers } from "@/types/app";
import type { WinType } from "@/types/database";
import { Minus, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";

type Props = {
  match: MatchWithPlayers;
  onClose: () => void;
  onSuccess: () => void;
};

type GameEntry = MatchGameInput & { id: number };

export function ResultSubmissionForm({ match, onClose, onSuccess }: Props) {
  const gamesNeeded = match.games_needed_to_win!;
  const [games, setGames] = useState<GameEntry[]>([
    {
      id: 1,
      game_number: 1,
      winner_id: match.player1_id,
      loser_id: match.player2_id,
      win_type: "clean_8ball",
      loser_balls_left: 0,
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const p1Wins = games.filter((g) => g.winner_id === match.player1_id).length;
  const p2Wins = games.filter((g) => g.winner_id === match.player2_id).length;
  const matchComplete = p1Wins === gamesNeeded || p2Wins === gamesNeeded;

  function addGame() {
    const nextNumber = games.length + 1;
    const winner = p1Wins >= p2Wins ? match.player1_id : match.player2_id;
    const loser = winner === match.player1_id ? match.player2_id : match.player1_id;

    setGames([
      ...games,
      {
        id: nextNumber,
        game_number: nextNumber,
        winner_id: winner,
        loser_id: loser,
        win_type: "clean_8ball",
        loser_balls_left: 0,
      },
    ]);
  }

  function removeGame(idx: number) {
    const updated = games
      .filter((_, i) => i !== idx)
      .map((g, i) => ({ ...g, game_number: i + 1, id: i + 1 }));
    setGames(updated);
  }

  function updateGame(idx: number, field: keyof GameEntry, value: string | number) {
    setGames((prev) =>
      prev.map((g, i) => {
        if (i !== idx) return g;
        const updated = { ...g, [field]: value };
        if (field === "winner_id") {
          updated.loser_id =
            value === match.player1_id ? match.player2_id : match.player1_id;
        }
        return updated;
      })
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!matchComplete) {
      setError(`Match is not complete. One player must win ${gamesNeeded} games.`);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/matches/${match.id}/result`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ games }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to submit result");
        return;
      }

      onSuccess();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-zinc-900 border border-zinc-800 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-zinc-800 sticky top-0 bg-zinc-900 z-10">
          <div>
            <h2 className="text-base font-semibold text-zinc-50">Submit Result</h2>
            <p className="text-zinc-500 text-xs mt-0.5">
              {match.player1.name} vs {match.player2.name} · Best of {match.best_of}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-zinc-600 hover:text-zinc-300 transition-colors duration-150"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {/* Live score tracker */}
          <div className="flex items-center justify-around bg-zinc-800 rounded-xl p-5 mb-6">
            <div className="text-center">
              <p className="text-xs font-medium text-zinc-500 truncate max-w-[120px] mb-1">
                {match.player1.name}
              </p>
              <p className="text-5xl font-semibold text-zinc-50 tracking-tight">{p1Wins}</p>
            </div>
            <div className="text-zinc-700 text-lg font-light">—</div>
            <div className="text-center">
              <p className="text-xs font-medium text-zinc-500 truncate max-w-[120px] mb-1">
                {match.player2.name}
              </p>
              <p className="text-5xl font-semibold text-zinc-50 tracking-tight">{p2Wins}</p>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="space-y-3">
              {games.map((game, idx) => {
                const dominance = calculateGameDominance(game.win_type, game.loser_balls_left);
                return (
                  <div
                    key={game.id}
                    className="rounded-xl border border-zinc-800 bg-zinc-800/50 p-4"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wide">
                        Game {game.game_number}
                      </h3>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-zinc-400 bg-zinc-800 border border-zinc-700 px-2 py-0.5 rounded-full">
                          +{dominance.toFixed(1)} DOM
                        </span>
                        {games.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeGame(idx)}
                            className="text-zinc-600 hover:text-red-400 transition-colors duration-150"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {/* Winner */}
                      <div>
                        <label className="block text-xs text-zinc-600 mb-1.5">Winner</label>
                        <select
                          value={game.winner_id}
                          onChange={(e) => updateGame(idx, "winner_id", e.target.value)}
                          className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-1 focus:ring-zinc-500 focus:border-zinc-500 transition-colors duration-150"
                        >
                          <option value={match.player1_id}>{match.player1.name}</option>
                          <option value={match.player2_id}>{match.player2.name}</option>
                        </select>
                      </div>

                      {/* Win type */}
                      <div>
                        <label className="block text-xs text-zinc-600 mb-1.5">Win Type</label>
                        <select
                          value={game.win_type}
                          onChange={(e) => updateGame(idx, "win_type", e.target.value as WinType)}
                          className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-1 focus:ring-zinc-500 focus:border-zinc-500 transition-colors duration-150"
                        >
                          <option value="clean_8ball">Clean 8-ball</option>
                          <option value="opponent_black_foul">Opponent Black Foul</option>
                        </select>
                      </div>

                      {/* Loser balls left */}
                      <div>
                        <label className="block text-xs text-zinc-600 mb-1.5">Opponent Balls Left</label>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateGame(idx, "loser_balls_left", Math.max(0, game.loser_balls_left - 1))
                            }
                            className="rounded-lg border border-zinc-700 bg-zinc-900 p-1.5 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-all duration-150"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-8 text-center font-mono font-semibold text-zinc-100 text-sm">
                            {game.loser_balls_left}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateGame(idx, "loser_balls_left", Math.min(7, game.loser_balls_left + 1))
                            }
                            className="rounded-lg border border-zinc-700 bg-zinc-900 p-1.5 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-all duration-150"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {!matchComplete && (
              <button
                type="button"
                onClick={addGame}
                className="mt-3 w-full rounded-xl border border-dashed border-zinc-800 px-4 py-3 text-sm font-medium text-zinc-600 hover:border-zinc-600 hover:text-zinc-400 transition-all duration-150"
              >
                + Add Game {games.length + 1}
              </button>
            )}

            {matchComplete && (
              <div className="mt-3 rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm font-medium text-zinc-200 text-center">
                {p1Wins === gamesNeeded ? match.player1.name : match.player2.name} wins{" "}
                {Math.max(p1Wins, p2Wins)}–{Math.min(p1Wins, p2Wins)}
              </div>
            )}

            {error && (
              <p className="mt-3 text-sm text-red-400 bg-red-950/50 border border-red-900 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 transition-all duration-150"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !matchComplete}
                className="flex-1 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-zinc-900 hover:bg-zinc-100 disabled:opacity-40 transition-colors duration-150"
              >
                {loading ? "Submitting..." : "Submit Result"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
