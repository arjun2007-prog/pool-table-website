// src/app/(dashboard)/players/page.tsx
import { createClient } from "@/lib/supabase/server";
import { CreatePlayerForm } from "@/components/players/CreatePlayerForm";
import { BADGE_META } from "@/lib/algorithms/badges";
import type { PlayerRow, BadgeKey } from "@/types/database";

async function getPlayers() {
  const supabase = await createClient();

  const [{ data: players }, { data: badgeRows }] = await Promise.all([
    supabase.from("players").select("*").order("name"),
    supabase.from("player_badges").select("player_id, badge_key"),
  ]);

  // Build player_id → unique badge keys (across all tournaments)
  const badgeMap = new Map<string, Set<BadgeKey>>();
  for (const row of badgeRows ?? []) {
    if (!badgeMap.has(row.player_id)) badgeMap.set(row.player_id, new Set());
    badgeMap.get(row.player_id)!.add(row.badge_key as BadgeKey);
  }

  return {
    players: players ?? [],
    badgeMap,
  };
}

export default async function PlayersPage() {
  const { players, badgeMap } = await getPlayers();
  const active = players.filter((p) => p.active);
  const inactive = players.filter((p) => !p.active);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-50 tracking-tight">Players</h1>
        <p className="text-zinc-500 text-sm mt-0.5">
          Manage registered players. Players can be added to any tournament.
        </p>
      </div>

      {/* Create player */}
      <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-6">
        <h2 className="text-sm font-medium text-zinc-200 mb-4">
          Register New Player
        </h2>
        <CreatePlayerForm />
      </div>

      {/* Active players */}
      <div className="rounded-xl bg-zinc-900 border border-zinc-800 overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
          <h2 className="text-sm font-medium text-zinc-200">Active Players</h2>
          <span className="text-xs text-zinc-600">{active.length} players</span>
        </div>

        {active.length === 0 ? (
          <div className="px-6 py-12 text-center text-zinc-600 text-sm">
            No players yet — add your first player above
          </div>
        ) : (
          <div className="divide-y divide-zinc-800">
            {active.map((player) => (
              <div
                key={player.id}
                className="flex items-center justify-between px-6 py-4 hover:bg-zinc-800/50 transition-colors duration-150"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-semibold text-zinc-300">
                      {player.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-zinc-100">{player.name}</p>
                    <p className="text-xs text-zinc-600">
                      Joined {new Date(player.created_at).toLocaleDateString()}
                    </p>
                    {(badgeMap.get(player.id)?.size ?? 0) > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {[...badgeMap.get(player.id)!].map((key) => {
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
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-6 text-sm">
                  <div className="text-right">
                    <p className="text-xs text-zinc-600">ELO</p>
                    <p className="font-mono text-sm font-semibold text-zinc-200">
                      {Number(player.rating).toFixed(0)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Inactive players */}
      {inactive.length > 0 && (
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-800">
            <h2 className="text-sm font-medium text-zinc-600">
              Inactive ({inactive.length})
            </h2>
          </div>
          <div className="divide-y divide-zinc-800">
            {inactive.map((player) => (
              <div
                key={player.id}
                className="flex items-center gap-3 px-6 py-4 opacity-40"
              >
                <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center">
                  <span className="text-xs text-zinc-500">
                    {player.name.charAt(0).toUpperCase()}
                  </span>
                </div>
                <p className="text-sm text-zinc-500">{player.name}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
