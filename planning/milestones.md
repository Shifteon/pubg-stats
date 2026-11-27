```mermaid
erDiagram
    milestones {
        uuid id PK
        text title
        enum measure "kills, assists, damage, recalls, rescues, wins"
        int threshold
    }

    milestone_met {
        int milestone_id PK,FK
        text team_id PK,FK
        text player_id PK,FK
        text game_id PK,FK
        date met_at
    }

    games{}

    players{}

    teams{}

    milestones ||--|{ milestone_met : has
    games ||--|{ milestone_met : has 
    players ||--|{ milestone_met : has
    teams ||--|{ milestone_met : has
```

## Schema
I can't decide if I am happy with this schema or not. Something about milestones_met feels off to me. It feels a little bit like a joining table, but is it one? If it is a joining table, then we could probably think of it like a milestone can have many players and many teams and many games, and each of those can have many milestones. I think this does make sense, but the milestone_met table is also acting as tracking for when a milestone is met.

Ok, so the schema does make sense when I think of it as a couple many to many relationships with a joining table. The issue I am running into right now is that I want player id to be optional so that there can be team level milestones and player level milestones. Even player level milestones would be part of a team, so that why team id is not optional. Player id is difficult to make optional because I have it as part of the primary key. Maybe I need two tables? Or maybe I have a surrogate primary key. It would still be kinda like a joining table I think.

There are team level milestones and player level milestones. So maybe I need two tables.
```mermaid
erDiagram
    milestones {
        uuid id PK
        text title
        enum measure "kills, assists, damage, recalls, rescues, wins"
        int threshold
        boolean isPlayerLevel
        boolean isTeamLevel
    }

    team_milestone_met {
        uuid milestone_id PK,FK
        uuid team_id PK,FK
        uuid game_id
        date met_at
    }

    player_milestone_met {
        uuid milestone_id PK,FK
        uuid player_id PK,FK
        uuid team_id PK,FK
        uuid game_id
        date met_at
    }
```

The nice thing about this one is we have a nice separation between team milestones and player milestones. The tricky thing is that it locks me into only doing team level milestones and I couldn't really have player all time milestones, which I think I would want. What if I had a third table? Or is that getting crazy?
```mermaid
erDiagram
    player_milestone_met {
        uuid milestone_id PK,FK
        uuid player_id PK,FK
        uuid game_id FK
        date met_at
    }

    player_team_milestone_met {
        uuid milestone_id PK,FK
        uuid player_id PK,FK
        uuid team_id PK,FK
        uuid game_id FK
        date met_at
    }
```

Perhaps all I need to do is use a surrogate PK in the milestones met table and have a check constraint.
```mermaid
erDiagram
    milestones {
        uuid id PK
        text title
        enum measure "kills, assists, damage, recalls, rescues, wins"
        int threshold
        boolean isPlayerLevel
        boolean isTeamLevel
        boolean isTeamPlayerLevel
    }

    milestone_met {
        uuid id PK
        uuid milestone_id FK "NOT NULL"
        uuid team_id FK 
        uuid player_id FK
        uuid game_id FK
        date met_at
        constraint unique "UNIQUE NULLS NOT DISTINCT (milestone_id, team_id, player_id)"
        constraint check "CHECK (team_id IS NOT NULL or player_id IS NOT NULL)"
    }
```

## Milestone Met
Calculating when a milestone has been met is rather simple. All you have to do is take the measure and the threshold and then check the sum of that measure against what ever level the milestone is. So against all players, all teams, or all players in each team.

I want to check if a milestone has been met when a new milestone is created, and whenever a game is added. When a milestone is added I just have to check for that one milestone, but when a game is added I will have to loop through every milestone and run the check. I can be smart about that loop though. I only have to check for the team that the game was added to and the players on that team. I can also check if a milestone has already been met before checking if they have met it.

```sql
select p.id as playerId, sum(kills) >= threshold as milestoneMet
from game_player_stats gps inner join players p on gps.player_id = p.id
group by p.id
```

## Pivot
Huge pivot, I am no longer using tables, and I am just hard coding things and checking what milestones have been met on the fly lol.

