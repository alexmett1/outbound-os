-- Message Simulations table
-- Stores AI-generated conversion simulation scores for outbound messages

CREATE TABLE public.message_simulations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  message_id UUID NOT NULL REFERENCES public.generated_messages(id) ON DELETE CASCADE,
  message_type TEXT NOT NULL,
  scores JSONB NOT NULL,
  reasons JSONB,
  suggestions JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_message_simulations_client_created
  ON public.message_simulations (client_id, created_at DESC);

-- Row Level Security
ALTER TABLE public.message_simulations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own simulations"
  ON public.message_simulations FOR SELECT
  USING (client_id IN (
    SELECT id FROM public.clients WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can insert own simulations"
  ON public.message_simulations FOR INSERT
  WITH CHECK (client_id IN (
    SELECT id FROM public.clients WHERE user_id = auth.uid()
  ));
