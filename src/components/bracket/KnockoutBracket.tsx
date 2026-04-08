// components/bracket/KnockoutBracket.tsx
"use client";

import type { BracketMatch } from "@/types/app";
import { Trophy } from "lucide-react";

type Props = {
  semiFinal1: BracketMatch | null;
  semiFinal2: BracketMatch | null;
  final: BracketMatch | null;
};

function BracketSlot({ match, label }: { match: BracketMatch | null; label: string }) {
  if (!match) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-800 p-5 text-center">
        <p className="text-xs text-zinc-600 mb-1">{label}</p>
        <p className="text-sm text-zinc-700">TBD</p>
      </div>
    );
  }

  const player1Won = match.winner_id === match.player1_id;
  const player2Won = match.winner_id === match.player2_id;
  const isComplete = match.status === "completed";

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 hover:border-zinc-700 transition-colors duration-150">
      <p className="text-xs font-medium text-zinc-600 uppercase tracking-wide mb-3">
        {label}
      </p>

      {/* Player 1 */}
      <div
        className={`flex items-center justify-between px-3 py-2.5 rounded-lg mb-1.5 transition-colors ${
          player1Won
            ? "bg-zinc-700 border border-zinc-600"
            : "bg-zinc-800/50 border border-transparent"
        }`}
      >
        <span className={`text-sm font-medium ${player1Won ? "text-zinc-50" : "text-zinc-400"}`}>
          {match.player1?.name ?? "TBD"}
          {player1Won && isComplete && (
            <span className="ml-1.5 text-xs text-zinc-400">✓</span>
          )}
        </span>
        {isComplete && (
          <span className={`font-mono font-bold text-base ${player1Won ? "text-zinc-50" : "text-zinc-600"}`}>
            {match.player1_games_won}
          </span>
        )}
      </div>

      {/* Player 2 */}
      <div
        className={`flex items-center justify-between px-3 py-2.5 rounded-lg transition-colors ${
          player2Won
            ? "bg-zinc-700 border border-zinc-600"
            : "bg-zinc-800/50 border border-transparent"
        }`}
      >
        <span className={`text-sm font-medium ${player2Won ? "text-zinc-50" : "text-zinc-400"}`}>
          {match.player2?.name ?? "TBD"}
          {player2Won && isComplete && (
            <span className="ml-1.5 text-xs text-zinc-400">✓</span>
          )}
        </span>
        {isComplete && (
          <span className={`font-mono font-bold text-base ${player2Won ? "text-zinc-50" : "text-zinc-600"}`}>
            {match.player2_games_won}
          </span>
        )}
      </div>

      {match.best_of && (
        <p className="mt-2.5 text-xs text-zinc-700 text-center">
          Best of {match.best_of}
        </p>
      )}
    </div>
  );
}

export function KnockoutBracket({ semiFinal1, semiFinal2, final }: Props) {
  const champion =
    final?.status === "completed" && final.winner_id
      ? final.winner_id === final.player1_id
        ? final.player1
        : final.player2
      : null;

  return (
    <div className="space-y-8">
      {/* Champion banner */}
      {champion && (
        <div className="rounded-2xl bg-zinc-900 border border-zinc-700 p-8 text-center">
          <div className="w-12 h-12 rounded-full bg-zinc-800 flex items-center justify-center mx-auto mb-3">
            <Trophy className="h-6 w-6 text-zinc-300" />
          </div>
          <p className="text-xs font-medium text-zinc-600 uppercase tracking-widest mb-1">
            Tournament Champion
          </p>
          <p className="text-3xl font-semibold text-zinc-50 tracking-tight">
            {champion.name}
          </p>
        </div>
      )}

      {/* Bracket grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Semi-finals */}
        <div className="space-y-3">
          <h3 className="text-xs font-medium text-zinc-600 uppercase tracking-widest text-center mb-4">
            Semi Finals
          </h3>
          <BracketSlot match={semiFinal1} label="Semi Final 1 · 1st vs 4th" />
          <BracketSlot match={semiFinal2} label="Semi Final 2 · 2nd vs 3rd" />
        </div>

        {/* Connector */}
        <div className="hidden lg:flex flex-col items-center justify-center pt-16">
          <div className="w-px h-32 bg-zinc-800" />
          <div className="text-xs text-zinc-700 py-2 tracking-wide">→</div>
          <div className="w-px h-32 bg-zinc-800" />
        </div>

        {/* Final */}
        <div>
          <h3 className="text-xs font-medium text-zinc-600 uppercase tracking-widest text-center mb-4">
            Final
          </h3>
          <BracketSlot match={final} label="Grand Final" />
        </div>
      </div>
    </div>
  );
}