### The checking logic
When checking if a milestone has been met, the first step is to calculate the sum of each stat for each game. This is a simple window function. So now we will have the running totals. Then we need something to compare with so that we can accurately see when we have met a milestone. This will utilize the lag function. Hmm... let's take a step back.

So the goal is basically to take a list of milestone thresholds and check if they have been met and track the date and the game at which they were met. Since the next milestone threshold is always bigger than the last, we could just get the SUM of that stat and compare it to the milestone thresholds. Any threshold it is greater than or equal to has been met and anything else is not yet met. This does not get us what game it was met at though. To get what game it was met at, we need to take a running sum and capture the exact game where that running sum met the threshold.

One option to capture this is to just run the running sum again but stop once that milestone is reached. I would have to run that for like every threshold though so not very efficient. AI suggested using the LAG function so that I can compare the previous total with the current total. I am not so sure that that is necessary.

Let's think. So we have thresholds [5, 10, 20, 30] for kills. A player plays one game and gets 4 kills. They have not met any thresholds. Next game they go crazy and get 20 kills. Now they have met the threshold for 5, 10, and 20. That means that that one game they met all of those milestones. If we did a simple >= check then we would think they only met the threshold for 20. If we checked >= for the current and < for the previous, then we can see that in that one game we met all of those milestones.

### How Milestone Service Works Now
Milestones are computed completely on read from `games` and `game_player_stats` against the hardcoded `MILESTONE_THRESHOLDS` constant in `src/services/milestoneService.ts`. In a single pass over chronological game history, it produces both **met milestones** (including the exact `gameId`, `metAt`, `threshold`, and `runningTotal`) and **current totals** (for UI progress bars toward the next unmet milestone) across all seven measures (`kills`, `damage`, `assists`, `rescues`, `recalls`, `wins`, and `gamesPlayed`).

The flow splits cleanly into two layers:
1. **Repository (`src/repositories/milestoneRepository.ts`):** Runs a single plain Drizzle `SELECT` joining `game_player_stats` with `games`, ordered chronologically (`played_at ASC NULLS FIRST, team_sort_order ASC, id ASC`), and normalizes nullable stat columns to `0` or `false`.
2. **Service (`src/services/milestoneService.ts`):**
   - `getTeamMilestones(teamId, filters?)` fetches the team's rows **once** via `selectTeamGameStats` and evaluates both scopes from that same data: `aggregateTeamGameRows` collapses multiple player rows per `gameId` (summing stats while keeping `isWin` and `gamesPlayed` at 1 per game) for `team` milestones, and `groupRowsByPlayer` groups the same rows by `playerId` for `teamPlayers`.
   - `getTeamPlayerMilestones(teamId, options?)` evaluates `teamPlayer` scope (either all players on the team or one specific `playerId`).
   - `getPlayerMilestones(playerIds, filters?)` calls `selectPlayerGameStats` to evaluate career totals across all teams for one player or an array of players (e.g., all players in a newly added game).
3. **Evaluation & Filtering (`evaluateMilestones`):** Walks each entity's games chronologically, incrementing running `totals` and advancing a pointer (`thresholdIndex`) per measure with a `while` loop so one big game crossing multiple thresholds emits all of them. `totals` and `thresholdIndex` always advance over the **entire** game history even when `filters` (`gameId` or `dateRange`) are passed—`matchesMilestoneFilters` only gates which games emit rows into `met`. That lets the exact same functions power all-time Milestones tabs (no filter), period dashboard cards (`dateRange`), and post-game email notifications (`gameId`).

```mermaid
flowchart TD
    A["Callers: Milestones Tab, Dashboard Cards, Post-Game Email"] --> B{"Entry Point in milestoneService.ts"}

    B -->|"getTeamMilestones(teamId, filters)"| C["selectTeamGameStats(teamId)"]
    B -->|"getTeamPlayerMilestones(teamId, options)"| D["selectTeamGameStats(teamId, playerId)"]
    B -->|"getPlayerMilestones(playerIds, filters)"| E["selectPlayerGameStats(playerIds)"]

    C --> F["aggregateTeamGameRows (1 entry per gameId)"]
    C --> G["groupRowsByPlayer (per playerId on team)"]
    D --> G
    E --> H["groupRowsByPlayer (per playerId across all teams)"]

    F -->|"MILESTONE_THRESHOLDS.team"| I["evaluateMilestones (single chronological pass)"]
    G -->|"MILESTONE_THRESHOLDS.player"| I
    H -->|"MILESTONE_THRESHOLDS.player"| I

    I --> J["Advance totals and thresholdIndex for every game"]
    J --> K{"matchesMilestoneFilters(gameId, dateRange)?"}
    K -->|Yes| L["Emit met row (gameId, metAt, measure, threshold, runningTotal)"]
    K -->|No| M["Skip emit (totals still preserved)"]
    L --> N["Return met milestones and final career totals"]
    M --> N
```

