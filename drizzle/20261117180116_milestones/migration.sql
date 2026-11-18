CREATE TYPE "measures" AS ENUM('kills', 'assists', 'damage', 'recalls', 'rescues', 'wins');--> statement-breakpoint
CREATE TABLE "milestones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"measure" "measures" NOT NULL,
	"threshold" integer NOT NULL,
	"is_team_level" boolean DEFAULT false NOT NULL,
	"is_player_level" boolean DEFAULT false NOT NULL,
	"is_team_player_level" boolean DEFAULT false NOT NULL,
	CONSTRAINT "unique_milestone" UNIQUE NULLS NOT DISTINCT("measure","threshold","is_team_level","is_player_level","is_team_player_level"),
	CONSTRAINT "at_least_one_level" CHECK ("is_player_level" OR "is_team_level" OR "is_team_player_level")
);
--> statement-breakpoint
ALTER TABLE "milestones" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "milestone_met" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"milestone_id" uuid NOT NULL,
	"team_id" uuid,
	"player_id" uuid,
	"game_id" uuid NOT NULL,
	"met_at" timestamp with time zone NOT NULL,
	CONSTRAINT "unique_milestones_met" UNIQUE NULLS NOT DISTINCT("team_id","player_id","milestone_id"),
	CONSTRAINT "one_player_or_team" CHECK ("team_id" IS NOT NULL OR "player_id" IS NOT NULL)
);
--> statement-breakpoint
ALTER TABLE "milestone_met" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "milestone_met" ADD CONSTRAINT "milestone_met_milestone_id_milestones_id_fkey" FOREIGN KEY ("milestone_id") REFERENCES "milestones"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "milestone_met" ADD CONSTRAINT "milestone_met_team_id_teams_id_fkey" FOREIGN KEY ("team_id") REFERENCES "teams"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "milestone_met" ADD CONSTRAINT "milestone_met_player_id_players_id_fkey" FOREIGN KEY ("player_id") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "milestone_met" ADD CONSTRAINT "milestone_met_game_id_games_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
CREATE POLICY "Authenticated can delete" ON "milestones" AS PERMISSIVE FOR DELETE TO "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "Enable insert for authenticated users only" ON "milestones" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "Enable read access for all users" ON "milestones" AS PERMISSIVE FOR SELECT TO "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "update" ON "milestones" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "Authenticated can delete" ON "milestone_met" AS PERMISSIVE FOR DELETE TO "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "Enable insert for authenticated users only" ON "milestone_met" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "Enable read access for all users" ON "milestone_met" AS PERMISSIVE FOR SELECT TO "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "update" ON "milestone_met" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (true) WITH CHECK (true);