-- DC-03 integration assertions; synthetic fixtures only. Run in a transaction
-- after baseline + historical profile policy migration; always ROLLBACK.
BEGIN;

DO $$
DECLARE expected text[] := ARRAY['profiles','donations','events','event_registrations','posts','comments','projects','courses','enrollments','certificates','polls','poll_votes','gallery','contact_messages','account_access','project_assignments','mission_reports'];
BEGIN
  IF (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname='public' AND c.relkind='r' AND c.relname=ANY(expected) AND c.relrowsecurity) <> array_length(expected,1)
  THEN RAISE EXCEPTION 'RLS coverage failed'; END IF;
  IF has_table_privilege('anon','public.profiles','SELECT') OR
     has_table_privilege('authenticated','public.account_access','UPDATE') OR
     has_column_privilege('authenticated','public.profiles','status','UPDATE') OR
     has_column_privilege('authenticated','public.profiles','points','UPDATE') OR
     has_column_privilege('authenticated','public.profiles','user_type','UPDATE') OR
     has_table_privilege('authenticated','public.donations','INSERT') OR
     has_column_privilege('authenticated','public.event_registrations','status','INSERT') OR
     has_column_privilege('authenticated','public.enrollments','completed','INSERT') OR
     has_column_privilege('authenticated','public.comments','approved','INSERT') OR
     has_column_privilege('authenticated','public.mission_reports','status','UPDATE') OR
     has_table_privilege('anon','public.contact_messages','INSERT')
  THEN RAISE EXCEPTION 'Restricted grants failed'; END IF;
  IF NOT has_column_privilege('authenticated','public.profiles','first_name','UPDATE') OR
     NOT has_table_privilege('authenticated','public.account_access','SELECT')
  THEN RAISE EXCEPTION 'Expected grants missing'; END IF;
END;
$$;

INSERT INTO auth.users(id,email,raw_user_meta_data) VALUES
('00000000-0000-4000-8000-000000000001','dc03-member@example.invalid','{"first_name":"DC03","user_type":"partner"}'),
('00000000-0000-4000-8000-000000000002','dc03-ambassador@example.invalid','{"first_name":"DC03","user_type":"ambassador"}'),
('00000000-0000-4000-8000-000000000003','dc03-coord@example.invalid','{}'),
('00000000-0000-4000-8000-000000000004','dc03-admin@example.invalid','{}'),
('00000000-0000-4000-8000-000000000005','dc03-dir@example.invalid','{}'),
('00000000-0000-4000-8000-000000000006','dc03-suspended@example.invalid','{}');
DO $$ BEGIN
  IF (SELECT count(*) FROM public.account_access WHERE user_id IN (
    '00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002',
    '00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000004',
    '00000000-0000-4000-8000-000000000005','00000000-0000-4000-8000-000000000006') AND role='member')<>6
  THEN RAISE EXCEPTION 'Default member role failed'; END IF;
END $$;
UPDATE public.account_access SET role = CASE user_id
  WHEN '00000000-0000-4000-8000-000000000002' THEN 'ambassador'
  WHEN '00000000-0000-4000-8000-000000000003' THEN 'coordinator'
  WHEN '00000000-0000-4000-8000-000000000004' THEN 'administrator'
  WHEN '00000000-0000-4000-8000-000000000005' THEN 'executive_management'
  ELSE role END
WHERE user_id IN ('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003',
 '00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000005');
