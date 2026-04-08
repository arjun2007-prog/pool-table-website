// app/api/tournaments/[id]/generate/route.ts
import {
  generateRoundRobinPairings,
  shuffleArray,
  validatePairingCount,
} from "@/lib/algorithms/round-robin";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextRequest, NextResponse } from "next/server";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: tournamentId } = await params;
  const supabase = createAdminClient();

  // Get tournament
  const { data: tournament, error: tError } = await supabase
    .from("tournaments")
    .select("id, status")
    .eq("id", tournamentId)
    .single();

  if (tError || !tournament) {
    return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
  }

  if (tournament.status !== "draft") {
    return NextResponse.json(
      { error: "Schedule already generated or tournament is not in draft" },
      { status: 400 }
    );
  }

  // Get registered players
  const { data: tp, error: tpError } = await supabase
    .from("tournament_players")
    .select("player_id")
    .eq("tournament_id", tournamentId);

  if (tpError || !tp || tp.length < 2) {
    return NextResponse.json(
      { error: "At least 2 players required to generate schedule" },
      { status: 400 }
    );
  }

  const playerIds = shuffleArray(tp.map((r) => r.player_id));
  const pairings = generateRoundRobinPairings(playerIds);

  if (!validatePairingCount(playerIds.length, pairings.length)) {
    return NextResponse.json(
      { error: "Pairing generation failed - unexpected count" },
      { status: 500 }
    );
  }

  // Insert all matches
  const matchRecords = pairings.map((p) => ({
    tournament_id: tournamentId,
    phase: "league" as const,
    round_no: p.round_no,
    player1_id: p.player1_id,
    player2_id: p.player2_id,
    status: "pending" as const,
  }));

  const { data: matches, error: mError } = await supabase
    .from("matches")
    .insert(matchRecords)
    .select();

  if (mError) {
    return NextResponse.json({ error: mError.message }, { status: 500 });
  }

  // Activate tournament
  await supabase
    .from("tournaments")
    .update({ status: "active" })
    .eq("id", tournamentId);

  return NextResponse.json(
    {
      message: `Generated ${matches.length} matches for ${playerIds.length} players`,
      matches_count: matches.length,
    },
    { status: 201 }
  );
}