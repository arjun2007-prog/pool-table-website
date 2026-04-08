// app/api/matches/[id]/activate/route.ts
import { createAdminClient } from "@/lib/supabase/admin";
import { NextRequest, NextResponse } from "next/server";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: matchId } = await params;
  const body = await request.json();
  const { best_of, scheduled_at, notes } = body;

  // Validate best_of
  if (!best_of || typeof best_of !== "number" || best_of % 2 === 0 || best_of < 1) {
    return NextResponse.json(
      { error: "best_of must be a positive odd number" },
      { status: 400 }
    );
  }

  const gamesNeededToWin = Math.ceil(best_of / 2);
  const supabase = createAdminClient();

  const { data: match, error: fetchError } = await supabase
    .from("matches")
    .select("id, status")
    .eq("id", matchId)
    .single();

  if (fetchError || !match) {
    return NextResponse.json({ error: "Match not found" }, { status: 404 });
  }

  if (match.status !== "pending") {
    return NextResponse.json(
      { error: "Only pending matches can be activated" },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("matches")
    .update({
      status: "active",
      best_of,
      games_needed_to_win: gamesNeededToWin,
      started_at: new Date().toISOString(),
      scheduled_at: scheduled_at ?? null,
      notes: notes ?? null,
    })
    .eq("id", matchId)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}