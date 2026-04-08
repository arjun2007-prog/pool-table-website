// lib/algorithms/elo.ts

const K = 32;

/**
 * Probability that player A beats player B given their current ratings.
 */
export function expectedScore(ratingA: number, ratingB: number): number {
  return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
}

/**
 * Calculates new ratings for both players after a match.
 * Returns rounded integers.
 */
export function calculateElo(
  winnerRating: number,
  loserRating: number
): { winnerNew: number; loserNew: number } {
  const eWinner = expectedScore(winnerRating, loserRating);
  const eLoser = expectedScore(loserRating, winnerRating);

  const winnerNew = Math.round(winnerRating + K * (1 - eWinner));
  const loserNew = Math.round(loserRating + K * (0 - eLoser));

  return { winnerNew, loserNew };
}
