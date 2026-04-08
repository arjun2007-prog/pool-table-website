// app/api/matches/[id]/result/route.ts
import {
  calculateGameDominance,
  determineMatchWinner,
  validateMatchResult,
} from "@/lib/algorithms/dominance";
import { computeAllBadges } from "@/lib/algorithms/badges";
import { calculateElo } from "@/lib/algorithms/elo";
import { createAdminClient } from "@/lib/supabase/admin";
import type { MatchGameInput } from "@/types/app";
import { NextRequest, NextResponse } from "next/server";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: matchId } = await params;
  const body = await request.json();
  const { games }: { games: MatchGameInput[] } = body;

  const supabase = createAdminClient();

  // Fetch the match
  const { data: match, error: fetchError } = await supabase
    .from("matches")
    .select("*")
    .eq("id", matchId)
    .single();

  if (fetchError || !match) {
    return NextResponse.json({ error: "Match not found" }, { status: 404 });
  }

  if (match.status === "completed") {
    return NextResponse.json(
      { error: "Match result already submitted" },
      { status: 400 }
    );
  }

  if (match.status !== "active") {
    return NextResponse.json(
      { error: "Match must be activated before submitting results" },
      { status: 400 }
    );
  }

  // Validate the result
  const validationError = validateMatchResult(
    match.best_of,
    games,
    match.player1_id,
    match.player2_id
  );

  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const gamesNeeded = match.games_needed_to_win;
  const winnerId = determineMatchWinner(
    games,
    gamesNeeded,
    match.player1_id,
    match.player2_id
  );

  const player1GamesWon = games.filter(
    (g) => g.winner_id === match.player1_id
  ).length;
  const player2GamesWon = games.filter(
    (g) => g.winner_id === match.player2_id
  ).length;

  // Build match_games records with dominance points
  const gameRecords = games.map((g) => ({
    match_id: matchId,
    game_number: g.game_number,
    winner_id: g.winner_id,
    loser_id: g.loser_id,
    win_type: g.win_type,
    loser_balls_left: g.loser_balls_left,
    dominance_points: calculateGameDominance(g.win_type, g.loser_balls_left),
  }));

  // Update match
  const { error: matchUpdateError } = await supabase
    .from("matches")
    .update({
      status: "completed",
      winner_id: winnerId,
      player1_games_won: player1GamesWon,
      player2_games_won: player2GamesWon,
      completed_at: new Date().toISOString(),
    })
    .eq("id", matchId);

  if (matchUpdateError) {
    return NextResponse.json({ error: matchUpdateError.message }, { status: 500 });
  }

  // Insert game records
  const { error: gamesError } = await supabase
    .from("match_games")
    .insert(gameRecords);

  if (gamesError) {
    return NextResponse.json({ error: gamesError.message }, { status: 500 });
  }

  // Check if league phase is complete and trigger knockout generation
  await checkAndGenerateKnockout(supabase, match.tournament_id);

  // Update ELO ratings for both players
  await applyEloUpdate(supabase, winnerId, winnerId === match.player1_id ? match.player2_id : match.player1_id);

  // Recompute badges for all players in the tournament
  await recomputeBadges(supabase, match.tournament_id);

  return NextResponse.json({ success: true, winner_id: winnerId });
}

async function checkAndGenerateKnockout(
  supabase: ReturnType<typeof createAdminClient>,
  tournamentId: string
) {
  // Count all league matches and completed ones
  const { data: allLeague } = await supabase
    .from("matches")
    .select("id, status")
    .eq("tournament_id", tournamentId)
    .eq("phase", "league");

  if (!allLeague) return;

  const allCompleted = allLeague.every((m) => m.status === "completed");
  if (!allCompleted) return;

  // Check if knockout matches already exist
  const { data: existingKnockout } = await supabase
    .from("matches")
    .select("id")
    .eq("tournament_id", tournamentId)
    .in("phase", ["semi", "final"]);

  if (existingKnockout && existingKnockout.length > 0) return;

  // Get standings from view
  const { data: standings } = await supabase
    .from("standings_view")
    .select("*")
    .eq("tournament_id", tournamentId)
    .order("current_rank", { ascending: true })
    .limit(4);

  if (!standings || standings.length < 4) return;

  // Create semi-finals: 1 vs 4, 2 vs 3
  const semiFinals = [
    {
      tournament_id: tournamentId,
      phase: "semi" as const,
      round_no: 1,
      player1_id: standings[0].player_id, // 1st seed
      player2_id: standings[3].player_id, // 4th seed
      status: "pending" as const,
    },
    {
      tournament_id: tournamentId,
      phase: "semi" as const,
      round_no: 2,
      player1_id: standings[1].player_id, // 2nd seed
      player2_id: standings[2].player_id, // 3rd seed
      status: "pending" as const,
    },
  ];

  await supabase.from("matches").insert(semiFinals);

  // Update tournament status
  await supabase
    .from("tournaments")
    .update({ status: "knockout_active" })
    .eq("id", tournamentId);
}

async function recomputeBadges(
  supabase: ReturnType<typeof createAdminClient>,
  tournamentId: string
) {
  // Fetch all completed matches in the tournament
  const { data: matches } = await supabase
    .from("matches")
    .select(
      "id, player1_id, player2_id, winner_id, best_of, player1_games_won, player2_games_won, completed_at, phase"
    )
    .eq("tournament_id", tournamentId)
    .eq("status", "completed");

  if (!matches || matches.length === 0) return;

  const matchIds = matches.map((m) => m.id);

  // Fetch all games for those matches
  const { data: games } = await supabase
    .from("match_games")
    .select("match_id, game_number, winner_id, loser_id, win_type, dominance_points")
    .in("match_id", matchIds);

  // Fetch tournament status to know if it's completed
  const { data: tournament } = await supabase
    .from("tournaments")
    .select("status")
    .eq("id", tournamentId)
    .single();

  const tournamentCompleted = tournament?.status === "completed";

  // Collect all player IDs in the tournament
  const playerIds = new Set<string>();
  for (const m of matches) {
    playerIds.add(m.player1_id);
    playerIds.add(m.player2_id);
  }

  const badgeMap = computeAllBadges(
    matches,
    games ?? [],
    [...playerIds],
    tournamentCompleted
  );

  // Delete all existing badges for this tournament then reinsert
  await supabase
    .from("player_badges")
    .delete()
    .eq("tournament_id", tournamentId);

  const rows: { player_id: string; tournament_id: string; badge_key: string }[] = [];
  for (const [playerId, keys] of badgeMap.entries()) {
    for (const badge_key of keys) {
      rows.push({ player_id: playerId, tournament_id: tournamentId, badge_key });
    }
  }

  if (rows.length > 0) {
    await supabase.from("player_badges").insert(rows);
  }
}

async function applyEloUpdate(
  supabase: ReturnType<typeof createAdminClient>,
  winnerId: string,
  loserId: string
) {
  const { data: players } = await supabase
    .from("players")
    .select("id, rating")
    .in("id", [winnerId, loserId]);

  if (!players || players.length !== 2) return;

  const winner = players.find((p) => p.id === winnerId)!;
  const loser = players.find((p) => p.id === loserId)!;

  const { winnerNew, loserNew } = calculateElo(winner.rating, loser.rating);

  await Promise.all([
    supabase.from("players").update({ rating: winnerNew }).eq("id", winnerId),
    supabase.from("players").update({ rating: loserNew }).eq("id", loserId),
  ]);
}