UPDATE public.profiles SET status='suspended' WHERE id='00000000-0000-4000-8000-000000000006';
INSERT INTO public.projects(id,title,published) VALUES
('00000000-0000-4000-8000-000000000010','DC03 private project',false),
('00000000-0000-4000-8000-000000000011','DC03 public project',true);
INSERT INTO public.project_assignments(user_id,project_id) VALUES
('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000010'),
('00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000010'),
('00000000-0000-4000-8000-000000000005','00000000-0000-4000-8000-000000000010'),
('00000000-0000-4000-8000-000000000006','00000000-0000-4000-8000-000000000010');
INSERT INTO public.mission_reports(project_id,author_id,title,body,status) VALUES
('00000000-0000-4000-8000-000000000010','00000000-0000-4000-8000-000000000002','DC03 draft','synthetic','draft'),
('00000000-0000-4000-8000-000000000010','00000000-0000-4000-8000-000000000002','DC03 submitted','synthetic','submitted'),
('00000000-0000-4000-8000-000000000010','00000000-0000-4000-8000-000000000002','DC03 reviewed','synthetic','reviewed');

SET LOCAL ROLE anon;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.projects WHERE id IN ('00000000-0000-4000-8000-000000000010','00000000-0000-4000-8000-000000000011')) <> 1
  THEN RAISE EXCEPTION 'Visitor publication policy failed'; END IF;
END $$;
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
SELECT set_config('request.jwt.claims',jsonb_build_object('sub','00000000-0000-4000-8000-000000000001','role','authenticated','aal','aal2')::text,true);
DO $$ BEGIN
  IF (SELECT count(*) FROM public.profiles)<>1 OR (SELECT role FROM public.account_access)<>'member'
    OR EXISTS(SELECT 1 FROM public.mission_reports)
  THEN RAISE EXCEPTION 'Member isolation failed'; END IF;
  UPDATE public.profiles SET first_name='DC03 verified' WHERE id='00000000-0000-4000-8000-000000000001';
  IF NOT FOUND THEN RAISE EXCEPTION 'Own profile edit failed'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
SELECT set_config('request.jwt.claims',jsonb_build_object('sub','00000000-0000-4000-8000-000000000002','role','authenticated','aal','aal2')::text,true);
DO $$ BEGIN
  IF (SELECT count(*) FROM public.mission_reports WHERE project_id='00000000-0000-4000-8000-000000000010')<>3
  THEN RAISE EXCEPTION 'Ambassador scope failed'; END IF;
  INSERT INTO public.mission_reports(project_id,author_id,title,body) VALUES
   ('00000000-0000-4000-8000-000000000010','00000000-0000-4000-8000-000000000002','DC03 own draft','synthetic');
END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
SELECT set_config('request.jwt.claims',jsonb_build_object('sub','00000000-0000-4000-8000-000000000003','role','authenticated','aal','aal2')::text,true);
DO $$ BEGIN
  IF (SELECT count(*) FROM public.mission_reports WHERE project_id='00000000-0000-4000-8000-000000000010')<>2
  THEN RAISE EXCEPTION 'Coordinator scope failed'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
SELECT set_config('request.jwt.claims',jsonb_build_object('sub','00000000-0000-4000-8000-000000000004','role','authenticated','aal','aal2')::text,true);
DO $$ BEGIN
  IF EXISTS(SELECT 1 FROM public.mission_reports WHERE project_id='00000000-0000-4000-8000-000000000010')
  THEN RAISE EXCEPTION 'Unassigned administrator isolation failed'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
SELECT set_config('request.jwt.claims',jsonb_build_object('sub','00000000-0000-4000-8000-000000000005','role','authenticated','aal','aal2')::text,true);
DO $$ BEGIN
  IF (SELECT count(*) FROM public.mission_reports WHERE project_id='00000000-0000-4000-8000-000000000010')<>1
  THEN RAISE EXCEPTION 'Executive scope failed'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000006',true);
SELECT set_config('request.jwt.claims',jsonb_build_object('sub','00000000-0000-4000-8000-000000000006','role','authenticated','aal','aal2')::text,true);
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.mission_reports) OR EXISTS (SELECT 1 FROM public.project_assignments)
  THEN RAISE EXCEPTION 'Suspended account isolation failed'; END IF;
END $$;
RESET ROLE;
SELECT 'DC03_RLS_SMOKE_PASS' AS result;
ROLLBACK;
