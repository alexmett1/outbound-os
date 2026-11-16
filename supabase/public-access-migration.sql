-- OutboundOS: remove sign-in requirement
-- Run this once in the Supabase SQL Editor (Dashboard > SQL Editor).
--
-- The app no longer has accounts. Every visitor shares one workspace, so the
-- per-user row policies are replaced with policies that let the app's public
-- (anon) key read and write the data it needs. Anyone with the site URL can
-- see and create campaigns.

-- Campaigns no longer belong to a signed-in user
ALTER TABLE public.clients ALTER COLUMN user_id DROP NOT NULL;

-- clients
DROP POLICY IF EXISTS "Users can view own clients" ON public.clients;
DROP POLICY IF EXISTS "Users can insert own clients" ON public.clients;
DROP POLICY IF EXISTS "Users can update own clients" ON public.clients;
CREATE POLICY "Public can view clients" ON public.clients FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public can insert clients" ON public.clients FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Public can update clients" ON public.clients FOR UPDATE TO anon, authenticated USING (true);

-- icp_profiles
DROP POLICY IF EXISTS "Users can view own ICP profiles" ON public.icp_profiles;
DROP POLICY IF EXISTS "Users can insert own ICP profiles" ON public.icp_profiles;
CREATE POLICY "Public can view ICP profiles" ON public.icp_profiles FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public can insert ICP profiles" ON public.icp_profiles FOR INSERT TO anon, authenticated WITH CHECK (true);

-- generated_messages (UPDATE was previously missing, so status changes never saved)
DROP POLICY IF EXISTS "Users can view own messages" ON public.generated_messages;
DROP POLICY IF EXISTS "Users can insert own messages" ON public.generated_messages;
DROP POLICY IF EXISTS "Users can delete own messages" ON public.generated_messages;
CREATE POLICY "Public can view messages" ON public.generated_messages FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public can insert messages" ON public.generated_messages FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Public can update messages" ON public.generated_messages FOR UPDATE TO anon, authenticated USING (true);

-- message_simulations
DROP POLICY IF EXISTS "Users can view own simulations" ON public.message_simulations;
DROP POLICY IF EXISTS "Users can insert own simulations" ON public.message_simulations;
CREATE POLICY "Public can view simulations" ON public.message_simulations FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public can insert simulations" ON public.message_simulations FOR INSERT TO anon, authenticated WITH CHECK (true);

-- optimized_messages
DROP POLICY IF EXISTS "Users can view own optimized messages" ON public.optimized_messages;
DROP POLICY IF EXISTS "Users can insert own optimized messages" ON public.optimized_messages;
CREATE POLICY "Public can view optimized messages" ON public.optimized_messages FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public can insert optimized messages" ON public.optimized_messages FOR INSERT TO anon, authenticated WITH CHECK (true);

-- campaign_events
DROP POLICY IF EXISTS "Users can view own events" ON public.campaign_events;
DROP POLICY IF EXISTS "Users can insert own events" ON public.campaign_events;
CREATE POLICY "Public can view events" ON public.campaign_events FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public can insert events" ON public.campaign_events FOR INSERT TO anon, authenticated WITH CHECK (true);

NOTIFY pgrst, 'reload schema';
