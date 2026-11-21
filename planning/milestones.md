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

## Notes
### Links
https://supabase.com/docs/guides/database/connecting-to-postgres#choose-a-connection-method
https://orm.drizzle.team/docs/connect-supabase
