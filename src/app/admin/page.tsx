"use client";

import { ActivateMatchModal } from "@/components/matches/ActivateMatchModal";
import { ResultSubmissionForm } from "@/components/matches/ResultSubmissionForm";
import type { MatchWithPlayers } from "@/types/app";
import type { PlayerRow, TournamentRow } from "@/types/database";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

export default function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && sessionStorage.getItem("adminAuthed") === "1") {
      setAuthed(true);
    }
  }, []);

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await fetch("/api/admin/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (data.ok) {
        sessionStorage.setItem("adminAuthed", "1");
        setAuthed(true);
      } else {
        setAuthError("Incorrect password");
      }
    } finally {
      setAuthLoading(false);
    }
  }

  if (!authed) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-xl bg-zinc-900 border border-zinc-800 p-6 animate-modal">
          <div className="flex items-center justify-between mb-5">
            <h1 className="text-lg font-semibold text-zinc-50">Admin</h1>
            <Link href="/" className="text-xs text-zinc-600 hover:text-zinc-400 transition-colors">
              Back to site
            </Link>
          </div>
          <form onSubmit={handleAuth} className="space-y-4">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              autoFocus
              className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-zinc-500 focus:border-zinc-500 transition-colors"
            />
            {authError && <p className="text-sm text-red-400">{authError}</p>}
            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-zinc-900 hover:bg-zinc-100 disabled:opacity-40 transition-colors"
            >
              {authLoading ? "..." : "Enter"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return <AdminPanel />;
}

