# Pool Tournament Website Plan

## Goal

Build a website for a pool group where:

- all registered players are listed
- a tournament can be created with a fixed player pool
- every player plays against every other player exactly once in the league stage
- the admin can choose the match format per match (`best of 1`, `best of 3`, `best of 5`, or any odd custom format)
- players or admin can submit results
- results are stored in the database
- standings are calculated automatically
- the top 4 players advance to semi-finals and then a final
- a separate dominance/performance score is tracked in addition to match wins

## Tournament Format

### Phase 1: League Stage

- Use a full round-robin system
- Every player faces every other player exactly once
- Number of league matches for `N` players:

`N * (N - 1) / 2`

Example for 10 players:

- `10 * 9 / 2 = 45` matches
- each player plays `9` league matches

### Phase 2: Knockout Stage

After all league matches are completed:

- rank players by standings
- top 4 qualify
- semi-final 1: `1st vs 4th`
- semi-final 2: `2nd vs 3rd`
- final: winners of the semi-finals

The admin can also set knockout matches as `best of 3`, `best of 5`, or another odd-number format.

## Match System

Each scheduled league pairing exists in the system from the start, but the match format is decided when the match is about to begin.

### Match Lifecycle

1. Tournament is created
2. System auto-generates all unique pairings
3. Each pairing is saved as a pending match
4. Before play starts, admin sets:
   - `best_of`
   - optional schedule/time
   - optional table/notes
5. Match becomes active
6. Admin or player submits result after completion
7. Standings update automatically

### Match Format Rules

- `best_of` must be an odd number
- required wins for a match = `(best_of + 1) / 2`

Examples:

- best of 1 -> first to 1
- best of 3 -> first to 2
- best of 5 -> first to 3

## Main Standings Logic

The main table should be based on match results, not on match length.

### Recommended Ranking Order

1. Match wins
2. Head-to-head
3. Dominance score
4. Game/frame differential
5. Total games won
6. Weightage/rating

### Why this works

- best-of-5 should not count more than best-of-1 as a league result
- the actual winner of the match matters most
- detailed performance still matters through tie-breakers

## Dominance Score System

This is a secondary score similar to goal difference in football. It does not replace match wins. It is meant to show how strong or clinical a win was.

### Base Dominance Points Per Game Won

- `+5.0` if the player wins by legally potting the 8-ball in the correct/called pocket
- `+3.0` if the player wins because the opponent illegally pots or fouls the black ball

### Extra Dominance Bonus

- add `+0.5` for each extra opponent ball still left on the table at the end of the game

Example:

- clean 8-ball finish, opponent has 4 balls left
- dominance points = `5 + (4 * 0.5) = 7.0`

Another example:

- opponent fouls black, opponent has 2 balls left
- dominance points = `3 + (2 * 0.5) = 4.0`

### Dominance Rules

- calculate dominance per game, not only per match
- add all game dominance values together for a player's tournament total
- use this as:
  - a visible leaderboard column
  - a tie-breaker metric
  - a player performance stat

## Weightage System

Weightage should be treated as a player skill rating or handicap system, not as extra league points.

### Recommended Use of Weightage

- store a player rating or handicap value
- use it for seeding, balancing, or future handicap logic
- use it only as a late tie-breaker if needed

### Avoid

- directly adding weightage into main standings points
- changing league points based on player strength

This keeps the table fair and easy to understand.

## Data Model

### players

- `id`
- `name`
- `rating`
- `handicap`
- `active`
- `created_at`

### tournaments

- `id`
- `name`
- `status` (`draft`, `active`, `league_complete`, `knockout_active`, `completed`)
- `type` (`round_robin_top4`)
- `created_at`

### tournament_players

- `id`
- `tournament_id`
- `player_id`
- `starting_rating`
- `final_rank`

### matches

- `id`
- `tournament_id`
- `phase` (`league`, `semi`, `final`)
- `round_no` or `display_round`
- `player1_id`
- `player2_id`
- `status` (`pending`, `active`, `completed`)
- `best_of`
- `games_needed_to_win`
- `player1_games_won`
- `player2_games_won`
- `winner_id`
- `scheduled_at`
- `started_at`
- `completed_at`
- `notes`

