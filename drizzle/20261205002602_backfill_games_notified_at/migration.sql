UPDATE public.games
SET notified_at = now()
WHERE notified_at IS NULL;
