// app/api/standings/[tournamentId]/route.ts
import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ tournamentId: string }> }
) {
  const { tournamentId } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("standings_view")
    .select("*")
    .eq("tournament_id", tournamentId)
    .order("current_rank", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}