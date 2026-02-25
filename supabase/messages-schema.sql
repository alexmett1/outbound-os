-- OutboundOS Phase 2: Generated Messages Table
-- Run this in the Supabase SQL Editor (Dashboard > SQL Editor)

CREATE TABLE public.generated_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  type TEXT NOT NULL,  -- 'linkedin_opener' | 'cold_email_opener' | 'full_email' | 'objection_rebuttal'
  content TEXT NOT NULL,
  meta JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_generated_messages_client_id ON public.generated_messages(client_id);
CREATE INDEX idx_generated_messages_created_at ON public.generated_messages(created_at);

ALTER TABLE public.generated_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own messages"
  ON public.generated_messages FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.clients
    WHERE clients.id = generated_messages.client_id
    AND clients.user_id = auth.uid()
  ));

CREATE POLICY "Users can insert own messages"
  ON public.generated_messages FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.clients
    WHERE clients.id = generated_messages.client_id
    AND clients.user_id = auth.uid()
  ));

CREATE POLICY "Users can delete own messages"
  ON public.generated_messages FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM public.clients
    WHERE clients.id = generated_messages.client_id
    AND clients.user_id = auth.uid()
  ));
