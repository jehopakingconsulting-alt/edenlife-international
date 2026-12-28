-- Synthetic local/isolated acceptance only; never retain fixtures.
BEGIN;
INSERT INTO auth.users(id,email,raw_user_meta_data) VALUES
 ('00000000-0000-4000-8000-000000000101','dc05-member@example.invalid','{}'),
 ('00000000-0000-4000-8000-000000000102','dc05-ambassador@example.invalid','{}'),
 ('00000000-0000-4000-8000-000000000103','dc05-coordinator@example.invalid','{}'),
 ('00000000-0000-4000-8000-000000000104','dc05-administrator@example.invalid','{}'),
 ('00000000-0000-4000-8000-000000000105','dc05-executive@example.invalid','{}');
UPDATE public.account_access SET role=CASE user_id::text
 WHEN '00000000-0000-4000-8000-000000000102' THEN 'ambassador'
 WHEN '00000000-0000-4000-8000-000000000103' THEN 'coordinator'
 WHEN '00000000-0000-4000-8000-000000000104' THEN 'administrator'
 WHEN '00000000-0000-4000-8000-000000000105' THEN 'executive_management'
 ELSE 'member' END;
INSERT INTO public.projects(id,title,published) VALUES
 ('00000000-0000-4000-8000-000000000110','DC05 private fixture',false),
 ('00000000-0000-4000-8000-000000000111','DC05 public fixture',true);
INSERT INTO public.project_assignments(user_id,project_id)
 SELECT user_id,'00000000-0000-4000-8000-000000000110' FROM public.account_access WHERE role<>'member';
INSERT INTO public.mission_reports(project_id,author_id,title,body,status) VALUES
 ('00000000-0000-4000-8000-000000000110','00000000-0000-4000-8000-000000000102','draft fixture','synthetic','draft'),
 ('00000000-0000-4000-8000-000000000110','00000000-0000-4000-8000-000000000102','submitted fixture','synthetic','submitted'),
 ('00000000-0000-4000-8000-000000000110','00000000-0000-4000-8000-000000000102','reviewed fixture','synthetic','reviewed');
SET LOCAL ROLE anon;
DO $$ BEGIN
 IF (SELECT count(*) FROM public.projects)<>1 THEN RAISE EXCEPTION 'Visitor published-only failed'; END IF;
END $$;
RESET ROLE;
SET LOCAL ROLE authenticated;
DO $$
DECLARE uid uuid; r text; n integer;
BEGIN
 FOR r,uid,n IN SELECT * FROM (VALUES
 ('member','00000000-0000-4000-8000-000000000101'::uuid,0),
 ('ambassador','00000000-0000-4000-8000-000000000102'::uuid,3),
 ('coordinator','00000000-0000-4000-8000-000000000103'::uuid,2),
 ('administrator','00000000-0000-4000-8000-000000000104'::uuid,2),
 ('executive_management','00000000-0000-4000-8000-000000000105'::uuid,1)
 ) AS fixtures(role,id,expected)
 LOOP
  PERFORM set_config('request.jwt.claim.sub',uid::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',uid,'role','authenticated','aal','aal1')::text,true);
  IF (SELECT role FROM public.account_access) IS DISTINCT FROM r THEN RAISE EXCEPTION 'Self role read failed'; END IF;
  IF (SELECT count(*) FROM public.profiles)<>1 THEN RAISE EXCEPTION 'Own profile read failed'; END IF;
  IF EXISTS(SELECT 1 FROM public.mission_reports) OR EXISTS(SELECT 1 FROM public.project_assignments) THEN RAISE EXCEPTION 'AAL1 scope not denied for %',r; END IF;
  IF (SELECT count(*) FROM public.projects)<>1 THEN RAISE EXCEPTION 'AAL1 publication isolation failed for %',r; END IF;
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',uid,'role','authenticated','aal','aal2')::text,true);
  IF (SELECT count(*) FROM public.mission_reports)<>n THEN RAISE EXCEPTION 'AAL2 report scope failed for %',r; END IF;
 END LOOP;
END $$;
RESET ROLE;
SELECT 'DC05_MFA_SMOKE_PASS' AS result;
ROLLBACK;
