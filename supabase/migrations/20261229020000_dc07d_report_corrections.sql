-- DC-07D: additive migration, isolated EDENLIFE Preview only.
-- Run in a single transaction. Preserve all old transitions and legacy forward actions.
DO $$ BEGIN
 IF (SELECT count(*) FROM pg_tables WHERE schemaname='public' AND rowsecurity)<>19
 OR (SELECT count(*) FROM pg_policies WHERE schemaname='public')<>28
 OR to_regprocedure('public.dc07_transition_report(uuid,text,text)') IS NULL
 OR position('aal2' in pg_get_functiondef('edenlife_private.active_role()'::regprocedure))=0
 THEN RAISE EXCEPTION 'DC-07 baseline missing'; END IF;
END $$;

ALTER TABLE public.mission_reports
 ADD COLUMN workflow_version integer NOT NULL DEFAULT 0 CHECK(workflow_version>=0),
 ADD COLUMN decision_reason text,
 ADD CONSTRAINT report_decision_reason_check CHECK ((status IN ('correction_requested','rejected') AND decision_reason IS NOT NULL AND char_length(btrim(decision_reason)) BETWEEN 1 AND 1000 AND decision_reason ~ '[^[:space:]]') OR (status NOT IN ('correction_requested','rejected') AND decision_reason IS NULL)),
 DROP CONSTRAINT mission_reports_status_check,
 ADD CONSTRAINT mission_reports_status_check CHECK(status IN ('draft','submitted','reviewed','approved','correction_requested','rejected'));

ALTER TABLE public.report_transitions
 ADD COLUMN version integer CHECK(version>0),
 ADD COLUMN reason text,
 ADD COLUMN prior_title text,
 ADD COLUMN prior_body text,
 DROP CONSTRAINT report_transitions_previous_status_check,
 DROP CONSTRAINT report_transitions_next_status_check,
 ADD CONSTRAINT report_transitions_previous_status_check CHECK(previous_status IN ('draft','submitted','reviewed','correction_requested')),
 ADD CONSTRAINT report_transitions_next_status_check CHECK(next_status IN ('submitted','reviewed','approved','correction_requested','rejected')),
 ADD CONSTRAINT report_transition_reason_check CHECK (
  (next_status IN ('correction_requested','rejected') AND reason IS NOT NULL AND char_length(btrim(reason)) BETWEEN 1 AND 1000 AND reason ~ '[^[:space:]]')
  OR (next_status NOT IN ('correction_requested','rejected') AND reason IS NULL)),
 ADD CONSTRAINT report_transition_snapshot_check CHECK (
  (previous_status='correction_requested' AND next_status='submitted' AND prior_title IS NOT NULL AND prior_body IS NOT NULL)
  OR (NOT (previous_status='correction_requested' AND next_status='submitted') AND prior_title IS NULL AND prior_body IS NULL));
CREATE UNIQUE INDEX report_transitions_version_idx ON public.report_transitions(report_id,version) WHERE version IS NOT NULL;

-- Maintain visibility for returned/rejected dossiers in the existing assigned scope.
ALTER POLICY reports_read_operational ON public.mission_reports USING (
 (SELECT edenlife_private.active_role()) IN ('coordinator','administrator')
 AND edenlife_private.assigned_project(project_id)
 AND status IN ('submitted','reviewed','approved','correction_requested','rejected'));
ALTER POLICY reports_read_governance ON public.mission_reports USING (
 (SELECT edenlife_private.active_role())='executive_management'
 AND edenlife_private.assigned_project(project_id)
 AND status IN ('reviewed','approved','correction_requested','rejected'));

