// app/(dashboard)/standings/page.tsx
import { StandingsTable } from "@/components/standings/StandingsTable";
import { createClient } from "@/lib/supabase/server";
import type { BadgeKey } from "@/types/database";

async function getActiveTournamentStandings() {
  const supabase = await createClient();

  const { data: tournament } = await supabase
    .from("tournaments")
    .select("id, name, status")
    .not("status", "eq", "completed")
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  if (!tournament) return { tournament: null, standings: [], badges: new Map<string, BadgeKey[]>() };

  const [{ data: standings }, { data: badgeRows }] = await Promise.all([
    supabase
      .from("standings_view")
      .select("*")
      .eq("tournament_id", tournament.id)
      .order("current_rank", { ascending: true }),
    supabase
      .from("player_badges")
      .select("player_id, badge_key")
      .eq("tournament_id", tournament.id),
  ]);

  // Build player_id → BadgeKey[] map
  const badges = new Map<string, BadgeKey[]>();
  for (const row of badgeRows ?? []) {
    if (!badges.has(row.player_id)) badges.set(row.player_id, []);
    badges.get(row.player_id)!.push(row.badge_key as BadgeKey);
  }

  return { tournament, standings: standings ?? [], badges };
}

export default async function StandingsPage() {
  const { tournament, standings, badges } = await getActiveTournamentStandings();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-50 tracking-tight">Standings</h1>
        {tournament && (
          <p className="text-zinc-500 text-sm mt-0.5">{tournament.name}</p>
        )}
      </div>

      {!tournament ? (
        <div className="text-center py-16 text-zinc-600 text-sm">
          No active tournament
        </div>
      ) : standings.length === 0 ? (
        <div className="text-center py-16 text-zinc-600 text-sm">
          No results yet — standings will appear once matches are completed
        </div>
      ) : (
        <>
          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-600">
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2 h-2 rounded-full bg-zinc-400" />
              Top 4 qualify for semi-finals
            </span>
            <span className="text-zinc-700">P · W · L · GW · GL · GD · DOM</span>
          </div>

          <StandingsTable standings={standings} highlightTop={4} badges={badges} />

          {/* Dominance leaderboard */}
          <div className="mt-8">
            <h2 className="text-base font-semibold text-zinc-200 mb-4">
              Dominance Leaderboard
            </h2>
            <div className="rounded-xl border border-zinc-800 overflow-hidden">
              <table className="min-w-full divide-y divide-zinc-800 text-sm">
                <thead className="bg-zinc-900">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase tracking-wide">
                      Rank
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase tracking-wide">
                      Player
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 uppercase tracking-wide">
                      Score
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800 bg-zinc-900/50">
                  {[...standings]
                    .sort((a, b) => b.total_dominance_score - a.total_dominance_score)
                    .map((row, i) => (
                      <tr key={row.player_id} className="hover:bg-zinc-800/50 transition-colors duration-150">
                        <td className="px-4 py-3 text-sm font-semibold text-zinc-400">
                          {i + 1}
                        </td>
                        <td className="px-4 py-3 text-sm text-zinc-200 font-medium">
                          {row.player_name}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className="font-mono font-bold text-zinc-100 text-base">
                            {Number(row.total_dominance_score).toFixed(1)}
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
