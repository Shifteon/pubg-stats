-- Local-only Vault secrets for pg_cron / pg_net -> Edge Function calls.
-- Do NOT run this in production; set prod secrets via the Supabase Dashboard SQL Editor.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM vault.secrets WHERE name = 'project_url') THEN
    PERFORM vault.create_secret('http://api.supabase.internal:8000', 'project_url');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM vault.secrets WHERE name = 'cron_secret') THEN
    PERFORM vault.create_secret('local-dev-cron-secret', 'cron_secret');
  END IF;
END $$;