-- The only mutation path for transitions. Corrected text and historical snapshot commit atomically.
CREATE FUNCTION public.dc07d_transition_report(
 p_report_id uuid,p_expected text,p_next text,p_version integer,
 p_reason text,p_title text,p_body text
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=auth.uid(); actor_role text; r public.mission_reports%ROWTYPE;
 independent_review boolean:=false; is_resubmission boolean; is_motivated boolean;
BEGIN
 actor_role:=edenlife_private.active_role();
 IF actor IS NULL OR actor_role IS NULL OR p_report_id IS NULL OR p_expected IS NULL OR p_next IS NULL OR p_version IS NULL
 THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 SELECT * INTO r FROM public.mission_reports WHERE id=p_report_id AND edenlife_private.assigned_project(project_id) FOR UPDATE;
 IF NOT FOUND OR NOT edenlife_private.assigned_project(r.project_id)
 OR r.status IS DISTINCT FROM p_expected OR r.workflow_version IS DISTINCT FROM p_version
 THEN RAISE EXCEPTION 'Not authorized or stale state' USING ERRCODE='42501'; END IF;

 -- A review must belong to the current version, never to a prior cycle.
 -- Historic DC-07 reviewed reports have an unversioned audit row only.
 IF r.status='reviewed' THEN
  IF r.workflow_version=0 THEN
   independent_review:=EXISTS(SELECT 1 FROM public.report_transitions t WHERE t.report_id=r.id AND t.next_status='reviewed' AND t.version IS NULL AND t.actor_id<>actor AND t.actor_id<>r.author_id)
    AND NOT EXISTS(SELECT 1 FROM public.report_transitions t WHERE t.report_id=r.id AND t.next_status='reviewed' AND t.version IS NULL AND t.actor_id=actor);
  ELSE
   independent_review:=EXISTS(SELECT 1 FROM public.report_transitions t WHERE t.report_id=r.id AND t.next_status='reviewed' AND t.version=r.workflow_version AND t.actor_id<>actor AND t.actor_id<>r.author_id);
  END IF;
 END IF;
 IF NOT COALESCE(
  (actor_role='ambassador' AND r.author_id=actor AND r.status IN ('draft','correction_requested') AND p_next='submitted') OR
  (actor_role='coordinator' AND r.author_id<>actor AND r.status='submitted' AND p_next IN ('reviewed','correction_requested')) OR
  (actor_role='executive_management' AND r.author_id<>actor AND r.status='reviewed' AND independent_review AND p_next IN ('approved','correction_requested','rejected')),false)
 THEN RAISE EXCEPTION 'Invalid transition' USING ERRCODE='42501'; END IF;

 is_resubmission:=r.status='correction_requested' AND p_next='submitted';
 is_motivated:=p_next IN ('correction_requested','rejected');
 IF is_motivated THEN
  IF p_reason IS NULL OR char_length(btrim(p_reason)) NOT BETWEEN 1 AND 1000 OR p_reason !~ '[^[:space:]]'
  THEN RAISE EXCEPTION 'Decision reason required' USING ERRCODE='22023'; END IF;
 ELSIF p_reason IS NOT NULL THEN
  RAISE EXCEPTION 'Unexpected reason' USING ERRCODE='22023';
 END IF;
 IF is_resubmission THEN
  IF p_title IS NULL OR p_body IS NULL OR char_length(btrim(p_title)) NOT BETWEEN 1 AND 160 OR char_length(btrim(p_body)) NOT BETWEEN 1 AND 10000
     OR p_title !~ '[^[:space:]]' OR p_body !~ '[^[:space:]]'
     OR (btrim(p_title)=r.title AND btrim(p_body)=r.body)
  THEN RAISE EXCEPTION 'Corrected text required' USING ERRCODE='22023'; END IF;
 ELSIF p_title IS NOT NULL OR p_body IS NOT NULL THEN
  RAISE EXCEPTION 'Unexpected report text' USING ERRCODE='22023';
 END IF;
 UPDATE public.mission_reports SET status=p_next,workflow_version=r.workflow_version+1,
  decision_reason=CASE WHEN is_motivated THEN btrim(p_reason) END,
  title=CASE WHEN is_resubmission THEN btrim(p_title) ELSE r.title END,
  body=CASE WHEN is_resubmission THEN btrim(p_body) ELSE r.body END WHERE id=r.id;
 INSERT INTO public.report_transitions(report_id,project_id,actor_id,previous_status,next_status,version,reason,prior_title,prior_body)
 VALUES(r.id,r.project_id,actor,r.status,p_next,r.workflow_version+1,
  CASE WHEN is_motivated THEN btrim(p_reason) END,
  CASE WHEN is_resubmission THEN r.title END,CASE WHEN is_resubmission THEN r.body END);
 RETURN r.id;
END $$;
REVOKE ALL ON FUNCTION public.dc07d_transition_report(uuid,text,text,integer,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.dc07d_transition_report(uuid,text,text,integer,text,text,text) TO authenticated;

-- Compatibility while the previous application remains deployed.
-- Legacy clients have no version field; never allow a legacy transition in a correction cycle.
CREATE OR REPLACE FUNCTION public.dc07_transition_report(p_report_id uuid,p_expected text,p_next text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r public.mission_reports%ROWTYPE;
BEGIN
 IF auth.uid() IS NULL OR edenlife_private.active_role() IS NULL THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 SELECT * INTO r FROM public.mission_reports WHERE id=p_report_id AND edenlife_private.assigned_project(project_id) FOR UPDATE;
 IF NOT FOUND OR p_expected NOT IN ('draft','submitted','reviewed') OR p_next NOT IN ('submitted','reviewed','approved')
 OR EXISTS(SELECT 1 FROM public.report_transitions t WHERE t.report_id=r.id AND t.next_status='correction_requested')
 THEN RAISE EXCEPTION 'Legacy transition unavailable' USING ERRCODE='42501'; END IF;
 RETURN public.dc07d_transition_report(p_report_id,p_expected,p_next,r.workflow_version,NULL,NULL,NULL);
END $$;
REVOKE ALL ON FUNCTION public.dc07_transition_report(uuid,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.dc07_transition_report(uuid,text,text) TO authenticated;
