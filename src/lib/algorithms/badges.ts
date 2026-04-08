// lib/algorithms/badges.ts

export type BadgeKey =
  | "on_fire"
  | "unstoppable"
  | "ice_cold"
  | "clean_assassin"
  | "peak_form"
  | "untouchable"
  | "clutch_player"
  | "champion_run"
  | "champion"
  | "final_boss"
  | "top_contender";

export const BADGE_META: Record<
  BadgeKey,
  { emoji: string; label: string; description: string }
> = {
  on_fire: {
    emoji: "🔥",
    label: "On Fire",
    description: "Win 3 matches in a row",
  },
  unstoppable: {
    emoji: "🚀",
    label: "Unstoppable",
    description: "Win 5 matches in a row",
  },
  ice_cold: {
    emoji: "🎯",
    label: "Ice Cold",
    description: "Win 3 matches in a row without losing a single game",
  },
  clean_assassin: {
    emoji: "💀",
    label: "Clean Assassin",
    description: "Win 5 games with clean 8-ball finishes in a row",
  },
  peak_form: {
    emoji: "⚡",
    label: "Peak Form",
    description: "Score ≥7 dominance in 3 different games",
  },
  untouchable: {
    emoji: "🧱",
    label: "Untouchable",
    description: "Win a match without losing a game and with high dominance",
  },
  clutch_player: {
    emoji: "🧠",
    label: "Clutch Player",
    description: "Win 3 matches in the deciding game",
  },
  champion_run: {
    emoji: "👑",
    label: "Champion Run",
    description: "Win the tournament without losing a match",
  },
  champion: {
    emoji: "🏆",
    label: "Champion",
    description: "Finish 1st place in a tournament",
  },
  final_boss: {
    emoji: "🥈",
    label: "Final Boss",
    description: "Finish 2nd place in a tournament",
  },
  top_contender: {
    emoji: "🥉",
    label: "Top Contender",
    description: "Finish 3rd place in a tournament",
  },
};

// --- Types for badge computation ---

export type MatchRecord = {
  id: string;
  player1_id: string;
  player2_id: string;
  winner_id: string | null;
  best_of: number | null;
  player1_games_won: number;
  player2_games_won: number;
  completed_at: string | null;
  phase: string;
};

export type GameRecord = {
  match_id: string;
  game_number: number;
  winner_id: string;
  loser_id: string;
  win_type: string;
  dominance_points: number;
};

// --- Helpers ---

/**
 * Returns the current consecutive win streak (from most recent match backwards).
 */
function currentWinStreak(
  sortedMatches: MatchRecord[],
  playerId: string
): number {
  let streak = 0;
  for (let i = sortedMatches.length - 1; i >= 0; i--) {
    if (sortedMatches[i].winner_id === playerId) streak++;
    else break;
  }
  return streak;
}

/**
 * Returns true if the player has had `count` consecutive match wins at any
 * point, in each of which they lost zero games.
 */
function hasCleanMatchStreak(
  sortedMatches: MatchRecord[],
  gamesByMatch: Map<string, GameRecord[]>,
  playerId: string,
  count: number
): boolean {
  // Build a boolean array: for each match, did player win AND lose 0 games?
  const cleanWins = sortedMatches.map((m) => {
    if (m.winner_id !== playerId) return false;
    const games = gamesByMatch.get(m.id) ?? [];
    return games.every((g) => g.loser_id !== playerId);
  });

  let streak = 0;
  for (const isCleanWin of cleanWins) {
    if (isCleanWin) {
      streak++;
      if (streak >= count) return true;
    } else {
      streak = 0;
    }
  }
  return false;
}

/**
 * Returns all games the player won, ordered chronologically
 * (by match completed_at, then game_number within match).
 */
function getAllPlayerWonGamesSorted(
  playerId: string,
  sortedMatches: MatchRecord[],
  gamesByMatch: Map<string, GameRecord[]>
): GameRecord[] {
  const result: GameRecord[] = [];
  for (const match of sortedMatches) {
    const games = (gamesByMatch.get(match.id) ?? [])
      .filter((g) => g.winner_id === playerId)
      .sort((a, b) => a.game_number - b.game_number);
    result.push(...games);
  }
  return result;
}

/**
 * Returns true if there are `count` consecutive clean_8ball wins in the list.
 */
function hasConsecutiveCleanGames(
  wonGames: GameRecord[],
  count: number
): boolean {
  let streak = 0;
  for (const g of wonGames) {
    if (g.win_type === "clean_8ball") {
      streak++;
      if (streak >= count) return true;
    } else {
      streak = 0;
    }
  }
  return false;
}

// --- Main badge computation ---

/**
 * Computes all badges earned by a player within a tournament.
 *
 * @param playerId       The player to evaluate
 * @param allMatches     All completed matches in the tournament
 * @param allGames       All match_games rows for those matches
 * @param tournamentCompleted  Whether the tournament status is "completed"
 */
