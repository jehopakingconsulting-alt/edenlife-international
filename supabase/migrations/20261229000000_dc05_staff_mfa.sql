-- DC-05 candidate. Apply only after confirming the independent V2 project,
-- completing real Supabase Auth/MFA acceptance and obtaining the deployment gate.
-- Does not modify or create user rows. Refuses a non-empty auth user table.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM auth.users LIMIT 1) THEN
    RAISE EXCEPTION 'DC-05 requires an empty independent V2 database; stop and review existing users';
  END IF;
  IF (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname='public' AND c.relkind='r' AND c.relrowsecurity
      AND c.relname IN ('profiles','donations','events','event_registrations','posts','comments','projects','courses','enrollments','certificates','polls','poll_votes','gallery','contact_messages','account_access','project_assignments','mission_reports')) <> 17 THEN
    RAISE EXCEPTION 'DC-03 baseline missing';
  END IF;
END $$;

-- Existing RLS policies all continue to use the same trusted role helper.
-- A staff JWT must carry the verified AAL2 claim before scoped access is allowed.
-- Own account_access and profile reads remain available for MFA enrollment.
CREATE OR REPLACE FUNCTION edenlife_private.active_role() RETURNS TEXT
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT a.role
  FROM public.account_access a
  JOIN public.profiles p ON p.id = a.user_id
  WHERE a.user_id = (SELECT auth.uid())
    AND p.status = 'active'
    AND (a.role = 'member' OR (SELECT auth.jwt()->>'aal') = 'aal2')
$$;
REVOKE ALL ON FUNCTION edenlife_private.active_role() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION edenlife_private.active_role() TO authenticated;
