// components/matches/MatchCard.tsx
"use client";

import { Badge } from "@/components/ui/badge";
import type { MatchWithPlayers } from "@/types/app";
import { Calendar } from "lucide-react";

type Props = {
  match: MatchWithPlayers;
  onActivate?: (matchId: string) => void;
  onSubmitResult?: (matchId: string) => void;
};

export function MatchCard({ match, onActivate, onSubmitResult }: Props) {
  const isCompleted = match.status === "completed";
  const isActive = match.status === "active";
  const isPending = match.status === "pending";

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 hover:border-zinc-700 transition-all duration-150">
      {/* Phase and Status */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Badge variant={match.phase as "league" | "semi" | "final"}>
            {match.phase.toUpperCase()}
          </Badge>
          {match.round_no && (
            <span className="text-xs text-zinc-600">R{match.round_no}</span>
          )}
        </div>
        <Badge variant={match.status as "pending" | "active" | "completed"}>
          {match.status}
        </Badge>
      </div>

      {/* Players and Score */}
      <div className="flex items-center justify-between gap-3">
        <div
          className={`flex-1 text-center ${
            isCompleted && match.winner_id === match.player1_id
              ? "text-zinc-50"
              : "text-zinc-400"
          }`}
        >
          <p className={`text-sm font-semibold leading-tight ${
            isCompleted && match.winner_id === match.player1_id
              ? "text-zinc-50"
              : "text-zinc-300"
          }`}>
            {match.player1.name}
          </p>
          {isCompleted && (
            <p className="text-3xl font-semibold mt-1 tracking-tight text-zinc-50">
              {match.player1_games_won}
            </p>
          )}
        </div>

        <div className="text-center min-w-[40px]">
          {isCompleted ? (
            <span className="text-zinc-700 text-sm">—</span>
          ) : (
            <span className="text-zinc-700 text-xs font-medium">VS</span>
          )}
          {match.best_of && (
            <p className="text-xs text-zinc-600 mt-1">BO{match.best_of}</p>
          )}
        </div>

        <div
          className={`flex-1 text-center ${
            isCompleted && match.winner_id === match.player2_id
              ? "text-zinc-50"
              : "text-zinc-400"
          }`}
        >
          <p className={`text-sm font-semibold leading-tight ${
            isCompleted && match.winner_id === match.player2_id
              ? "text-zinc-50"
              : "text-zinc-300"
          }`}>
            {match.player2.name}
          </p>
          {isCompleted && (
            <p className="text-3xl font-semibold mt-1 tracking-tight text-zinc-50">
              {match.player2_games_won}
            </p>
          )}
        </div>
      </div>

      {/* Meta info */}
      {match.scheduled_at && (
        <div className="mt-3 flex items-center gap-1.5 text-xs text-zinc-600">
          <Calendar className="h-3 w-3" />
          {new Date(match.scheduled_at).toLocaleString()}
        </div>
      )}

      {/* Winner indicator */}
      {isCompleted && match.winner && (
        <div className="mt-3 text-center text-xs font-medium text-zinc-400 bg-zinc-800 rounded-lg py-1.5">
          {match.winner.name} wins
        </div>
      )}

      {/* Action buttons */}
      <div className="mt-3 flex gap-2">
        {isPending && onActivate && (
          <button
            onClick={() => onActivate(match.id)}
            className="flex-1 rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-700 hover:text-zinc-50 transition-all duration-150"
          >
            Set Format & Activate
          </button>
        )}
        {isActive && onSubmitResult && (
          <button
            onClick={() => onSubmitResult(match.id)}
            className="flex-1 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-100 transition-colors duration-150"
          >
            Submit Result
          </button>
        )}
      </div>
    </div>
  );
}
