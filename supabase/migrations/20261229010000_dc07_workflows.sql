-- DC-07: additive preview-only migration. Apply atomically after DC-05.
DO $$ BEGIN
 IF (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname='public' AND c.relkind='r' AND c.relrowsecurity) <> 17
 OR to_regprocedure('edenlife_private.active_role()') IS NULL
 OR position('aal2' in pg_get_functiondef('edenlife_private.active_role()'::regprocedure))=0 THEN
   RAISE EXCEPTION 'Expected DC-06 baseline missing';
 END IF;
END $$;

CREATE TABLE public.report_transitions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 report_id uuid NOT NULL REFERENCES public.mission_reports(id),
 project_id uuid NOT NULL REFERENCES public.projects(id),
 actor_id uuid NOT NULL REFERENCES public.profiles(id),
 previous_status text NOT NULL CHECK(previous_status IN ('draft','submitted','reviewed')),
 next_status text NOT NULL CHECK(next_status IN ('submitted','reviewed','approved')),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX report_transitions_scope_idx ON public.report_transitions(project_id, report_id);
ALTER TABLE public.report_transitions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.report_transitions FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.report_transitions TO authenticated;
-- Read follows the underlying report (including status and project scope).
CREATE POLICY transitions_read ON public.report_transitions FOR SELECT TO authenticated
 USING (EXISTS (SELECT 1 FROM public.mission_reports r WHERE r.id=report_id AND r.project_id=report_transitions.project_id));

