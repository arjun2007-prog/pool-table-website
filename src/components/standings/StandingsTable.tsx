// components/standings/StandingsTable.tsx
"use client";

import type { StandingsRow, BadgeKey } from "@/types/database";
import { BADGE_META } from "@/lib/algorithms/badges";
import { Trophy } from "lucide-react";

type Props = {
  standings: StandingsRow[];
  highlightTop?: number;
  badges?: Map<string, BadgeKey[]>;
};

export function StandingsTable({ standings, highlightTop = 4, badges }: Props) {
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-800">
      <table className="min-w-full divide-y divide-zinc-800 text-sm">
        <thead className="bg-zinc-900">
          <tr>
            {["Rank", "Player", "P", "W", "L", "GW", "GL", "GD", "DOM", "ELO"].map((h) => (
              <th
                key={h}
                className={`px-4 py-3 text-xs font-medium text-zinc-600 uppercase tracking-wide ${
                  h === "Rank" || h === "Player" ? "text-left" : "text-center"
                }`}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-800">
          {standings.map((row) => {
            const qualifies = row.current_rank <= highlightTop;
            return (
              <tr
                key={row.player_id}
                className={`transition-colors duration-150 ${
                  qualifies
                    ? "bg-zinc-800/30 hover:bg-zinc-800/60"
                    : "hover:bg-zinc-800/30"
                }`}
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    {row.current_rank === 1 ? (
                      <Trophy className="h-3.5 w-3.5 text-zinc-400" />
                    ) : (
                      <span className="w-3.5" />
                    )}
                    <span className={`font-semibold text-sm ${qualifies ? "text-zinc-100" : "text-zinc-500"}`}>
                      {row.current_rank}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`font-medium text-sm ${qualifies ? "text-zinc-50" : "text-zinc-300"}`}>
                    {row.player_name}
                  </span>
                  {qualifies && (
                    <span className="ml-2 text-xs text-zinc-600 font-normal">Q</span>
                  )}
                  {badges && badges.get(row.player_id)?.length ? (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {badges.get(row.player_id)!.map((key) => {
                        const meta = BADGE_META[key];
                        return (
                          <span
                            key={key}
                            title={`${meta.label}: ${meta.description}`}
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-xs bg-zinc-800 text-zinc-400 border border-zinc-700 cursor-default"
                          >
                            <span>{meta.emoji}</span>
                            <span className="text-zinc-500">{meta.label}</span>
                          </span>
                        );
                      })}
                    </div>
                  ) : null}
                </td>
                <td className="px-4 py-3 text-center text-zinc-500 text-sm">
                  {row.matches_played}
                </td>
                <td className="px-4 py-3 text-center text-sm font-semibold text-zinc-200">
                  {row.match_wins}
                </td>
                <td className="px-4 py-3 text-center text-sm text-zinc-600">
                  {row.match_losses}
                </td>
                <td className="px-4 py-3 text-center text-sm text-zinc-500">
                  {row.games_won}
                </td>
                <td className="px-4 py-3 text-center text-sm text-zinc-600">
                  {row.games_lost}
                </td>
                <td className="px-4 py-3 text-center text-sm">
                  <span
                    className={
                      row.game_differential > 0
                        ? "text-zinc-200 font-semibold"
                        : row.game_differential < 0
                          ? "text-zinc-600 font-semibold"
                          : "text-zinc-600"
                    }
                  >
                    {row.game_differential > 0
                      ? `+${row.game_differential}`
                      : row.game_differential}
                  </span>
                </td>
                <td className="px-4 py-3 text-center">
                  <span className="font-mono text-sm font-semibold text-zinc-300">
                    {Number(row.total_dominance_score).toFixed(1)}
                  </span>
                </td>
                <td className="px-4 py-3 text-center text-xs text-zinc-600 font-mono">
                  {Number(row.rating).toFixed(0)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
