// types/app.ts

import type {
  MatchGameRow,
  MatchRow,
  PlayerRow,
  StandingsRow,
  TournamentRow,
  WinType,
} from "./database";

export type MatchWithPlayers = MatchRow & {
  player1: PlayerRow;
  player2: PlayerRow;
  winner?: PlayerRow | null;
};

export type MatchGameInput = {
  game_number: number;
  winner_id: string;
  loser_id: string;
  win_type: WinType;
  loser_balls_left: number;
};

export type SubmitResultPayload = {
  match_id: string;
  games: MatchGameInput[];
};

export type RoundRobinPairing = {
  player1_id: string;
  player2_id: string;
  round_no: number;
};

export type TournamentWithPlayers = TournamentRow & {
  tournament_players: Array<{
    player: PlayerRow;
    starting_rating: number | null;
    final_rank: number | null;
  }>;
};

export type BracketMatch = MatchRow & {
  player1: PlayerRow | null;
  player2: PlayerRow | null;
  winner: PlayerRow | null;
};

export type KnockoutBracket = {
  semiFinal1: BracketMatch | null;
  semiFinal2: BracketMatch | null;
  final: BracketMatch | null;
  champion: PlayerRow | null;
};