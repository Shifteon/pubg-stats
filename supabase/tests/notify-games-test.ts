import {
  assertEquals,
  assertExists,
} from "https://deno.land/std@0.224.0/assert/mod.ts";
import { eq, inArray, isNull } from "drizzle-orm";
import { authUsers } from "drizzle-orm/supabase";
import { games } from "../../src/db/schema/tables/games.ts";
import { players } from "../../src/db/schema/tables/players.ts";
import { teamPlayers, teams } from "../../src/db/schema/tables/teams.ts";
import {
  buildResendEmails,
  connectToDb,
  handleNotifyGames,
  verifyCronAuth,
  type PlayerNotification,
} from "../functions/notify-games/handler.ts";

const LOCAL_DB_URL =
  Deno.env.get("TEST_DB_URL") ??
  "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const TEST_SECRET = "test-cron-secret";

Deno.test("verifyCronAuth rejects missing or invalid token and accepts valid token", () => {
  const prev = Deno.env.get("CRON_SECRET");
  Deno.env.set("CRON_SECRET", TEST_SECRET);

  try {
    const missing = verifyCronAuth(
      new Request("http://localhost/notify-games", { method: "POST" })
    );
    assertEquals(missing.ok, false);
    if (!missing.ok) assertEquals(missing.error.status, 401);

    const wrong = verifyCronAuth(
      new Request("http://localhost/notify-games", {
        method: "POST",
        headers: { Authorization: "Bearer wrong-secret" },
      })
    );
    assertEquals(wrong.ok, false);
    if (!wrong.ok) assertEquals(wrong.error.status, 401);

    const valid = verifyCronAuth(
      new Request("http://localhost/notify-games", {
        method: "POST",
        headers: { Authorization: `Bearer ${TEST_SECRET}` },
      })
    );
    assertEquals(valid.ok, true);
  } finally {
    if (prev !== undefined) Deno.env.set("CRON_SECRET", prev);
    else Deno.env.delete("CRON_SECRET");
  }
});

Deno.test("buildResendEmails groups teams per player and applies overrideTo", async () => {
  const notifications: PlayerNotification[] = [
    {
      playerId: "p1",
      playerName: "Alice",
      email: "alice@example.com",
      teams: [
        { id: "t1", name: "Alpha Duo" },
        { id: "t2", name: "Bravo Squad" },
      ],
    },
  ];

  const emails = await buildResendEmails(notifications, {
    appBaseUrl: "https://dilfsquad.com/",
    fromEmail: "PUBG Stats <notifications@dilfsquad.com>",
    overrideTo: "bpwyatt04@gmail.com",
    dryRun: true,
  });

  assertEquals(emails.length, 1);
  assertEquals(emails[0].to, ["bpwyatt04@gmail.com"]);
  assertEquals(
    emails[0].subject,
    "[TEST -> alice@example.com] Stats updated for Alpha Duo | Bravo Squad"
  );
  assertEquals(
    emails[0].html.includes("https://dilfsquad.com/team/t1"),
    true
  );
  assertEquals(
    emails[0].html.includes("https://dilfsquad.com/team/t2"),
    true
  );
  assertEquals(
    emails[0].text.includes("https://dilfsquad.com/team/t1"),
    true
  );
});

Deno.test("integration: handleNotifyGames processes unnotified game and stamps notified_at", async () => {
  const prevDbUrl = Deno.env.get("SUPABASE_DB_URL");
  const prevSecret = Deno.env.get("CRON_SECRET");
  const prevDryRun = Deno.env.get("EMAIL_DRY_RUN");
  const prevOverride = Deno.env.get("RESEND_OVERRIDE_TO");

  Deno.env.set("SUPABASE_DB_URL", LOCAL_DB_URL);
  Deno.env.set("CRON_SECRET", TEST_SECRET);
  Deno.env.set("EMAIL_DRY_RUN", "true");
  Deno.env.set("RESEND_OVERRIDE_TO", "bpwyatt04@gmail.com");

  const dbRes = await connectToDb();
  assertEquals(dbRes.ok, true);
  if (!dbRes.ok) return;

  const { db, client } = dbRes.data;
  const userId = crypto.randomUUID();
  const playerId = crypto.randomUUID();
  const teamId = crypto.randomUUID();
  const gameId = crypto.randomUUID();

  // Preserve any existing unnotified seeded games so the test is idempotent
  const preExisting = await db
    .select({ id: games.id })
    .from(games)
    .where(isNull(games.notifiedAt));
  const preExistingIds = preExisting.map((g) => g.id);

  try {
    await db.insert(authUsers).values({
      id: userId,
      email: `test-${userId}@example.com`,
    });
    await db.insert(players).values({
      id: playerId,
      name: `TestPlayer-${playerId.slice(0, 8)}`,
      userId,
    });
    await db.insert(teams).values({
      id: teamId,
      name: `TestTeam-${teamId.slice(0, 8)}`,
      teamType: "duo",
    });
    await db.insert(teamPlayers).values({ teamId, playerId });
    await db.insert(games).values({
      id: gameId,
      teamId,
      matchType: "duo",
      isWin: true,
    });

    const res = await handleNotifyGames(
      new Request("http://localhost/notify-games", {
        method: "POST",
        headers: { Authorization: `Bearer ${TEST_SECRET}` },
      })
    );

    assertEquals(res.status, 200);
    const body = (await res.json()) as {
      sent: number;
      gamesProcessed: number;
      dryRun: boolean;
    };
    assertEquals(body.dryRun, true);
    assertEquals(body.sent >= 1, true);
    assertEquals(body.gamesProcessed >= 1, true);

    const [updatedGame] = await db
      .select({ notifiedAt: games.notifiedAt })
      .from(games)
      .where(eq(games.id, gameId));
    assertExists(updatedGame.notifiedAt);
  } finally {
    await db.delete(games).where(eq(games.id, gameId));
    await db.delete(teamPlayers).where(eq(teamPlayers.teamId, teamId));
    await db.delete(teams).where(eq(teams.id, teamId));
    await db.delete(players).where(eq(players.id, playerId));
    await db.delete(authUsers).where(eq(authUsers.id, userId));

    if (preExistingIds.length > 0) {
      await db
        .update(games)
        .set({ notifiedAt: null })
        .where(inArray(games.id, preExistingIds));
    }

    await client.end();

    if (prevDbUrl !== undefined) Deno.env.set("SUPABASE_DB_URL", prevDbUrl);
    else Deno.env.delete("SUPABASE_DB_URL");
    if (prevSecret !== undefined) Deno.env.set("CRON_SECRET", prevSecret);
    else Deno.env.delete("CRON_SECRET");
    if (prevDryRun !== undefined) Deno.env.set("EMAIL_DRY_RUN", prevDryRun);
    else Deno.env.delete("EMAIL_DRY_RUN");
    if (prevOverride !== undefined)
      Deno.env.set("RESEND_OVERRIDE_TO", prevOverride);
    else Deno.env.delete("RESEND_OVERRIDE_TO");
  }
});