export function computePlayerBadges(
  playerId: string,
  allMatches: MatchRecord[],
  allGames: GameRecord[],
  tournamentCompleted: boolean
): BadgeKey[] {
  const badges: BadgeKey[] = [];

  // Player's matches sorted chronologically
  const playerMatches = allMatches
    .filter(
      (m) => m.player1_id === playerId || m.player2_id === playerId
    )
    .sort(
      (a, b) =>
        new Date(a.completed_at!).getTime() -
        new Date(b.completed_at!).getTime()
    );

  if (playerMatches.length === 0) return badges;

  // Index games by match_id for fast lookup
  const gamesByMatch = new Map<string, GameRecord[]>();
  for (const g of allGames) {
    if (!gamesByMatch.has(g.match_id)) gamesByMatch.set(g.match_id, []);
    gamesByMatch.get(g.match_id)!.push(g);
  }

  const wonMatch = (m: MatchRecord) => m.winner_id === playerId;

  // --- On Fire: current win streak ≥ 3 ---
  const streak = currentWinStreak(playerMatches, playerId);
  if (streak >= 3) badges.push("on_fire");

  // --- Unstoppable: current win streak ≥ 5 ---
  if (streak >= 5) badges.push("unstoppable");

  // --- Ice Cold: 3 consecutive match wins with 0 games lost in any of them ---
  if (hasCleanMatchStreak(playerMatches, gamesByMatch, playerId, 3)) {
    badges.push("ice_cold");
  }

  // --- Clean Assassin: 5 consecutive clean_8ball game wins in a row ---
  const wonGamesSorted = getAllPlayerWonGamesSorted(
    playerId,
    playerMatches,
    gamesByMatch
  );
  if (hasConsecutiveCleanGames(wonGamesSorted, 5)) {
    badges.push("clean_assassin");
  }

  // --- Peak Form: ≥3 games where player's dominance_points ≥ 7 ---
  const highDomGames = wonGamesSorted.filter(
    (g) => g.dominance_points >= 7
  );
  if (highDomGames.length >= 3) badges.push("peak_form");

  // --- Untouchable: any match won with 0 games lost AND total dom ≥ 7 ---
  for (const match of playerMatches) {
    if (!wonMatch(match)) continue;
    const games = gamesByMatch.get(match.id) ?? [];
    const lostAGame = games.some((g) => g.loser_id === playerId);
    if (lostAGame) continue;
    const totalDom = games
      .filter((g) => g.winner_id === playerId)
      .reduce((s, g) => s + g.dominance_points, 0);
    if (totalDom >= 7) {
      badges.push("untouchable");
      break;
    }
  }

  // --- Clutch Player: won ≥3 matches where match went to max games and player won last ---
  let clutchCount = 0;
  for (const match of playerMatches) {
    if (!wonMatch(match) || !match.best_of) continue;
    const totalGames = match.player1_games_won + match.player2_games_won;
    if (totalGames !== match.best_of) continue; // didn't go to the wire
    const games = (gamesByMatch.get(match.id) ?? []).sort(
      (a, b) => b.game_number - a.game_number
    );
    if (games[0]?.winner_id === playerId) clutchCount++;
  }
  if (clutchCount >= 3) badges.push("clutch_player");

  // --- Champion Run: tournament over, player won every match including final ---
  if (tournamentCompleted) {
    const allWon =
      playerMatches.length > 0 && playerMatches.every(wonMatch);
    const wonFinal = playerMatches.some(
      (m) => m.phase === "final" && wonMatch(m)
    );
    if (allWon && wonFinal) badges.push("champion_run");
  }

  // --- Champion: won the final (1st place) ---
  if (tournamentCompleted) {
    if (playerMatches.some((m) => m.phase === "final" && wonMatch(m))) {
      badges.push("champion");
    }
  }

  // --- Final Boss: lost the final (2nd place) ---
  if (tournamentCompleted) {
    if (
      playerMatches.some(
        (m) => m.phase === "final" && !wonMatch(m) && m.winner_id !== null
      )
    ) {
      badges.push("final_boss");
    }
  }

  // --- Top Contender: lost a semi-final and never played the final (3rd place) ---
  if (tournamentCompleted) {
    const lostSemi = playerMatches.some(
      (m) => m.phase === "semi" && !wonMatch(m) && m.winner_id !== null
    );
    const reachedFinal = playerMatches.some((m) => m.phase === "final");
    if (lostSemi && !reachedFinal) badges.push("top_contender");
  }

  return badges;
}

/**
 * Computes badges for every player in the tournament and returns a map
 * of player_id → BadgeKey[].
 *
 * Intended to be called after each match result submission.
 */
export function computeAllBadges(
  allMatches: MatchRecord[],
  allGames: GameRecord[],
  playerIds: string[],
  tournamentCompleted: boolean
): Map<string, BadgeKey[]> {
  const result = new Map<string, BadgeKey[]>();
  for (const playerId of playerIds) {
    result.set(
      playerId,
      computePlayerBadges(playerId, allMatches, allGames, tournamentCompleted)
    );
  }
  return result;
}