CREATE FUNCTION public.dc07_transition_report(p_report_id uuid,p_expected text,p_next text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid := auth.uid(); actor_role text; r public.mission_reports%ROWTYPE;
BEGIN
 actor_role := edenlife_private.active_role();
 IF actor IS NULL OR actor_role IS NULL THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 SELECT * INTO r FROM public.mission_reports WHERE id=p_report_id FOR UPDATE;
 IF NOT FOUND OR NOT edenlife_private.assigned_project(r.project_id) OR r.status IS DISTINCT FROM p_expected THEN
   RAISE EXCEPTION 'Not authorized or stale state' USING ERRCODE='42501';
 END IF;
 IF NOT COALESCE(
   (actor_role='ambassador' AND r.author_id=actor AND r.status='draft' AND p_next='submitted') OR
   (actor_role='coordinator' AND r.author_id<>actor AND r.status='submitted' AND p_next='reviewed') OR
   (actor_role='executive_management' AND r.author_id<>actor AND r.status='reviewed' AND p_next='approved'
      AND EXISTS(SELECT 1 FROM public.report_transitions t WHERE t.report_id=r.id AND t.next_status='reviewed' AND t.actor_id<>actor)
      AND NOT EXISTS(SELECT 1 FROM public.report_transitions t WHERE t.report_id=r.id AND t.next_status='reviewed' AND t.actor_id=actor)), false) THEN
   RAISE EXCEPTION 'Invalid transition' USING ERRCODE='42501';
 END IF;
 UPDATE public.mission_reports SET status=p_next WHERE id=r.id;
 INSERT INTO public.report_transitions(report_id,project_id,actor_id,previous_status,next_status)
 VALUES(r.id,r.project_id,actor,r.status,p_next);
 RETURN r.id;
END $$;
REVOKE ALL ON FUNCTION public.dc07_transition_report(uuid,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.dc07_transition_report(uuid,text,text) TO authenticated;

CREATE TABLE public.governance_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 project_id uuid NOT NULL REFERENCES public.projects(id),
 target_id uuid NOT NULL REFERENCES public.profiles(id),
 requested_by uuid NOT NULL REFERENCES public.profiles(id),
 requested_role text NOT NULL CHECK(requested_role IN ('member','ambassador')),
 observed_role text NOT NULL CHECK(observed_role IN ('member','ambassador')),
 reason text NOT NULL CHECK(char_length(btrim(reason)) BETWEEN 1 AND 1000),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
 decided_by uuid REFERENCES public.profiles(id),
 decided_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK (target_id<>requested_by AND requested_role<>observed_role),
 CHECK ((status='pending' AND decided_by IS NULL AND decided_at IS NULL) OR
        (status<>'pending' AND decided_by IS NOT NULL AND decided_at IS NOT NULL AND decided_by<>requested_by AND decided_by<>target_id))
);
CREATE UNIQUE INDEX governance_pending_idx ON public.governance_requests(project_id,target_id) WHERE status='pending';
ALTER TABLE public.governance_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.governance_requests FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.governance_requests TO authenticated;
CREATE POLICY governance_scoped_read ON public.governance_requests FOR SELECT TO authenticated
 USING ((SELECT edenlife_private.active_role()) IN ('administrator','executive_management')
 AND edenlife_private.assigned_project(project_id));

-- Minimal directory: no email, phone, credentials, MFA secrets, or unrelated users.
CREATE FUNCTION public.dc07_scope_directory(p_project_id uuid)
RETURNS TABLE(user_id uuid,first_name text,last_name text,role text,status text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NOT COALESCE(edenlife_private.active_role() IN ('administrator','executive_management') AND edenlife_private.assigned_project(p_project_id),false) THEN
   RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501';
 END IF;
 RETURN QUERY SELECT a.user_id,p.first_name,p.last_name,a.role,p.status
 FROM public.project_assignments s JOIN public.account_access a ON a.user_id=s.user_id
 JOIN public.profiles p ON p.id=a.user_id WHERE s.project_id=p_project_id
 ORDER BY p.last_name,p.first_name,a.user_id LIMIT 100;
END $$;
REVOKE ALL ON FUNCTION public.dc07_scope_directory(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.dc07_scope_directory(uuid) TO authenticated;

-- A request is a recommendation only. Neither function updates account_access,
-- profiles, Auth users, or assignment rows; privileged execution stays manual.
CREATE FUNCTION public.dc07_request_access(p_project_id uuid,p_target_id uuid,p_role text,p_reason text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=auth.uid(); v_observed_role text; result uuid;
BEGIN
 IF NOT COALESCE(edenlife_private.active_role()='administrator' AND edenlife_private.assigned_project(p_project_id)
 AND actor<>p_target_id AND p_role IN ('member','ambassador') AND char_length(btrim(p_reason)) BETWEEN 1 AND 1000,false) THEN
   RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 SELECT a.role INTO v_observed_role FROM public.account_access a JOIN public.profiles p ON p.id=a.user_id
 JOIN public.project_assignments s ON s.user_id=a.user_id
 WHERE s.project_id=p_project_id AND a.user_id=p_target_id AND p.status='active';
 IF NOT COALESCE(v_observed_role IN ('member','ambassador') AND v_observed_role<>p_role,false) THEN
   RAISE EXCEPTION 'Target not eligible' USING ERRCODE='42501'; END IF;
 INSERT INTO public.governance_requests(project_id,target_id,requested_by,requested_role,observed_role,reason)
 VALUES(p_project_id,p_target_id,actor,p_role,v_observed_role,btrim(p_reason)) RETURNING id INTO result;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.dc07_request_access(uuid,uuid,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.dc07_request_access(uuid,uuid,text,text) TO authenticated;

CREATE FUNCTION public.dc07_decide_access(p_request_id uuid,p_decision text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=auth.uid(); r public.governance_requests%ROWTYPE;
BEGIN
 IF NOT COALESCE(edenlife_private.active_role()='executive_management' AND p_decision IN ('approved','rejected'),false) THEN
  RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 SELECT * INTO r FROM public.governance_requests WHERE id=p_request_id FOR UPDATE;
 IF NOT FOUND OR r.status<>'pending' OR actor=r.requested_by OR actor=r.target_id OR NOT edenlife_private.assigned_project(r.project_id) THEN
  RAISE EXCEPTION 'Not authorized or stale state' USING ERRCODE='42501'; END IF;
 IF p_decision='approved' AND NOT EXISTS(
 SELECT 1 FROM public.project_assignments s JOIN public.account_access a ON a.user_id=s.user_id JOIN public.profiles p ON p.id=a.user_id
 WHERE s.project_id=r.project_id AND s.user_id=r.target_id AND a.role=r.observed_role AND p.status='active') THEN
  RAISE EXCEPTION 'Target changed' USING ERRCODE='42501'; END IF;
 UPDATE public.governance_requests SET status=p_decision,decided_by=actor,decided_at=now() WHERE id=r.id;
 RETURN r.id;
END $$;
REVOKE ALL ON FUNCTION public.dc07_decide_access(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.dc07_decide_access(uuid,text) TO authenticated;