function AdminPanel() {
  const [players, setPlayers] = useState<PlayerRow[]>([]);
  const [tournaments, setTournaments] = useState<TournamentRow[]>([]);
  const [matches, setMatches] = useState<MatchWithPlayers[]>([]);
  const [loading, setLoading] = useState(true);

  const [newPlayerName, setNewPlayerName] = useState("");
  const [newPlayerRating, setNewPlayerRating] = useState("1000");
  const [playerLoading, setPlayerLoading] = useState(false);
  const [playerError, setPlayerError] = useState("");

  const [newTournamentName, setNewTournamentName] = useState("");
  const [tournamentLoading, setTournamentLoading] = useState(false);
  const [tournamentError, setTournamentError] = useState("");

  const [activatingMatch, setActivatingMatch] = useState<MatchWithPlayers | null>(null);
  const [submittingMatch, setSubmittingMatch] = useState<MatchWithPlayers | null>(null);

  const [matchFilter, setMatchFilter] = useState<"pending" | "active" | "all">("pending");

  const loadData = useCallback(async () => {
    const [pRes, tRes, mRes] = await Promise.all([
      fetch("/api/players?all=1"),
      fetch("/api/tournaments"),
      fetch("/api/matches"),
    ]);
    if (pRes.ok) {
      const data = await pRes.json();
      setPlayers(data);
    }
    if (tRes.ok) setTournaments(await tRes.json());
    if (mRes.ok) setMatches(await mRes.json());
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function createPlayer(e: React.FormEvent) {
    e.preventDefault();
    setPlayerError("");
    if (!newPlayerName.trim()) { setPlayerError("Name required"); return; }
    setPlayerLoading(true);
    try {
      const res = await fetch("/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newPlayerName.trim(), rating: parseFloat(newPlayerRating) || 1000 }),
      });
      if (!res.ok) { const d = await res.json(); setPlayerError(d.error || "Failed"); return; }
      setNewPlayerName("");
      setNewPlayerRating("1000");
      await loadData();
    } finally {
      setPlayerLoading(false);
    }
  }

  async function deletePlayer(id: string, name: string) {
    if (!confirm(`Delete ${name}? This may fail if they have matches.`)) return;
    const res = await fetch(`/api/players/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const d = await res.json();
      alert(d.error || "Failed to delete player");
      return;
    }
    await loadData();
  }

  async function createTournament(e: React.FormEvent) {
    e.preventDefault();
    setTournamentError("");
    if (!newTournamentName.trim()) { setTournamentError("Name required"); return; }
    setTournamentLoading(true);
    try {
      const res = await fetch("/api/tournaments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newTournamentName.trim() }),
      });
      if (!res.ok) { const d = await res.json(); setTournamentError(d.error || "Failed"); return; }
      setNewTournamentName("");
      await loadData();
    } finally {
      setTournamentLoading(false);
    }
  }

  async function deleteTournament(id: string, name: string) {
    if (!confirm(`Delete tournament "${name}"? This will delete all associated data.`)) return;
    const res = await fetch(`/api/tournaments/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const d = await res.json();
      alert(d.error || "Failed to delete tournament");
      return;
    }
    await loadData();
  }

  function logout() {
    sessionStorage.removeItem("adminAuthed");
    window.location.reload();
  }

  const filteredMatches = matches.filter((m) => {
    if (matchFilter === "all") return true;
    return m.status === matchFilter;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin h-6 w-6 border-2 border-zinc-600 border-t-zinc-200 rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 animate-page-in">
      <nav className="border-b border-zinc-800 bg-zinc-950/90 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <h1 className="text-sm font-semibold text-zinc-50">Admin Panel</h1>
          <div className="flex items-center gap-4">
            <Link href="/" className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors">
              Back to site
            </Link>
            <button onClick={logout} className="text-xs text-zinc-600 hover:text-zinc-400 transition-colors">
              Sign out
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-4 py-8 space-y-10">

        {/* Players */}
        <section>
          <h2 className="text-base font-semibold text-zinc-200 mb-4">Players</h2>

          <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-5 mb-4">
            <p className="text-xs font-medium text-zinc-500 uppercase tracking-wide mb-3">Add Player</p>
            <form onSubmit={createPlayer} className="flex flex-wrap gap-3 items-end">
              <div className="flex-1 min-w-[180px]">
                <input
                  type="text"
                  value={newPlayerName}
                  onChange={(e) => setNewPlayerName(e.target.value)}
                  placeholder="Player name"
                  className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-zinc-500 focus:border-zinc-500 transition-colors"
                />
              </div>
              <div className="w-28">
                <input
                  type="number"
                  value={newPlayerRating}
                  onChange={(e) => setNewPlayerRating(e.target.value)}
                  placeholder="1000"
                  min="0"
                  className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-zinc-500 focus:border-zinc-500 transition-colors"
                />
              </div>
              <button
                type="submit"
                disabled={playerLoading}
                className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-zinc-900 hover:bg-zinc-100 disabled:opacity-40 transition-colors"
              >
                {playerLoading ? "Adding..." : "Add"}
              </button>
              {playerError && <p className="w-full text-xs text-red-400">{playerError}</p>}
            </form>
          </div>

          <div className="rounded-xl bg-zinc-900 border border-zinc-800 overflow-hidden">
            {players.length === 0 ? (
              <p className="px-5 py-8 text-center text-zinc-600 text-sm">No players</p>
            ) : (
              <div className="divide-y divide-zinc-800">
                {players.map((p) => (
                  <div key={p.id} className="flex items-center justify-between px-5 py-3">
                    <div>
                      <span className="text-sm font-medium text-zinc-100">{p.name}</span>
                      {!p.active && <span className="ml-2 text-xs text-zinc-600">(inactive)</span>}
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-xs font-mono text-zinc-500">{Number(p.rating).toFixed(0)}</span>
                      <button
                        onClick={() => deletePlayer(p.id, p.name)}
                        className="text-xs text-zinc-600 hover:text-red-400 transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Tournaments */}
        <section>
          <h2 className="text-base font-semibold text-zinc-200 mb-4">Tournaments</h2>

          <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-5 mb-4">
            <p className="text-xs font-medium text-zinc-500 uppercase tracking-wide mb-3">Create Tournament</p>
            <form onSubmit={createTournament} className="flex gap-3 items-end">
              <div className="flex-1">
                <input
                  type="text"
                  value={newTournamentName}
                  onChange={(e) => setNewTournamentName(e.target.value)}
                  placeholder="Tournament name"
                  className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-zinc-500 focus:border-zinc-500 transition-colors"
                />
              </div>
              <button
                type="submit"
                disabled={tournamentLoading}
                className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-zinc-900 hover:bg-zinc-100 disabled:opacity-40 transition-colors"
              >
                {tournamentLoading ? "Creating..." : "Create"}
              </button>
            </form>
            {tournamentError && <p className="mt-2 text-xs text-red-400">{tournamentError}</p>}
          </div>

          <div className="rounded-xl bg-zinc-900 border border-zinc-800 overflow-hidden">
            {tournaments.length === 0 ? (
              <p className="px-5 py-8 text-center text-zinc-600 text-sm">No tournaments</p>
            ) : (
              <div className="divide-y divide-zinc-800">
                {tournaments.map((t) => (
                  <div key={t.id} className="flex items-center justify-between px-5 py-3">
                    <div>
                      <span className="text-sm font-medium text-zinc-100">{t.name}</span>
                      <span className="ml-2 text-xs text-zinc-600 capitalize">{t.status.replace(/_/g, " ")}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      {t.status === "draft" && (
                        <Link
                          href={`/tournaments/${t.id}/setup`}
                          className="text-xs text-zinc-400 hover:text-zinc-100 transition-colors"
                        >
                          Setup
                        </Link>
                      )}
                      <button
                        onClick={() => deleteTournament(t.id, t.name)}
                        className="text-xs text-zinc-600 hover:text-red-400 transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Matches */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-zinc-200">Matches</h2>
            <div className="flex gap-1.5">
              {(["pending", "active", "all"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setMatchFilter(f)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-all capitalize ${
                    matchFilter === f
                      ? "bg-zinc-100 text-zinc-900"
                      : "bg-zinc-800 border border-zinc-700 text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-zinc-900 border border-zinc-800 overflow-hidden">
            {filteredMatches.length === 0 ? (
              <p className="px-5 py-8 text-center text-zinc-600 text-sm">No matches</p>
            ) : (
              <div className="divide-y divide-zinc-800">
                {filteredMatches.map((m) => (
                  <div key={m.id} className="flex items-center justify-between px-5 py-3 gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-zinc-100 truncate">
                        {m.player1.name} <span className="text-zinc-600">vs</span> {m.player2.name}
                      </p>
                      <p className="text-xs text-zinc-600 mt-0.5 capitalize">
                        {m.phase} · {m.status}
                        {m.best_of && ` · BO${m.best_of}`}
                        {m.status === "completed" && m.winner && ` · ${m.winner.name} wins`}
                      </p>
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                      {m.status === "pending" && (
                        <button
                          onClick={() => setActivatingMatch(m)}
                          className="text-xs px-3 py-1.5 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-300 hover:bg-zinc-700 hover:text-zinc-50 transition-all"
                        >
                          Activate
                        </button>
                      )}
                      {m.status === "active" && (
                        <button
                          onClick={() => setSubmittingMatch(m)}
                          className="text-xs px-3 py-1.5 rounded-lg bg-white text-zinc-900 font-semibold hover:bg-zinc-100 transition-colors"
                        >
                          Set Result
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {activatingMatch && (
        <ActivateMatchModal
          matchId={activatingMatch.id}
          player1Name={activatingMatch.player1.name}
          player2Name={activatingMatch.player2.name}
          onClose={() => setActivatingMatch(null)}
          onSuccess={() => { setActivatingMatch(null); loadData(); }}
        />
      )}

      {submittingMatch && (
        <ResultSubmissionForm
          match={submittingMatch}
          onClose={() => setSubmittingMatch(null)}
          onSuccess={() => { setSubmittingMatch(null); loadData(); }}
        />
      )}
    </div>
  );
}
