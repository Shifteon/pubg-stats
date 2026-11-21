import { check, pgTable, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { authenticatedPolicy } from "../policies/authenticatedPolicy";
import { milestones } from "./milestones";
import { teams } from "./teams";
import { players } from "./players";
import { games } from "./games";
import { sql } from "drizzle-orm";
import { createInsertSchema } from "drizzle-orm/zod";
import z from "zod";

export const milestoneMet = pgTable.withRLS("milestone_met", {
  id: uuid().primaryKey().defaultRandom(),
  milestoneId: uuid("milestone_id").notNull().references(() => milestones.id, { onDelete: "cascade", onUpdate: "cascade" }),
  teamId: uuid("team_id").references(() => teams.id, { onDelete: "cascade", onUpdate: "cascade" }),
  playerId: uuid("player_id").references(() => players.id, { onDelete: "cascade", onUpdate: "cascade" }),
  gameId: uuid("game_id").notNull().references(() => games.id, { onDelete: "cascade", onUpdate: "cascade" }),
  metAt: timestamp("met_at", {withTimezone: true,}),
}, (table) => [
  ...authenticatedPolicy,
  unique("unique_milestones_met").on(table.teamId, table.playerId, table.milestoneId).nullsNotDistinct(),
  check("one_player_or_team", sql`${table.teamId} IS NOT NULL OR ${table.playerId} IS NOT NULL`),
]);

export const milestoneMetInsertSchema = createInsertSchema(milestoneMet);
export type milestoneMetInsertType = z.infer<typeof milestoneMetInsertSchema>;
