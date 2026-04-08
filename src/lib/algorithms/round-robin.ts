// lib/algorithms/round-robin.ts

import type { RoundRobinPairing } from "@/types/app";

/**
 * Generates all unique pairings using the circle/polygon method.
 * This guarantees every player meets every other exactly once
 * and groups them into rounds where no player appears twice.
 */
export function generateRoundRobinPairings(
  playerIds: string[]
): RoundRobinPairing[] {
  const players = [...playerIds];

  // With odd number of players, add a BYE slot
  // Matches against BYE are skipped
  if (players.length % 2 !== 0) {
    players.push("BYE");
  }

  const n = players.length;
  const rounds = n - 1;
  const halfN = n / 2;
  const pairings: RoundRobinPairing[] = [];

  // Circle method: fix the last player, rotate everyone else
  for (let round = 0; round < rounds; round++) {
    for (let i = 0; i < halfN; i++) {
      const player1 = players[i];
      const player2 = players[n - 1 - i];

      // Skip BYE matches
      if (player1 !== "BYE" && player2 !== "BYE") {
        pairings.push({
          player1_id: player1,
          player2_id: player2,
          round_no: round + 1,
        });
      }
    }

    // Rotate: keep last player fixed, rotate all others
    const fixed = players[n - 1];
    const rotating = players.slice(0, n - 1);
    rotating.unshift(rotating.pop()!);
    players.splice(0, n - 1, ...rotating);
    players[n - 1] = fixed;
  }

  return pairings;
}

/**
 * Shuffles an array using Fisher-Yates algorithm.
 * Used to randomize player seeding order before generating pairings.
 */
export function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Validates that the expected number of pairings were generated.
 * For N players: N * (N-1) / 2
 */
export function validatePairingCount(
  playerCount: number,
  pairingCount: number
): boolean {
  const expected = (playerCount * (playerCount - 1)) / 2;
  return pairingCount === expected;
}