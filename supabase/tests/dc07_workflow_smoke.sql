-- All fixtures rolled back. Execute only on independently verified preview.
BEGIN;
INSERT INTO auth.users(id,email,raw_user_meta_data) VALUES
 ('00000000-0000-4000-8000-000000007001','dc07-member@example.invalid','{}'),
 ('00000000-0000-4000-8000-000000007002','dc07-amb@example.invalid','{}'),
 ('00000000-0000-4000-8000-000000007003','dc07-coord@example.invalid','{}'),
 ('00000000-0000-4000-8000-000000007004','dc07-admin@example.invalid','{}'),
 ('00000000-0000-4000-8000-000000007005','dc07-exec@example.invalid','{}'),
 ('00000000-0000-4000-8000-000000007006','dc07-other@example.invalid','{}');
UPDATE public.account_access a SET role=v.role FROM (VALUES
 ('00000000-0000-4000-8000-000000007002'::uuid,'ambassador'),
 ('00000000-0000-4000-8000-000000007003'::uuid,'coordinator'),
 ('00000000-0000-4000-8000-000000007004'::uuid,'administrator'),
 ('00000000-0000-4000-8000-000000007005'::uuid,'executive_management'),
 ('00000000-0000-4000-8000-000000007006'::uuid,'ambassador')) v(id,role) WHERE a.user_id=v.id;
INSERT INTO public.projects(id,title,published) VALUES
 ('00000000-0000-4000-8000-000000007010','DC07 assigned',false),
 ('00000000-0000-4000-8000-000000007011','DC07 outside',false);
INSERT INTO public.project_assignments(user_id,project_id) SELECT id,'00000000-0000-4000-8000-000000007010'::uuid FROM auth.users WHERE id IN
 ('00000000-0000-4000-8000-000000007001','00000000-0000-4000-8000-000000007002','00000000-0000-4000-8000-000000007003','00000000-0000-4000-8000-000000007004','00000000-0000-4000-8000-000000007005');
INSERT INTO public.project_assignments VALUES ('00000000-0000-4000-8000-000000007006','00000000-0000-4000-8000-000000007011',now());
INSERT INTO public.mission_reports(id,project_id,author_id,title,body) VALUES
 ('00000000-0000-4000-8000-000000007020','00000000-0000-4000-8000-000000007010','00000000-0000-4000-8000-000000007002','DC07 report','Synthetic'),
 ('00000000-0000-4000-8000-000000007021','00000000-0000-4000-8000-000000007011','00000000-0000-4000-8000-000000007006','DC07 outside report','Synthetic');
INSERT INTO public.events(id,title,date,published,price,max_spots) VALUES
 ('00000000-0000-4000-8000-000000007030','DC07 free',current_date+1,true,0,null),
 ('00000000-0000-4000-8000-000000007031','DC07 paid',current_date+1,true,10,null),
 ('00000000-0000-4000-8000-000000007032','DC07 capacity',current_date+1,true,0,5);
INSERT INTO public.courses(id,title,published) VALUES
 ('00000000-0000-4000-8000-000000007033','DC07 public training',true),('00000000-0000-4000-8000-000000007034','DC07 private training',false);
SET LOCAL ROLE anon;
DO $$ BEGIN
 IF has_function_privilege('anon','public.dc07_transition_report(uuid,text,text)','EXECUTE') OR
 has_function_privilege('anon','public.dc07_scope_directory(uuid)','EXECUTE') OR
 has_function_privilege('anon','public.dc07_request_access(uuid,uuid,text,text)','EXECUTE') OR
 has_function_privilege('anon','public.dc07_decide_access(uuid,text)','EXECUTE') THEN RAISE EXCEPTION 'anonymous RPC privilege'; END IF;
END $$;
RESET ROLE;
SET LOCAL ROLE authenticated;
DO $$
DECLARE member uuid:='00000000-0000-4000-8000-000000007001'; amb uuid:='00000000-0000-4000-8000-000000007002'; coord uuid:='00000000-0000-4000-8000-000000007003'; adm uuid:='00000000-0000-4000-8000-000000007004'; execu uuid:='00000000-0000-4000-8000-000000007005';
 p uuid:='00000000-0000-4000-8000-000000007010'; outside_p uuid:='00000000-0000-4000-8000-000000007011'; report uuid:='00000000-0000-4000-8000-000000007020'; outside_report uuid:='00000000-0000-4000-8000-000000007021'; req uuid; denied boolean;
