// app/api/tournaments/[id]/players/route.ts
import { createAdminClient } from "@/lib/supabase/admin";
import { NextRequest, NextResponse } from "next/server";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: tournamentId } = await params;
  const body = await request.json();
  const { player_ids } = body;

  if (!Array.isArray(player_ids) || player_ids.length < 2) {
    return NextResponse.json(
      { error: "At least 2 player IDs are required" },
      { status: 400 }
    );
  }

  const supabase = createAdminClient();

  // Verify tournament exists and is in draft status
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
      { error: "Can only add players to a draft tournament" },
      { status: 400 }
    );
  }

  // Get player ratings for starting_rating snapshot
  const { data: players, error: pError } = await supabase
    .from("players")
    .select("id, rating")
    .in("id", player_ids);

  if (pError || !players) {
    return NextResponse.json({ error: "Error fetching players" }, { status: 500 });
  }

  const records = players.map((p) => ({
    tournament_id: tournamentId,
    player_id: p.id,
    starting_rating: p.rating,
  }));

  const { data, error } = await supabase
    .from("tournament_players")
    .upsert(records, { onConflict: "tournament_id,player_id" })
    .select();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}