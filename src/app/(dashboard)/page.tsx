// src/app/(dashboard)/page.tsx
import { createClient } from "@/lib/supabase/server";
import { Activity, CheckCircle, Clock, Users, Plus } from "lucide-react";
import Link from "next/link";

async function getDashboardData() {
  const supabase = await createClient();

  const { data: tournaments } = await supabase
    .from("tournaments")
    .select("*")
    .order("created_at", { ascending: false });

  const activeTournament = tournaments?.find(
    (t) => t.status !== "completed"
  ) ?? null;

  if (!activeTournament) {
    return { activeTournament: null, stats: null, tournaments: tournaments ?? [] };
  }

  const [matchesRes, playersRes] = await Promise.all([
    supabase
      .from("matches")
      .select("status, phase")
      .eq("tournament_id", activeTournament.id),
    supabase
      .from("tournament_players")
      .select("player_id")
      .eq("tournament_id", activeTournament.id),
  ]);

  const matches = matchesRes.data ?? [];
  const leagueMatches = matches.filter((m) => m.phase === "league");

  const stats = {
    totalPlayers: playersRes.data?.length ?? 0,
    totalMatches: leagueMatches.length,
    completedMatches: leagueMatches.filter((m) => m.status === "completed").length,
    activeMatches: leagueMatches.filter((m) => m.status === "active").length,
    pendingMatches: leagueMatches.filter((m) => m.status === "pending").length,
  };

  return { activeTournament, stats, tournaments: tournaments ?? [] };
}

export default async function DashboardPage() {
  const { activeTournament, stats, tournaments } = await getDashboardData();

  const progressPct =
    stats && stats.totalMatches > 0
      ? Math.round((stats.completedMatches / stats.totalMatches) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-50 tracking-tight">Dashboard</h1>
          <p className="text-zinc-500 text-sm mt-0.5">Pool Tournament Management</p>
        </div>
        <Link
          href="/tournaments/new"
          className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-zinc-900 hover:bg-zinc-100 transition-colors duration-150"
        >
          <Plus className="h-4 w-4" />
          New Tournament
        </Link>
      </div>

      {!activeTournament ? (
        <div className="rounded-xl border border-dashed border-zinc-800 p-16 text-center">
          <p className="text-zinc-400 text-base mb-1.5">No active tournament</p>
          <p className="text-zinc-600 text-sm mb-6">
            Create a tournament to get started
          </p>
          <Link
            href="/tournaments/new"
            className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-2.5 text-sm font-semibold text-zinc-900 hover:bg-zinc-100 transition-colors duration-150"
          >
            <Plus className="h-4 w-4" />
            Create Tournament
          </Link>
        </div>
      ) : (
        <>
          {/* Active tournament card */}
          <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-6">
            <div className="flex items-start justify-between flex-wrap gap-4">
              <div>
                <p className="text-xs font-medium text-zinc-600 uppercase tracking-widest mb-1">
                  Active Tournament
                </p>
                <h2 className="text-xl font-semibold text-zinc-50">
                  {activeTournament.name}
                </h2>
                <span
                  className={`inline-block mt-2 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                    activeTournament.status === "active"
                      ? "bg-zinc-100 text-zinc-900"
                      : activeTournament.status === "knockout_active"
                        ? "bg-zinc-700 text-zinc-200"
                        : activeTournament.status === "draft"
                          ? "bg-zinc-800 text-zinc-400"
                          : "bg-zinc-800 text-zinc-400"
                  }`}
                >
                  {activeTournament.status.replace(/_/g, " ")}
                </span>
              </div>
              <div className="flex gap-2 flex-wrap">
                {activeTournament.status === "draft" && (
                  <Link
                    href={`/tournaments/${activeTournament.id}/setup`}
                    className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-zinc-900 hover:bg-zinc-100 transition-colors duration-150"
                  >
                    Setup Tournament
                  </Link>
                )}
                <Link
                  href="/matches"
                  className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800 hover:text-zinc-50 transition-colors duration-150"
                >
                  View Matches
                </Link>
                <Link
                  href="/standings"
                  className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800 hover:text-zinc-50 transition-colors duration-150"
                >
                  Standings
                </Link>
              </div>
            </div>
          </div>

          {/* Stats */}
          {stats && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { label: "Players", value: stats.totalPlayers, icon: Users },
                { label: "Completed", value: stats.completedMatches, icon: CheckCircle },
                { label: "In Progress", value: stats.activeMatches, icon: Activity },
                { label: "Pending", value: stats.pendingMatches, icon: Clock },
              ].map(({ label, value, icon: Icon }) => (
                <div
                  key={label}
                  className="rounded-xl bg-zinc-900 border border-zinc-800 p-5"
                >
                  <Icon className="h-4 w-4 text-zinc-600 mb-3" />
                  <p className="text-3xl font-semibold text-zinc-50 tracking-tight">{value}</p>
                  <p className="text-xs text-zinc-500 mt-0.5">{label}</p>
                </div>
              ))}
            </div>
          )}

          {/* Progress bar */}
          {stats && stats.totalMatches > 0 && (
            <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-6">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-sm font-medium text-zinc-200">League Progress</h3>
                <span className="text-xs text-zinc-500">
                  {stats.completedMatches} / {stats.totalMatches} matches
                </span>
              </div>
              <div className="w-full bg-zinc-800 rounded-full h-1.5">
                <div
                  className="bg-white h-1.5 rounded-full transition-all duration-700"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className="text-xs text-zinc-600 mt-2">{progressPct}% complete</p>
            </div>
          )}
        </>
      )}

      {/* All tournaments list */}
      {tournaments.length > 0 && (
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-800">
            <h3 className="text-sm font-medium text-zinc-200">All Tournaments</h3>
          </div>
          <div className="divide-y divide-zinc-800">
            {tournaments.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between px-6 py-4 hover:bg-zinc-800/50 transition-colors duration-150"
              >
                <div>
                  <p className="text-sm font-medium text-zinc-100">{t.name}</p>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    {new Date(t.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                      t.status === "completed"
                        ? "bg-zinc-800 text-zinc-500"
                        : t.status === "active"
                          ? "bg-zinc-100 text-zinc-900"
                          : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    {t.status.replace(/_/g, " ")}
                  </span>
                  {t.status === "draft" && (
                    <Link
                      href={`/tournaments/${t.id}/setup`}
                      className="text-xs text-zinc-400 hover:text-zinc-50 font-medium transition-colors duration-150"
                    >
                      Setup →
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
