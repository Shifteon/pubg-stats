import { boolean, check, integer, pgEnum, pgTable, unique, uuid } from "drizzle-orm/pg-core";
import { authenticatedPolicy } from "../policies/authenticatedPolicy";
import { createInsertSchema, createSelectSchema } from 'drizzle-orm/zod';
import z from "zod";
import { sql } from "drizzle-orm";

export const measuresEnum = pgEnum("measures", ["kills", "assists", "damage", "recalls", "rescues", "wins"]);
export type measure = (typeof measuresEnum.enumValues)[number];

export const milestones = pgTable.withRLS("milestones", {
  id: uuid().defaultRandom().primaryKey(),
  measure: measuresEnum().notNull(),
  threshold: integer().notNull(),
  isTeamLevel: boolean("is_team_level").notNull().default(false),
  isPlayerLevel: boolean("is_player_level").notNull().default(false),
  isTeamPlayerLevel: boolean("is_team_player_level").notNull().default(false),
}, (table) => [
  ...authenticatedPolicy,
  check("at_least_one_level", sql`${table.isPlayerLevel} OR ${table.isTeamLevel} OR ${table.isTeamPlayerLevel}`),
  unique("unique_milestone")
    .on(table.measure, table.threshold, table.isTeamLevel, table.isPlayerLevel, table.isTeamPlayerLevel)
    .nullsNotDistinct()
]);

export const milestonesSelectSchema = createSelectSchema(milestones);
// TODO: Give this a different name?
export type milestonesSelectType = z.infer<typeof milestonesSelectSchema>;

export const milestonesInsertSchema = createInsertSchema(milestones);
export type milestonesInsertType = z.infer<typeof milestonesInsertSchema>;
