// lib/algorithms/dominance.ts

import type { MatchGameInput } from "@/types/app";
import type { WinType } from "@/types/database";

const BASE_POINTS: Record<WinType, number> = {
  clean_8ball: 5.0,
  opponent_black_foul: 3.0,
};

const BONUS_PER_BALL = 0.5;

/**
 * Calculates dominance points for a single game.
 *
 * Formula:
 * - Base points based on win type
 * - +0.5 bonus per opponent ball remaining on table
 */
export function calculateGameDominance(
  winType: WinType,
  loserBallsLeft: number
): number {
  const base = BASE_POINTS[winType];
  const bonus = loserBallsLeft * BONUS_PER_BALL;
  return Number((base + bonus).toFixed(2));
}

/**
 * Validates a game input before storing.
 */
export function validateGameInput(game: MatchGameInput): string | null {
  if (game.winner_id === game.loser_id) {
    return "Winner and loser cannot be the same player";
  }
  if (!["clean_8ball", "opponent_black_foul"].includes(game.win_type)) {
    return "Invalid win type";
  }
  if (game.loser_balls_left < 0 || game.loser_balls_left > 7) {
    return "Loser balls left must be between 0 and 7";
  }
  return null;
}

/**
 * Validates a complete match result before storing.
 *
 * Rules:
 * - best_of must be odd
 * - winner must have exactly games_needed_to_win wins
 * - loser must have fewer wins
 * - total games must equal winner_games + loser_games
 */
export function validateMatchResult(
  bestOf: number,
  games: MatchGameInput[],
  player1Id: string,
  player2Id: string
): string | null {
  if (bestOf % 2 === 0 || bestOf < 1) {
    return "best_of must be a positive odd number";
  }

  const gamesNeeded = Math.ceil(bestOf / 2);

  let player1Wins = 0;
  let player2Wins = 0;

  for (const game of games) {
    const gameError = validateGameInput(game);
    if (gameError) return gameError;

    if (game.winner_id !== player1Id && game.winner_id !== player2Id) {
      return "Game winner must be one of the match players";
    }

    if (game.winner_id === player1Id) player1Wins++;
    else player2Wins++;

    // Validate game numbers are sequential
  }

  const winnerId =
    player1Wins === gamesNeeded
      ? player1Id
      : player2Wins === gamesNeeded
        ? player2Id
        : null;

  if (!winnerId) {
    return `Match winner must have exactly ${gamesNeeded} game wins`;
  }

  const loserWins = Math.min(player1Wins, player2Wins);
  const totalGames = player1Wins + player2Wins;
  const expectedMin = gamesNeeded;
  const expectedMax = bestOf;

  if (totalGames < expectedMin || totalGames > expectedMax) {
    return `Total games must be between ${expectedMin} and ${expectedMax}`;
  }

  // Validate game numbers are 1..totalGames with no duplicates
  const gameNumbers = games.map((g) => g.game_number).sort((a, b) => a - b);
  for (let i = 0; i < gameNumbers.length; i++) {
    if (gameNumbers[i] !== i + 1) {
      return "Game numbers must be sequential starting from 1";
    }
  }

  return null;
}

/**
 * Determines match winner from a list of validated games.
 */
export function determineMatchWinner(
  games: MatchGameInput[],
  gamesNeeded: number,
  player1Id: string,
  player2Id: string
): string {
  const p1Wins = games.filter((g) => g.winner_id === player1Id).length;
  const p2Wins = games.filter((g) => g.winner_id === player2Id).length;

  if (p1Wins === gamesNeeded) return player1Id;
  if (p2Wins === gamesNeeded) return player2Id;
  throw new Error("Cannot determine winner - result may be invalid");
}