### match_games

Store each individual game inside a match.

- `id`
- `match_id`
- `game_number`
- `winner_id`
- `loser_id`
- `win_type` (`clean_8ball`, `opponent_black_foul`)
- `loser_balls_left`
- `dominance_points`
- `created_at`

### standings_view or computed standings service

Standings can be computed dynamically instead of permanently stored.

Calculated values per player:

- matches_played
- match_wins
- match_losses
- games_won
- games_lost
- game_differential
- total_dominance_score
- head_to_head markers
- current_rank

## Core Algorithms

### 1. Round-Robin Pairing Generator

Use the circle method:

- shuffle the player order once when tournament is created
- generate all unique pairings
- if there is an odd number of players, include a bye slot

This guarantees:

- every player meets every other player exactly once
- no duplicate pairings
- easy round grouping if needed

### 2. Match Result Processing

When a result is submitted:

- validate that the score fits the `best_of` format
- store each game result
- calculate total games won per player
- determine match winner
- calculate dominance points from each game
- update standings projection
- if all league matches are completed, generate top-4 knockout matches

### 3. Top-4 Qualification

When league phase is complete:

- compute final standings
- select top 4
- create semi-final matches:
  - seed 1 vs seed 4
  - seed 2 vs seed 3
- after semis complete, create final automatically

## Product Features

### Admin Features

- create players
- edit/deactivate players
- create tournament
- add players to tournament
- auto-generate round-robin schedule
- set `best_of` when a match begins
- enter or confirm results
- view standings and bracket

### Player/User Features

- view all players
- view active tournament
- view pending and completed matches
- submit results (optional admin confirmation flow)
- view standings
- view dominance leaderboard
- view semi-final/final bracket

## Suggested Pages

### 1. Players Page

- list all players
- show rating/weightage
- allow admin management

### 2. Tournament Dashboard

- tournament status
- league progress
- upcoming matches
- quick standings snapshot

### 3. Matches / Fixtures Page

- pending matches
- active matches
- completed matches
- admin action to set match format

### 4. Result Submission Page

- choose winner
- enter match score
- enter game-by-game win details
- choose win type per game
- enter loser balls left per game

### 5. Standings Page

Columns:

- player
- played
- wins
- losses
- games won
- games lost
- game diff
- dominance score
- rating/weightage
- rank

### 6. Knockout Bracket Page

- semi-final fixtures
- finalists
- champion

## Validation Rules

- `best_of` must be odd and greater than 0
- total games won must not exceed `games_needed_to_win`
- winner must have exactly the needed number of game wins
- `loser_balls_left` cannot be negative
- `win_type` must be valid
- completed league standings cannot generate knockout stage more than once
- duplicate result submissions should be prevented or versioned

## Recommended Tech Build

Since the project is starting from scratch, a practical stack would be:

- frontend: Next.js
- backend: Next.js API routes or a separate Node/Express service
- database: PostgreSQL
- ORM: Prisma
- auth: simple admin login first, player auth later if needed

This would make it easy to build a full web app with UI, API, and database in one codebase.

## Build Phases

### Phase 1: Foundation

- initialize app
- set up database
- create player and tournament models
- create admin access

### Phase 2: League Engine

- round-robin schedule generation
- match creation
- per-match format setting
- result recording
- standings calculation

### Phase 3: Performance Metrics

- per-game dominance tracking
- leaderboard integration
- tie-break integration

### Phase 4: Knockouts

- top-4 qualification
- semi-final creation
- final creation
- champion display

### Phase 5: UX Improvements

- mobile-friendly views
- filters and search
- player profile stats
- session history

## Final Rules Summary

- every player plays every other player once
- admin chooses match format when the match starts
- standings are based mainly on match wins
- dominance score is a secondary stat like goal difference
- dominance score rewards:
  - clean legal black-ball finish
  - winning because opponent fouled the black
  - extra opponent balls left on table
- top 4 move to semi-finals and final
- weightage is stored as rating/handicap, not main points

## Recommended Next Step

Start by building the database schema and the round-robin scheduling logic first. Once that is stable, build the match result flow and standings engine around it.
