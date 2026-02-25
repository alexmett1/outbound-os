-- Campaign Analytics: Event Tracking Table
-- Run this in the Supabase SQL Editor (Dashboard > SQL Editor)

CREATE TABLE public.campaign_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  meta JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_campaign_events_client_created
  ON public.campaign_events(client_id, created_at DESC);
CREATE INDEX idx_campaign_events_user_created
  ON public.campaign_events(user_id, created_at DESC);
CREATE INDEX idx_campaign_events_type_created
  ON public.campaign_events(event_type, created_at DESC);

ALTER TABLE public.campaign_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own events"
  ON public.campaign_events FOR SELECT
  USING (auth.uid()::text = user_id);

CREATE POLICY "Users can insert own events"
  ON public.campaign_events FOR INSERT
  WITH CHECK (auth.uid()::text = user_id);
