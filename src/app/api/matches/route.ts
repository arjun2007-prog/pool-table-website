// app/api/matches/route.ts
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET() {
  const supabase = await createClient();

  // Get active tournament
  const { data: tournament } = await supabase
    .from("tournaments")
    .select("id")
    .not("status", "eq", "completed")
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  if (!tournament) {
    return NextResponse.json([]);
  }

  const { data, error } = await supabase
    .from("matches")
    .select(
      `*,
       player1:player1_id(id, name, rating),
       player2:player2_id(id, name, rating),
       winner:winner_id(id, name, rating)`
    )
    .eq("tournament_id", tournament.id)
    .order("round_no", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}