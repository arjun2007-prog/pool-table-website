// app/(dashboard)/bracket/page.tsx
import { KnockoutBracket } from "@/components/bracket/KnockoutBracket";
import { createClient } from "@/lib/supabase/server";

async function getKnockoutData() {
  const supabase = await createClient();

  const { data: tournament } = await supabase
    .from("tournaments")
    .select("id, name, status")
    .in("status", ["knockout_active", "completed"])
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  if (!tournament) return { tournament: null, semiFinal1: null, semiFinal2: null, final: null };

  const { data: knockoutMatches } = await supabase
    .from("matches")
    .select(
      `*,
       player1:player1_id(id, name, rating),
       player2:player2_id(id, name, rating),
       winner:winner_id(id, name, rating)`
    )
    .eq("tournament_id", tournament.id)
    .in("phase", ["semi", "final"])
    .order("round_no");

  const semiFinals = knockoutMatches?.filter((m) => m.phase === "semi") ?? [];
  const finalMatch = knockoutMatches?.find((m) => m.phase === "final") ?? null;

  return {
    tournament,
    semiFinal1: semiFinals[0] ?? null,
    semiFinal2: semiFinals[1] ?? null,
    final: finalMatch,
  };
}

export default async function BracketPage() {
  const { tournament, semiFinal1, semiFinal2, final } = await getKnockoutData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-50 tracking-tight">Knockout Bracket</h1>
        {tournament && (
          <p className="text-zinc-500 text-sm mt-0.5">{tournament.name}</p>
        )}
      </div>

      {!tournament ? (
        <div className="text-center py-16 text-zinc-600 text-sm">
          Knockout stage has not started yet — top 4 will be determined after
          all league matches complete
        </div>
      ) : (
        <KnockoutBracket
          semiFinal1={semiFinal1}
          semiFinal2={semiFinal2}
          final={final}
        />
      )}
    </div>
  );
}
