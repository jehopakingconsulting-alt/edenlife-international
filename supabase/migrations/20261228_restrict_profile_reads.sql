-- EDENLIFE V2 security migration
-- Remove public access to profile records containing contact and personal data.
-- Apply this migration to the Supabase project before enabling member portals.

DROP POLICY IF EXISTS "Public read profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;

CREATE POLICY "Users read own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);
