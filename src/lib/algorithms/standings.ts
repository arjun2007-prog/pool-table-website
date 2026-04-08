// lib/algorithms/standings.ts

import type { StandingsRow } from "@/types/database";

/**
 * Compares two players for standings ordering.
 * Returns negative if a should rank higher, positive if b should rank higher.
 *
 * Ranking order:
 * 1. Match wins (desc)
 * 2. Head-to-head (handled separately - passed in as h2h map)
 * 3. Dominance score (desc)
 * 4. Game differential (desc)
 * 5. Total games won (desc)
 * 6. Rating (desc)
 */
export function compareStandings(a: StandingsRow, b: StandingsRow): number {
  // 1. Match wins
  if (b.match_wins !== a.match_wins) {
    return b.match_wins - a.match_wins;
  }

  // 2. Dominance score
  if (b.total_dominance_score !== a.total_dominance_score) {
    return b.total_dominance_score - a.total_dominance_score;
  }

  // 3. Game differential
  if (b.game_differential !== a.game_differential) {
    return b.game_differential - a.game_differential;
  }

  // 4. Total games won
  if (b.games_won !== a.games_won) {
    return b.games_won - a.games_won;
  }

  // Tied — ELO rating is intentionally excluded (it's a cross-tournament stat)
  return 0;
}

/**
 * Sorts standings array and assigns rank numbers.
 * Handles ties by using the same rank for tied players.
 */
export function rankStandings(standings: StandingsRow[]): StandingsRow[] {
  const sorted = [...standings].sort(compareStandings);

  let rank = 1;
  return sorted.map((row, index) => {
    if (index > 0 && compareStandings(sorted[index - 1], row) !== 0) {
      rank = index + 1;
    }
    return { ...row, current_rank: rank };
  });
}

/**
 * Gets top N players from sorted standings.
 * Used to determine knockout stage qualifiers.
 */
export function getTopQualifiers(
  standings: StandingsRow[],
  count: number
): StandingsRow[] {
  return rankStandings(standings).filter((s) => s.current_rank <= count);
}