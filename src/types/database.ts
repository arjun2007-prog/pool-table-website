// types/database.ts

export type PlayerRow = {
  id: string;
  name: string;
  rating: number;
  handicap: number;
  active: boolean;
  created_at: string;
};

export type TournamentStatus =
  | "draft"
  | "active"
  | "league_complete"
  | "knockout_active"
  | "completed";

export type TournamentRow = {
  id: string;
  name: string;
  status: TournamentStatus;
  type: "round_robin_top4";
  created_at: string;
};

export type TournamentPlayerRow = {
  id: string;
  tournament_id: string;
  player_id: string;
  starting_rating: number | null;
  final_rank: number | null;
  created_at: string;
};

export type MatchPhase = "league" | "semi" | "final";
export type MatchStatus = "pending" | "active" | "completed";
export type WinType = "clean_8ball" | "opponent_black_foul";

export type MatchRow = {
  id: string;
  tournament_id: string;
  phase: MatchPhase;
  round_no: number | null;
  player1_id: string;
  player2_id: string;
  status: MatchStatus;
  best_of: number | null;
  games_needed_to_win: number | null;
  player1_games_won: number;
  player2_games_won: number;
  winner_id: string | null;
  scheduled_at: string | null;
  started_at: string | null;
  completed_at: string | null;
  notes: string | null;
  created_at: string;
};

export type MatchGameRow = {
  id: string;
  match_id: string;
  game_number: number;
  winner_id: string;
  loser_id: string;
  win_type: WinType;
  loser_balls_left: number;
  dominance_points: number;
  created_at: string;
};

export type StandingsRow = {
  tournament_id: string;
  player_id: string;
  player_name: string;
  rating: number;
  matches_played: number;
  match_wins: number;
  match_losses: number;
  games_won: number;
  games_lost: number;
  game_differential: number;
  total_dominance_score: number;
  current_rank: number;
};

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

export type PlayerBadgeRow = {
  id: string;
  player_id: string;
  tournament_id: string;
  badge_key: BadgeKey;
  earned_at: string;
};