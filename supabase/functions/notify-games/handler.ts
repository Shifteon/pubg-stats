import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { eq, inArray, isNull } from "drizzle-orm";
import { authUsers } from "drizzle-orm/supabase";
import { Client } from "pg";
import { render } from "@react-email/render";
import * as React from "react";
import { games } from "../../../src/db/schema/tables/games.ts";
import { players } from "../../../src/db/schema/tables/players.ts";
import { teamPlayers, teams } from "../../../src/db/schema/tables/teams.ts";
import {
  DEFAULT_FROM_EMAIL,
  StatsUpdatedEmail,
  type EmailTeamLink,
} from "../../../src/emails/StatsUpdatedEmail.tsx";
import { err, ok, type Err, type Result } from "../../../src/types/result.ts";

export type Db = NodePgDatabase;

export interface DbConnection {
  db: Db;
  client: Client;
}

export interface AuthError {
  status: 401 | 500;
  message: string;
}

export interface UnnotifiedGame {
  id: string;
  teamId: string;
}

export interface TeamSummary {
  id: string;
  name: string;
}

export interface PlayerNotification {
  playerId: string;
  playerName: string;
  email: string;
  teams: TeamSummary[];
}

export interface EmailConfig {
  appBaseUrl: string;
  fromEmail?: string;
  resendApiKey?: string;
  overrideTo?: string;
  dryRun: boolean;
}

export interface ResendBatchEmail {
  from: string;
  to: string[];
  subject: string;
  html: string;
  text: string;
}

const RESEND_BATCH_LIMIT = 100;

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    const rawCause = "cause" in error ? error.cause : undefined;
    if (rawCause instanceof AggregateError) {
      return `${error.message} (causes: ${rawCause.errors.map(String).join("; ")})`;
    }
    const cause = rawCause ? ` (cause: ${String(rawCause)})` : "";
    return `${error.message}${cause}`;
  }
  return "Unknown error";
}

export function verifyCronAuth(req: Request): Result<true, AuthError> {
  const cronSecret = Deno.env.get("CRON_SECRET");
  if (!cronSecret) {
    console.error("CRON_SECRET is not configured");
    return { ok: false, data: null, error: { status: 500, message: "Server misconfigured" } };
  }

  const authHeader = req.headers.get("authorization") ?? "";
  if (!timingSafeEqual(authHeader, `Bearer ${cronSecret}`)) {
    return { ok: false, data: null, error: { status: 401, message: "Unauthorized" } };
  }

  return ok(true);
}

export async function connectToDb(): Promise<Result<DbConnection, Err>> {
  const dbUrl = Deno.env.get("SUPABASE_DB_URL") ?? Deno.env.get("DATABASE_URL");
  if (!dbUrl) {
    return err("SUPABASE_DB_URL is not configured");
  }

  try {
    const client = new Client({ connectionString: dbUrl });
    await client.connect();
    return ok({ db: drizzle({ client }), client });
  } catch (error) {
    return err(`Failed to connect to database: ${errorMessage(error)}`);
  }
}

export function loadEmailConfig(): EmailConfig {
  return {
    appBaseUrl: (Deno.env.get("APP_BASE_URL") ?? "https://dilfsquad.com").replace(/\/$/, ""),
    fromEmail: Deno.env.get("RESEND_FROM_EMAIL") ?? DEFAULT_FROM_EMAIL,
    resendApiKey: Deno.env.get("RESEND_API_KEY"),
    overrideTo: Deno.env.get("RESEND_OVERRIDE_TO"),
    dryRun: Deno.env.get("EMAIL_DRY_RUN") === "true",
  };
}

export async function getUnnotifiedGames(db: Db): Promise<Result<UnnotifiedGame[], Err>> {
  try {
    const rows = await db
      .select({ id: games.id, teamId: games.teamId })
      .from(games)
      .where(isNull(games.notifiedAt));
    return ok(rows);
  } catch (error) {
    return err(`Failed to query unnotified games: ${errorMessage(error)}`);
  }
}