### TypeScript vs. SQL Optimization (Future Scaling Option)
For the current scale of the app (~350 games for the main team, ~1,400 career games for the most active player), we went with the simpler TypeScript approach: `src/repositories/milestoneRepository.ts` runs a plain chronological `SELECT` of `games` + `game_player_stats`, and `src/services/milestoneService.ts` loops over the rows once to produce both met milestones and current totals in a single pass.

Why this makes sense right now:
- **Maintainability:** Easy to read and modify months later without parsing multi-CTE Postgres window SQL.
- **Fewer round-trips:** One query on a team's games computes `team` met milestones, `team` totals, `teamPlayer` met milestones, and `teamPlayer` totals together.
- **Extensibility:** Non-cumulative milestones (win streaks, single-game records, etc.) can be added as plain TypeScript conditions in the same loop.
- **Speed:** Looping over ~1,400 lightweight rows takes < 1 ms in Node, well under Vercel serverless limits.

If data size ever grows dramatically (e.g., 10,000+ games per team/player, global cross-team feeds, or Supabase network egress becomes noticeable), the calculation can be pushed back into Postgres SQL with the same results:
1. **`per_game` CTE (for `team` level):** `GROUP BY games.id` with `COALESCE(SUM(col), 0)::int` first so each game is 1 row and `wins` / `gamesPlayed` aren't multiplied by player count.
2. **`running_total` CTE:** Compute running sums via `SUM(...) OVER (PARTITION BY ... ORDER BY played_at ASC NULLS FIRST, team_sort_order ASC, id ASC)` and `COUNT(*) OVER (...)` for `gamesPlayed`.
3. **`prev_total` CTE:** Use `COALESCE(LAG(col) OVER (...), 0)` (not `LAG(col, 1, 0)`, since `SUM(int)` returns `bigint` in Postgres and causes a signature mismatch).
4. **Threshold matching in one pass:** `CROSS JOIN LATERAL (VALUES ...)` to unpivot all measures, then `INNER JOIN (VALUES ('kills'::text, 25::int), ...)` on `prev_sum < threshold AND running_sum >= threshold` (explicit `::text`/`::int` casts are needed with `prepare: false`).
5. **Outer filters & totals:** Apply optional `game_id` (post-game email check) or `played_at` range filters on the outer `SELECT` *after* the window functions have run over full history, map `bigint` outputs with `.mapWith(Number)`, and use `COUNT(DISTINCT games.id)` for team totals.

## Notes
### Links
https://supabase.com/docs/guides/database/connecting-to-postgres#choose-a-connection-method
https://orm.drizzle.team/docs/connect-supabase

# Huge Start over yet again
I am so sleep-deprived lol. I am struggling, but I think I finally figured this out.

## Milestone Met
I will have the milestone met table, but no milestone table. I will have a hardcoded map of milestone thresholds per level per stat and then just track when a milestone was met. This simplifies logic immensely. Since I did not do milestones from the start, I do have to do a backfill though. So lets think through the backfill logic really quick.

### The Backfill
We need to figure out if and when any milestones were met in previously recorded games. We can do this pretty simply in just typescript code, or I could have a sql migration file. I will probably do the typescript.

To keep this simple, I will do it once for each level. The steps are basically
1. Get all the stat rows for that level (for team level it will have to be a SUM since stats are recorded by player)
2. Loop through the rows and keep track of what threshold we are on for each stat while accumulating the stats and keeping track of the prev accumulation. We check if we have passed any thresholds based on the last value and the current value and record accordingly.
We do this for player, team, and team player.