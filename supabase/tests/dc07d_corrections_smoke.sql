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

-- Legacy reviewed report with and without a historical independent review.
INSERT INTO public.mission_reports(id,project_id,author_id,title,body,status) VALUES
 ('00000000-0000-4000-8000-000000007024','00000000-0000-4000-8000-000000007010','00000000-0000-4000-8000-000000007002','Legacy reviewed','Historical','reviewed'),
 ('00000000-0000-4000-8000-000000007025','00000000-0000-4000-8000-000000007010','00000000-0000-4000-8000-000000007002','No review audit','Historical','reviewed'),
 ('00000000-0000-4000-8000-000000007026','00000000-0000-4000-8000-000000007010','00000000-0000-4000-8000-000000007002','Fresh approval','Synthetic','draft');
INSERT INTO public.report_transitions(report_id,project_id,actor_id,previous_status,next_status)
 VALUES('00000000-0000-4000-8000-000000007024','00000000-0000-4000-8000-000000007010','00000000-0000-4000-8000-000000007003','submitted','reviewed');
SET LOCAL ROLE authenticated;
DO $$
DECLARE amb uuid:='00000000-0000-4000-8000-000000007002'; coord uuid:='00000000-0000-4000-8000-000000007003'; adm uuid:='00000000-0000-4000-8000-000000007004'; exe uuid:='00000000-0000-4000-8000-000000007005'; outside_actor uuid:='00000000-0000-4000-8000-000000007006'; r uuid:='00000000-0000-4000-8000-000000007020';
BEGIN
 PERFORM set_config('request.jwt.claim.sub',amb::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',amb,'aal','aal2')::text,true);
 PERFORM public.dc07d_transition_report(r,'draft','submitted',0,NULL,NULL,NULL);
 BEGIN PERFORM public.dc07d_transition_report(r,'submitted','correction_requested',1,'self',NULL,NULL); RAISE EXCEPTION 'self correction accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 PERFORM set_config('request.jwt.claim.sub',coord::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',coord,'aal','aal1')::text,true);
 BEGIN PERFORM public.dc07d_transition_report(r,'submitted','correction_requested',1,'MFA missing',NULL,NULL); RAISE EXCEPTION 'AAL1 accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',coord,'aal','aal2')::text,true);
 BEGIN PERFORM public.dc07d_transition_report(r,'submitted','correction_requested',1,E'\t\n',NULL,NULL); RAISE EXCEPTION 'blank reason accepted'; EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 BEGIN PERFORM public.dc07d_transition_report(r,'submitted','correction_requested',1,repeat('a',1001),NULL,NULL); RAISE EXCEPTION 'long reason accepted'; EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 BEGIN PERFORM public.dc07d_transition_report(r,'submitted','rejected',1,'deny',NULL,NULL); RAISE EXCEPTION 'coordinator reject accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 PERFORM public.dc07d_transition_report(r,'submitted','correction_requested',1,'  Clarify facts  ',NULL,NULL);
 IF (SELECT decision_reason FROM public.mission_reports WHERE id=r)<>'Clarify facts' THEN RAISE EXCEPTION 'reason missing'; END IF;
 PERFORM set_config('request.jwt.claim.sub',outside_actor::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',outside_actor,'aal','aal2')::text,true);
 BEGIN PERFORM public.dc07d_transition_report(r,'correction_requested','submitted',2,NULL,'Wrong','Wrong'); RAISE EXCEPTION 'outside accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 IF EXISTS(SELECT 1 FROM public.report_transitions WHERE report_id=r) THEN RAISE EXCEPTION 'outside audit read'; END IF;
 PERFORM set_config('request.jwt.claim.sub',amb::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',amb,'aal','aal2')::text,true);
 BEGIN PERFORM public.dc07d_transition_report(r,'correction_requested','submitted',2,NULL,'DC07 report','Synthetic'); RAISE EXCEPTION 'unchanged accepted'; EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 BEGIN PERFORM public.dc07d_transition_report(r,'correction_requested','submitted',1,NULL,'Corrected','Changed'); RAISE EXCEPTION 'stale version accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN UPDATE public.mission_reports SET workflow_version=99 WHERE id=r; RAISE EXCEPTION 'direct version update allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 PERFORM public.dc07d_transition_report(r,'correction_requested','submitted',2,NULL,'Corrected','Changed');
 IF NOT EXISTS(SELECT 1 FROM public.report_transitions WHERE report_id=r AND version=3 AND prior_title='DC07 report' AND prior_body='Synthetic') THEN RAISE EXCEPTION 'prior version not preserved'; END IF;
 IF (SELECT decision_reason FROM public.mission_reports WHERE id=r) IS NOT NULL THEN RAISE EXCEPTION 'old reason persisted'; END IF;
 PERFORM set_config('request.jwt.claim.sub',coord::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',coord,'aal','aal2')::text,true);
 BEGIN PERFORM public.dc07_transition_report(r,'submitted','reviewed'); RAISE EXCEPTION 'legacy replay accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM public.dc07d_transition_report(r,'submitted','reviewed',1,NULL,NULL,NULL); RAISE EXCEPTION 'old form accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 PERFORM public.dc07d_transition_report(r,'submitted','reviewed',3,NULL,NULL,NULL);
 PERFORM set_config('request.jwt.claim.sub',exe::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',exe,'aal','aal2')::text,true);
 PERFORM public.dc07d_transition_report(r,'reviewed','correction_requested',4,'More detail',NULL,NULL);
 PERFORM set_config('request.jwt.claim.sub',amb::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',amb,'aal','aal2')::text,true);
 PERFORM public.dc07d_transition_report(r,'correction_requested','submitted',5,NULL,'Corrected twice','Changed twice');
 PERFORM set_config('request.jwt.claim.sub',exe::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',exe,'aal','aal2')::text,true);
 BEGIN PERFORM public.dc07d_transition_report(r,'submitted','approved',6,NULL,NULL,NULL); RAISE EXCEPTION 'old review accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 PERFORM set_config('request.jwt.claim.sub',coord::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',coord,'aal','aal2')::text,true);
 PERFORM public.dc07d_transition_report(r,'submitted','reviewed',6,NULL,NULL,NULL);
 PERFORM set_config('request.jwt.claim.sub',exe::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',exe,'aal','aal2')::text,true);
 BEGIN PERFORM public.dc07d_transition_report(r,'reviewed','rejected',4,'Stale decision',NULL,NULL); RAISE EXCEPTION 'stale decision accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM public.dc07d_transition_report(r,'reviewed','rejected',7,NULL,NULL,NULL); RAISE EXCEPTION 'reasonless rejection accepted'; EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 PERFORM public.dc07d_transition_report(r,'reviewed','rejected',7,'Final rejection',NULL,NULL);
 IF NOT EXISTS(SELECT 1 FROM public.mission_reports WHERE id=r AND status='rejected' AND workflow_version=8 AND decision_reason='Final rejection') THEN RAISE EXCEPTION 'rejection not persisted'; END IF;
 IF (SELECT count(*) FROM public.report_transitions WHERE report_id=r)<>8 THEN RAISE EXCEPTION 'audit count'; END IF;
 BEGIN PERFORM public.dc07d_transition_report(r,'rejected','approved',8,NULL,NULL,NULL); RAISE EXCEPTION 'terminal state reopened'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN INSERT INTO public.report_transitions(report_id,project_id,actor_id,previous_status,next_status) VALUES(r,'00000000-0000-4000-8000-000000007010',exe,'reviewed','approved'); RAISE EXCEPTION 'direct audit insert'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 PERFORM set_config('request.jwt.claim.sub',adm::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',adm,'aal','aal2')::text,true);
 IF (SELECT count(*) FROM public.report_transitions WHERE report_id=r)<>8 THEN RAISE EXCEPTION 'admin audit scope'; END IF;
 -- Historical compatibility and fail-closed approvals without review audit.
 PERFORM set_config('request.jwt.claim.sub',exe::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',exe,'aal','aal2')::text,true);
 PERFORM public.dc07_transition_report('00000000-0000-4000-8000-000000007024','reviewed','approved');
 BEGIN PERFORM public.dc07d_transition_report('00000000-0000-4000-8000-000000007025','reviewed','approved',0,NULL,NULL,NULL); RAISE EXCEPTION 'historical missing review accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 -- A newly corrected report can be approved only after its fresh independent review.
 r:='00000000-0000-4000-8000-000000007026';
 PERFORM set_config('request.jwt.claim.sub',amb::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',amb,'aal','aal2')::text,true);
 PERFORM public.dc07d_transition_report(r,'draft','submitted',0,NULL,NULL,NULL);
 PERFORM set_config('request.jwt.claim.sub',coord::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',coord,'aal','aal2')::text,true);
 PERFORM public.dc07d_transition_report(r,'submitted','correction_requested',1,'Clarify again',NULL,NULL);
 PERFORM set_config('request.jwt.claim.sub',amb::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',amb,'aal','aal2')::text,true);
 PERFORM public.dc07d_transition_report(r,'correction_requested','submitted',2,NULL,'Fresh corrected','Updated facts');
 PERFORM set_config('request.jwt.claim.sub',coord::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',coord,'aal','aal2')::text,true);
 PERFORM public.dc07d_transition_report(r,'submitted','reviewed',3,NULL,NULL,NULL);
 PERFORM set_config('request.jwt.claim.sub',exe::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',exe,'aal','aal2')::text,true);
 PERFORM public.dc07d_transition_report(r,'reviewed','approved',4,NULL,NULL,NULL);
 IF NOT EXISTS(SELECT 1 FROM public.mission_reports WHERE id=r AND status='approved' AND workflow_version=5) THEN RAISE EXCEPTION 'fresh approval failed'; END IF;
END $$;
RESET ROLE;
DO $$ BEGIN
 IF has_function_privilege('anon','public.dc07d_transition_report(uuid,text,text,integer,text,text,text)','EXECUTE') THEN RAISE EXCEPTION 'anonymous execute permission'; END IF;
 IF (SELECT count(*) FROM pg_tables WHERE schemaname='public' AND rowsecurity)<>19 OR (SELECT count(*) FROM pg_policies WHERE schemaname='public')<>28 THEN RAISE EXCEPTION 'RLS regression'; END IF;
END $$;
SELECT 'DC07D_CORRECTIONS_SMOKE_PASS' AS result;
ROLLBACK;