export async function resolvePlayerNotifications(
  db: Db,
  teamIds: string[]
): Promise<Result<PlayerNotification[], Err>> {
  try {
    const rows = await db
      .select({
        teamId: teams.id,
        teamName: teams.name,
        playerId: players.id,
        playerName: players.name,
        email: authUsers.email,
      })
      .from(teams)
      .innerJoin(teamPlayers, eq(teamPlayers.teamId, teams.id))
      .innerJoin(players, eq(players.id, teamPlayers.playerId))
      .innerJoin(authUsers, eq(authUsers.id, players.userId))
      .where(inArray(teams.id, teamIds));

    const byPlayer = new Map<string, { playerName: string; email: string; teams: Map<string, TeamSummary> }>();
    for (const row of rows) {
      if (!row.email) continue;

      let entry = byPlayer.get(row.playerId);
      if (!entry) {
        entry = { playerName: row.playerName, email: row.email, teams: new Map() };
        byPlayer.set(row.playerId, entry);
      }
      entry.teams.set(row.teamId, { id: row.teamId, name: row.teamName });
    }

    const notifications: PlayerNotification[] = [];
    for (const [playerId, entry] of byPlayer.entries()) {
      notifications.push({
        playerId,
        playerName: entry.playerName,
        email: entry.email,
        teams: [...entry.teams.values()],
      });
    }

    return ok(notifications);
  } catch (error) {
    return err(`Failed to resolve player notifications: ${errorMessage(error)}`);
  }
}

export async function buildResendEmails(
  notifications: PlayerNotification[],
  config: EmailConfig
): Promise<ResendBatchEmail[]> {
  const baseUrl = config.appBaseUrl.replace(/\/$/, "");
  return await Promise.all(
    notifications.map(async (player) => {
      const teamLinks: EmailTeamLink[] = player.teams.map((t) => ({
        id: t.id,
        name: t.name,
        url: `${baseUrl}/team/${t.id}`,
      }));
      const teamNames = teamLinks.map((t) => t.name).join(" | ");
      const element = React.createElement(StatsUpdatedEmail, {
        playerName: player.playerName,
        teams: teamLinks,
      });
      const [html, text] = await Promise.all([
        render(element),
        render(element, { plainText: true }),
      ]);

      return {
        from: config.fromEmail ?? DEFAULT_FROM_EMAIL,
        to: [config.overrideTo || player.email],
        subject: config.overrideTo
          ? `[TEST -> ${player.email}] Stats updated for ${teamNames}`
          : `Stats updated for ${teamNames}`,
        html,
        text,
      };
    })
  );
}

export async function dispatchEmails(
  emails: ResendBatchEmail[],
  config: EmailConfig
): Promise<Result<number, Err>> {
  if (emails.length === 0) return ok(0);

  if (config.dryRun) {
    console.log("[DRY RUN] Would send Resend batch:", JSON.stringify(emails, null, 2));
    return ok(emails.length);
  }

  if (!config.resendApiKey) return err("RESEND_API_KEY is not configured");

  try {
    for (let i = 0; i < emails.length; i += RESEND_BATCH_LIMIT) {
      const chunk = emails.slice(i, i + RESEND_BATCH_LIMIT);
      const response = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(chunk),
      });

      if (!response.ok) {
        const errorText = await response.text();
        return err(`Resend batch send failed (${response.status}): ${errorText}`);
      }
    }

    return ok(emails.length);
  } catch (error) {
    return err(`Resend request failed: ${errorMessage(error)}`);
  }
}

export async function markGamesNotified(db: Db, gameIds: string[]): Promise<Result<number, Err>> {
  try {
    await db
      .update(games)
      .set({ notifiedAt: new Date() })
      .where(inArray(games.id, gameIds));
    return ok(gameIds.length);
  } catch (error) {
    return err(`Failed to mark games notified: ${errorMessage(error)}`);
  }
}

export async function handleNotifyGames(req: Request): Promise<Response> {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const authRes = verifyCronAuth(req);
  if (!authRes.ok) {
    return jsonResponse({ error: authRes.error.message }, authRes.error.status);
  }

  const dbRes = await connectToDb();
  if (!dbRes.ok) {
    return jsonResponse({ error: dbRes.error }, 500);
  }
  const { db, client } = dbRes.data;

  try {
    const gamesRes = await getUnnotifiedGames(db);
    if (!gamesRes.ok) return jsonResponse({ error: gamesRes.error }, 500);
    if (gamesRes.data.length === 0) {
      return jsonResponse({ sent: 0, gamesProcessed: 0, message: "No unnotified games" });
    }

    const gameIds = gamesRes.data.map((g) => g.id);
    const teamIds = [...new Set(gamesRes.data.map((g) => g.teamId))];

    const playersRes = await resolvePlayerNotifications(db, teamIds);
    if (!playersRes.ok) return jsonResponse({ error: playersRes.error }, 500);

    const config = loadEmailConfig();
    const emails = await buildResendEmails(playersRes.data, config);

    const sendRes = await dispatchEmails(emails, config);
    if (!sendRes.ok) return jsonResponse({ error: sendRes.error }, 500);

    const markRes = await markGamesNotified(db, gameIds);
    if (!markRes.ok) return jsonResponse({ error: markRes.error }, 500);

    return jsonResponse({
      sent: sendRes.data,
      gamesProcessed: markRes.data,
      dryRun: config.dryRun,
    });
  } finally {
    await client.end();
  }
}
