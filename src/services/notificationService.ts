import { sql } from "drizzle-orm";
import { db } from "@/db";
import { err, ok, type Err, type Result } from "@/types/result";

const NOTIFICATION_JOB_NAME = "flush-game-notifications";
const DEFAULT_DELAY_MINUTES = 10;

/**
 * Schedules (or resets) a one-shot pg_cron job to flush unnotified games
 * after a quiet window of `delayMinutes` with no new game inserts.
 */
export async function scheduleGameNotification(
  delayMinutes = DEFAULT_DELAY_MINUTES
): Promise<Result<true, Err>> {
  const safeDelay = Math.max(1, Math.floor(delayMinutes));

  try {
    await db.execute(sql`
      SELECT cron.schedule(
        ${NOTIFICATION_JOB_NAME},
        to_char((now() + make_interval(mins => ${safeDelay})) AT TIME ZONE 'UTC', 'MI HH24 DD MM') || ' *',
        $cron$
          SELECT net.http_post(
            url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'project_url') || '/functions/v1/notify-games',
            headers := jsonb_build_object(
              'Content-Type', 'application/json',
              'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'cron_secret')
            ),
            body := '{}'::jsonb
          );
          SELECT cron.unschedule('flush-game-notifications');
        $cron$
      );
    `);
    return ok(true);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return err(`Failed to schedule game notification: ${message}`);
  }
}
