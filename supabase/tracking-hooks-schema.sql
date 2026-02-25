-- Query: alter_generated_messages_outcomes
ALTER TABLE public.generated_messages
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'draft',
  ADD COLUMN IF NOT EXISTS sent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS reply_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS booked_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS outcome_meta JSONB;

-- Query: reload_schema_generated_messages_outcomes
NOTIFY pgrst, 'reload schema';
