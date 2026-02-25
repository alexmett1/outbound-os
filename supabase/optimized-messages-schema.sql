-- Query: create_optimized_messages_table
CREATE TABLE public.optimized_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  original_message_id UUID NOT NULL REFERENCES public.generated_messages(id) ON DELETE CASCADE,
  simulation_id UUID REFERENCES public.message_simulations(id) ON DELETE SET NULL,
  target_score INT NOT NULL DEFAULT 85,
  tone TEXT,
  content TEXT NOT NULL,
  meta JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_optimized_messages_client ON public.optimized_messages (client_id, created_at DESC);
CREATE INDEX idx_optimized_messages_original ON public.optimized_messages (original_message_id);

ALTER TABLE public.optimized_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own optimized messages"
  ON public.optimized_messages FOR SELECT
  USING (client_id IN (
    SELECT id FROM public.clients WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can insert own optimized messages"
  ON public.optimized_messages FOR INSERT
  WITH CHECK (client_id IN (
    SELECT id FROM public.clients WHERE user_id = auth.uid()
  ));

-- Query: reload_schema_optimized_messages
NOTIFY pgrst, 'reload schema';
