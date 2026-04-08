// components/matches/ActivateMatchModal.tsx
"use client";

import { useState } from "react";
import { X } from "lucide-react";

type Props = {
  matchId: string;
  player1Name: string;
  player2Name: string;
  onClose: () => void;
  onSuccess: () => void;
};

const PRESET_FORMATS = [1, 3, 5, 7];

export function ActivateMatchModal({
  matchId,
  player1Name,
  player2Name,
  onClose,
  onSuccess,
}: Props) {
  const [bestOf, setBestOf] = useState<number>(3);
  const [customBestOf, setCustomBestOf] = useState<string>("");
  const [useCustom, setUseCustom] = useState(false);
  const [scheduledAt, setScheduledAt] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const effectiveBestOf = useCustom ? parseInt(customBestOf) : bestOf;
  const gamesNeeded = effectiveBestOf ? Math.ceil(effectiveBestOf / 2) : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!effectiveBestOf || effectiveBestOf % 2 === 0 || effectiveBestOf < 1) {
      setError("Best of must be a positive odd number");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/matches/${matchId}/activate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          best_of: effectiveBestOf,
          scheduled_at: scheduledAt || null,
          notes: notes || null,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to activate match");
        return;
      }

      onSuccess();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl bg-zinc-900 border border-zinc-800 shadow-2xl">
        <div className="flex items-center justify-between p-6 border-b border-zinc-800">
          <div>
            <h2 className="text-base font-semibold text-zinc-50">Activate Match</h2>
            <p className="text-zinc-500 text-xs mt-0.5">
              {player1Name} vs {player2Name}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-zinc-600 hover:text-zinc-300 transition-colors duration-150"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Format selection */}
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-3 uppercase tracking-wide">
              Match Format
            </label>
            <div className="flex gap-2 flex-wrap">
              {PRESET_FORMATS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => { setBestOf(f); setUseCustom(false); }}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold border transition-all duration-150 ${
                    !useCustom && bestOf === f
                      ? "border-zinc-400 bg-zinc-700 text-zinc-50"
                      : "border-zinc-800 bg-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
                  }`}
                >
                  BO{f}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setUseCustom(true)}
                className={`px-4 py-2 rounded-lg text-sm font-semibold border transition-all duration-150 ${
                  useCustom
                    ? "border-zinc-400 bg-zinc-700 text-zinc-50"
                    : "border-zinc-800 bg-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
                }`}
              >
                Custom
              </button>
            </div>

            {useCustom && (
              <input
                type="number"
                value={customBestOf}
                onChange={(e) => setCustomBestOf(e.target.value)}
                placeholder="Enter odd number (e.g. 9)"
                min={1}
                step={2}
                className="mt-3 w-full rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-zinc-500 focus:border-zinc-500 transition-colors duration-150"
              />
            )}

            {gamesNeeded && (
              <p className="mt-2 text-xs text-zinc-600">
                First to {gamesNeeded} game{gamesNeeded !== 1 ? "s" : ""} wins
              </p>
            )}
          </div>

          {/* Optional schedule */}
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-2 uppercase tracking-wide">
              Scheduled Time (optional)
            </label>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-1 focus:ring-zinc-500 focus:border-zinc-500 transition-colors duration-150"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-2 uppercase tracking-wide">
              Notes (optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Table 3"
              className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-zinc-500 focus:border-zinc-500 transition-colors duration-150"
            />
          </div>

          {error && (
            <p className="text-sm text-red-400 bg-red-950/50 border border-red-900 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 transition-all duration-150"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-zinc-900 hover:bg-zinc-100 disabled:opacity-40 transition-colors duration-150"
            >
              {loading ? "Activating..." : "Activate Match"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