BEGIN
 -- Member: free event and published course; paid, limited, private and spoofed denied.
 PERFORM set_config('request.jwt.claim.sub',member::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',member,'aal','aal1')::text,true);
 INSERT INTO public.event_registrations(event_id,user_id) VALUES ('00000000-0000-4000-8000-000000007030',member);
 INSERT INTO public.enrollments(course_id,user_id) VALUES ('00000000-0000-4000-8000-000000007033',member);
 BEGIN INSERT INTO public.event_registrations(event_id,user_id) VALUES ('00000000-0000-4000-8000-000000007031',member); RAISE EXCEPTION 'paid accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN INSERT INTO public.event_registrations(event_id,user_id) VALUES ('00000000-0000-4000-8000-000000007032',member); RAISE EXCEPTION 'capacity accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN INSERT INTO public.enrollments(course_id,user_id) VALUES ('00000000-0000-4000-8000-000000007034',member); RAISE EXCEPTION 'private accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN INSERT INTO public.enrollments(course_id,user_id) VALUES ('00000000-0000-4000-8000-000000007033',amb); RAISE EXCEPTION 'spoof accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM public.dc07_transition_report(report,'draft','submitted'); RAISE EXCEPTION 'member transition accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM public.dc07_scope_directory(p); RAISE EXCEPTION 'member directory accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 -- MFA and project/author restrictions.
 PERFORM set_config('request.jwt.claim.sub',amb::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',amb,'aal','aal1')::text,true);
 BEGIN PERFORM public.dc07_transition_report(report,'draft','submitted'); RAISE EXCEPTION 'AAL1 accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',amb,'aal','aal2')::text,true);
 BEGIN PERFORM public.dc07_transition_report(outside_report,'draft','submitted'); RAISE EXCEPTION 'outside accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM public.dc07_transition_report(report,'draft','approved'); RAISE EXCEPTION 'skipped states'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 PERFORM public.dc07_transition_report(report,'draft','submitted');
 BEGIN PERFORM public.dc07_transition_report(report,'draft','submitted'); RAISE EXCEPTION 'stale accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN UPDATE public.mission_reports SET status='approved' WHERE id=report; RAISE EXCEPTION 'direct status write'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 -- Executive cannot approve before coordinator review.
 PERFORM set_config('request.jwt.claim.sub',execu::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',execu,'aal','aal2')::text,true);
 BEGIN PERFORM public.dc07_transition_report(report,'submitted','approved'); RAISE EXCEPTION 'premature approval'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 PERFORM set_config('request.jwt.claim.sub',coord::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',coord,'aal','aal2')::text,true);
 PERFORM public.dc07_transition_report(report,'submitted','reviewed');
 BEGIN PERFORM public.dc07_transition_report(report,'reviewed','approved'); RAISE EXCEPTION 'coordinator approval'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 PERFORM set_config('request.jwt.claim.sub',adm::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',adm,'aal','aal2')::text,true);
 IF (SELECT count(*) FROM public.dc07_scope_directory(p))<>5 THEN RAISE EXCEPTION 'directory scope'; END IF;
 BEGIN PERFORM public.dc07_scope_directory(outside_p); RAISE EXCEPTION 'directory outside'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM public.dc07_request_access(p,coord,'administrator','invalid'); RAISE EXCEPTION 'staff elevation'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM public.dc07_request_access(p,adm,'member','self'); RAISE EXCEPTION 'self request'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 req:=public.dc07_request_access(p,member,'ambassador','Synthetic recommendation');
 BEGIN PERFORM public.dc07_decide_access(req,'approved'); RAISE EXCEPTION 'admin self approval'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN UPDATE public.governance_requests SET status='approved' WHERE id=req; RAISE EXCEPTION 'direct request write'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 PERFORM set_config('request.jwt.claim.sub',execu::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',execu,'aal','aal2')::text,true);
 PERFORM public.dc07_transition_report(report,'reviewed','approved');
 IF (SELECT count(*) FROM public.report_transitions WHERE report_id=report)<>3 THEN RAISE EXCEPTION 'audit history missing'; END IF;
 PERFORM public.dc07_decide_access(req,'approved');
 BEGIN PERFORM public.dc07_decide_access(req,'rejected'); RAISE EXCEPTION 'repeat decision accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 IF (SELECT status FROM public.governance_requests WHERE id=req)<>'approved' THEN RAISE EXCEPTION 'approval missing'; END IF;
 IF (SELECT role FROM public.dc07_scope_directory(p) WHERE user_id=member)<>'member' THEN RAISE EXCEPTION 'unexpected privilege change'; END IF;
END $$;
RESET ROLE;
SELECT 'DC07_WORKFLOW_SMOKE_PASS' AS result;
ROLLBACK;
