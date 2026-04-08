// app/api/matches/[id]/final/route.ts
// Called after both semi-finals are completed to create the final
import { createAdminClient } from "@/lib/supabase/admin";
import { NextRequest, NextResponse } from "next/server";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: tournamentId } = await params;
  const supabase = createAdminClient();

  // Get both semi-finals
  const { data: semis } = await supabase
    .from("matches")
    .select("*")
    .eq("tournament_id", tournamentId)
    .eq("phase", "semi")
    .order("round_no");

  if (!semis || semis.length !== 2) {
    return NextResponse.json({ error: "Semi-finals not found" }, { status: 400 });
  }

  if (semis.some((s) => s.status !== "completed")) {
    return NextResponse.json(
      { error: "Both semi-finals must be completed first" },
      { status: 400 }
    );
  }

  // Check if final already exists
  const { data: existingFinal } = await supabase
    .from("matches")
    .select("id")
    .eq("tournament_id", tournamentId)
    .eq("phase", "final")
    .single();

  if (existingFinal) {
    return NextResponse.json({ error: "Final already created" }, { status: 400 });
  }

  const final = {
    tournament_id: tournamentId,
    phase: "final" as const,
    round_no: 1,
    player1_id: semis[0].winner_id,
    player2_id: semis[1].winner_id,
    status: "pending" as const,
  };

  const { data, error } = await supabase
    .from("matches")
    .insert(final)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}