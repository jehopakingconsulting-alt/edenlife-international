-- DC-08F local integration candidate. No real mandates, reports or grants seeded.
BEGIN;
DO $$ BEGIN IF to_regclass('public.dc08e_appointments') IS NULL THEN RAISE EXCEPTION 'DC-08E prerequisite missing'; END IF; END $$;
CREATE TABLE public.dc08f_monthly_reports (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), appointment_id uuid NOT NULL REFERENCES public.dc08e_appointments(id),
 period date NOT NULL CHECK(period BETWEEN DATE '2000-01-01' AND DATE '2100-12-01' AND extract(day FROM period)=1),
 due_at timestamptz NOT NULL,status text NOT NULL CHECK(status IN ('draft','submitted','received','correction_requested','approved','rejected')),
 version integer NOT NULL DEFAULT 0 CHECK(version>=0), revision integer NOT NULL DEFAULT 1 CHECK(revision>0),
 first_submitted_at timestamptz,submitted_at timestamptz,edit_until timestamptz,received_by uuid REFERENCES public.profiles(id),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),UNIQUE(appointment_id,period),
 CHECK((submitted_at IS NULL AND edit_until IS NULL AND first_submitted_at IS NULL) OR (submitted_at IS NOT NULL AND first_submitted_at IS NOT NULL AND edit_until=submitted_at+interval '24 hours'))
);
CREATE TABLE public.dc08f_revisions (
 report_id uuid NOT NULL REFERENCES public.dc08f_monthly_reports(id),revision integer NOT NULL,actor_id uuid NOT NULL REFERENCES public.profiles(id),
 title text NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 160 AND title~'[^[:space:]]'),
 body text NOT NULL CHECK(length(trim(body)) BETWEEN 1 AND 12000 AND body~'[^[:space:]]'),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),PRIMARY KEY(report_id,revision)
);
CREATE TABLE public.dc08f_events (
 report_id uuid NOT NULL REFERENCES public.dc08f_monthly_reports(id),version integer NOT NULL,actor_id uuid NOT NULL REFERENCES public.profiles(id),
 action text NOT NULL CHECK(action IN ('create','revise','submit','receive','return','approve','reject')),
 revision integer NOT NULL,reason text,created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(report_id,version),FOREIGN KEY(report_id,revision) REFERENCES public.dc08f_revisions(report_id,revision)
);
DO $$ DECLARE t text; BEGIN FOREACH t IN ARRAY ARRAY['dc08f_monthly_reports','dc08f_revisions','dc08f_events'] LOOP
 EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
 EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC,anon,authenticated',t);
 END LOOP; END $$;
CREATE FUNCTION edenlife_private.dc08f_active(p_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS(SELECT 1 FROM public.dc08e_appointments a WHERE a.id=p_id AND a.user_id=edenlife_private.dc08_actor()
 AND a.accepted_at IS NOT NULL AND a.revoked_at IS NULL AND a.starts_at<=statement_timestamp() AND a.ends_at>statement_timestamp() AND a.scope<>'commission')
$$;
CREATE FUNCTION edenlife_private.dc08f_due(p_country uuid,p_period date) RETURNS timestamptz LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT CASE WHEN p_country IS NULL THEN (((p_period+interval '1 month')::date+4+time '23:59:59') AT TIME ZONE 'UTC')
 ELSE (SELECT (((p_period+interval '1 month')::date+(c.due_day-1)+time '23:59:59') AT TIME ZONE c.timezone_name)
 FROM public.dc08d_calendars c WHERE c.country_id=p_country AND EXISTS(SELECT 1 FROM pg_timezone_names z WHERE z.name=c.timezone_name)) END
$$;
CREATE FUNCTION edenlife_private.dc08f_eligible(p_a public.dc08e_appointments,p_period date) RETURNS boolean LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT COALESCE(p_a.scope<>'commission' AND p_a.accepted_at IS NOT NULL AND p_period BETWEEN DATE '2000-01-01' AND DATE '2100-12-01'
 AND extract(day FROM p_period)=1 AND p_period::timestamp<=statement_timestamp() AT TIME ZONE COALESCE((SELECT timezone_name FROM public.dc08d_calendars WHERE country_id=p_a.country_id),'UTC')
 AND greatest(p_a.starts_at,p_a.accepted_at)<((p_period+interval '1 month') AT TIME ZONE COALESCE((SELECT timezone_name FROM public.dc08d_calendars WHERE country_id=p_a.country_id),'UTC'))
 AND least(p_a.ends_at,coalesce(p_a.revoked_at,p_a.ends_at))>(p_period::timestamp AT TIME ZONE COALESCE((SELECT timezone_name FROM public.dc08d_calendars WHERE country_id=p_a.country_id),'UTC'))
 AND edenlife_private.dc08f_due(p_a.country_id,p_period) IS NOT NULL,false)
$$;
CREATE FUNCTION edenlife_private.dc08f_supervisor(p_country uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT edenlife_private.dc08e_dg() OR edenlife_private.dc08e_has('international',NULL,NULL) OR
 (p_country IS NOT NULL AND (edenlife_private.dc08e_has('national',NULL,p_country) OR edenlife_private.dc08e_has('independent','DOSA',p_country)))
$$;
CREATE FUNCTION edenlife_private.dc08f_receiver() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT edenlife_private.dc08e_dg() OR edenlife_private.dc08e_has('international','CI',NULL)
$$;
CREATE FUNCTION public.dc08f_create(p_appointment uuid,p_period date,p_title text,p_body text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a public.dc08e_appointments%ROWTYPE; actor uuid; target uuid;
BEGIN
 PERFORM edenlife_private.dc08_lock();actor:=edenlife_private.dc08_actor();SELECT * INTO a FROM public.dc08e_appointments WHERE id=p_appointment;
 IF NOT FOUND OR NOT edenlife_private.dc08f_active(p_appointment) OR NOT edenlife_private.dc08f_eligible(a,p_period)
 THEN RAISE EXCEPTION 'Not authorized or period unavailable' USING ERRCODE='42501'; END IF;
 INSERT INTO public.dc08f_monthly_reports(appointment_id,period,due_at,status) VALUES(a.id,p_period,edenlife_private.dc08f_due(a.country_id,p_period),'draft') RETURNING id INTO target;
 INSERT INTO public.dc08f_revisions VALUES(target,1,actor,trim(p_title),trim(p_body),clock_timestamp());
 INSERT INTO public.dc08f_events(report_id,version,actor_id,action,revision) VALUES(target,0,actor,'create',1);
 RETURN target;
END $$;
CREATE FUNCTION public.dc08f_action(p_id uuid,p_version integer,p_action text,p_title text DEFAULT NULL,p_body text DEFAULT NULL,p_reason text DEFAULT NULL) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r public.dc08f_monthly_reports%ROWTYPE; a public.dc08e_appointments%ROWTYPE; actor uuid;t timestamptz; target text;rev integer;
BEGIN
 PERFORM edenlife_private.dc08_lock();actor:=edenlife_private.dc08_actor();t:=clock_timestamp();
 SELECT * INTO r FROM public.dc08f_monthly_reports WHERE id=p_id FOR UPDATE;
 IF NOT FOUND OR actor IS NULL OR r.version IS DISTINCT FROM p_version OR p_action IS NULL THEN RAISE EXCEPTION 'Invalid transition' USING ERRCODE='42501'; END IF;
 SELECT * INTO a FROM public.dc08e_appointments WHERE id=r.appointment_id;
 target:=r.status;rev:=r.revision;
 IF p_action IN ('revise','submit') THEN
  IF NOT edenlife_private.dc08f_active(a.id) OR p_reason IS NOT NULL THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
  IF p_action='revise' AND (r.status IN ('draft','correction_requested') OR (r.status='submitted' AND t<r.edit_until)) THEN
   rev:=rev+1;INSERT INTO public.dc08f_revisions VALUES(r.id,rev,actor,trim(p_title),trim(p_body),t);
  ELSIF p_action='submit' AND r.status IN ('draft','correction_requested') AND p_title IS NULL AND p_body IS NULL THEN
   target:='submitted';r.first_submitted_at:=coalesce(r.first_submitted_at,t);r.submitted_at:=t;r.edit_until:=t+interval '24 hours';r.received_by:=NULL;
  ELSE RAISE EXCEPTION 'Invalid transition' USING ERRCODE='42501'; END IF;
 ELSE
  IF actor=a.user_id OR r.edit_until IS NULL OR t<r.edit_until OR p_title IS NOT NULL OR p_body IS NOT NULL THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
  IF p_action='receive' AND r.status='submitted' AND edenlife_private.dc08f_receiver() AND (a.code NOT IN ('SDRH','DAFA','TR','DAC') OR edenlife_private.dc08e_dg()) AND p_reason IS NULL THEN target:='received';r.received_by:=actor;
  ELSIF p_action IN ('return','approve','reject') AND r.status='received' AND edenlife_private.dc08e_dg() THEN
   IF p_action IN ('return','reject') AND (p_reason IS NULL OR length(trim(p_reason)) NOT BETWEEN 1 AND 1000 OR p_reason !~ '[^[:space:]]') THEN RAISE EXCEPTION 'Reason required' USING ERRCODE='22023'; END IF;
   IF p_action='approve' AND p_reason IS NOT NULL THEN RAISE EXCEPTION 'Unexpected reason' USING ERRCODE='22023'; END IF;
   target:=CASE p_action WHEN 'return' THEN 'correction_requested' WHEN 'approve' THEN 'approved' ELSE 'rejected' END;
  ELSE RAISE EXCEPTION 'Invalid transition' USING ERRCODE='42501'; END IF;
 END IF;
 UPDATE public.dc08f_monthly_reports SET status=target,version=r.version+1,revision=rev,first_submitted_at=r.first_submitted_at,submitted_at=r.submitted_at,edit_until=r.edit_until,received_by=r.received_by WHERE id=r.id;
 INSERT INTO public.dc08f_events(report_id,version,actor_id,action,revision,reason) VALUES(r.id,r.version+1,actor,p_action,rev,trim(p_reason));
 RETURN r.version+1;
END $$;
-- Monthly obligations are derived from effective accepted mandates (not from submitted reports).
-- No national cross-country disclosure or exposure of draft text to supervisors.
CREATE FUNCTION public.dc08f_dashboard(p_period date) RETURNS TABLE(appointment_id uuid,scope text,code text,country_id uuid,country_name text,report_id uuid,status text,due_at timestamptz,late boolean,can_create boolean)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT a.id,a.scope,a.code,a.country_id,coalesce(c.name,'International'),CASE WHEN NOT edenlife_private.dc08f_active(a.id) AND (r.status='draft' OR (a.code IN ('SDRH','DAFA','TR','DAC') AND NOT edenlife_private.dc08e_dg())) THEN NULL ELSE r.id END,
 CASE WHEN r.status='draft' AND NOT edenlife_private.dc08f_active(a.id) THEN 'missing' ELSE coalesce(r.status,'missing') END,
 coalesce(r.due_at,edenlife_private.dc08f_due(a.country_id,p_period)),
 coalesce(r.first_submitted_at,statement_timestamp())>coalesce(r.due_at,edenlife_private.dc08f_due(a.country_id,p_period)),
 r.id IS NULL AND edenlife_private.dc08f_active(a.id)
 FROM public.dc08e_appointments a LEFT JOIN public.dc08_countries c ON c.id=a.country_id
 LEFT JOIN public.dc08f_monthly_reports r ON r.appointment_id=a.id AND r.period=p_period
 WHERE edenlife_private.dc08f_eligible(a,p_period) AND (edenlife_private.dc08f_active(a.id) OR edenlife_private.dc08f_supervisor(a.country_id))
 ORDER BY a.scope,a.code,a.country_id,a.id
$$;
CREATE FUNCTION public.dc08f_report(p_id uuid) RETURNS TABLE(id uuid,scope text,code text,period date,status text,version integer,revision integer,title text,body text,reason text,can_revise boolean,can_submit boolean,can_receive boolean,can_decide boolean)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT r.id,a.scope,a.code,r.period,r.status,r.version,r.revision,v.title,v.body,
 (SELECT e.reason FROM public.dc08f_events e WHERE e.report_id=r.id AND e.reason IS NOT NULL ORDER BY e.version DESC LIMIT 1),
 edenlife_private.dc08f_active(a.id) AND (r.status IN ('draft','correction_requested') OR (r.status='submitted' AND statement_timestamp()<r.edit_until)),
 edenlife_private.dc08f_active(a.id) AND r.status IN ('draft','correction_requested'),
 r.status='submitted' AND statement_timestamp()>=r.edit_until AND edenlife_private.dc08f_receiver() AND (a.code NOT IN ('SDRH','DAFA','TR','DAC') OR edenlife_private.dc08e_dg()) AND a.user_id<>edenlife_private.dc08_actor(),
 r.status='received' AND edenlife_private.dc08e_dg() AND a.user_id<>edenlife_private.dc08_actor()
 FROM public.dc08f_monthly_reports r JOIN public.dc08e_appointments a ON a.id=r.appointment_id JOIN public.dc08f_revisions v ON v.report_id=r.id AND v.revision=r.revision
 WHERE r.id=p_id AND (edenlife_private.dc08f_active(a.id) OR (r.status<>'draft' AND edenlife_private.dc08f_supervisor(a.country_id) AND (a.code NOT IN ('SDRH','DAFA','TR','DAC') OR edenlife_private.dc08e_dg())))
$$;
-- Adapter for the existing territorial report engine; no changes to its permission matrix.
CREATE FUNCTION public.dc08f_territorial_sources() RETURNS TABLE(id uuid,kind text,position_code text,unit_name text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT m.id,'mandate',s.position_code,u.name FROM public.dc08_mandates m JOIN public.dc08_slots s ON s.id=m.slot_id JOIN public.dc08_units u ON u.id=s.unit_id
 WHERE m.user_id=edenlife_private.dc08_actor() AND m.revoked_at IS NULL
 UNION ALL SELECT a.id,'ambassador','AMB',u.name FROM public.dc08_report_ambassadors a JOIN public.dc08_units u ON u.id=a.unit_id JOIN public.account_access aa ON aa.user_id=a.user_id
 WHERE a.user_id=edenlife_private.dc08_actor() AND a.revoked_at IS NULL AND aa.role='ambassador'
$$;
CREATE FUNCTION public.dc08f_territorial_feed(p_period date,p_limit integer DEFAULT 50,p_offset integer DEFAULT 0)
 RETURNS TABLE(id uuid,position_code text,unit_name text,status text,classification text,version integer,title text,body text,reason text,mandate_id uuid,ambassador_assignment_id uuid,can_revise boolean,can_submit boolean,can_review boolean,can_approve boolean,can_transmit boolean,can_acknowledge boolean,can_return boolean,can_reject boolean,can_addendum boolean)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT r.id,r.author_position,u.name,r.status,r.classification,r.workflow_version,
 CASE WHEN edenlife_private.dc08c_content_read(r.id) THEN v.title END,CASE WHEN edenlife_private.dc08c_content_read(r.id) THEN v.body END,
 CASE WHEN edenlife_private.dc08c_content_read(r.id) THEN (SELECT e.reason FROM public.dc08_report_events e WHERE e.report_id=r.id AND e.reason IS NOT NULL ORDER BY e.event_no DESC LIMIT 1) END,
 CASE WHEN edenlife_private.dc08c_author(r) THEN r.mandate_id END,CASE WHEN edenlife_private.dc08c_author(r) THEN r.ambassador_assignment_id END,
 edenlife_private.dc08c_author(r) AND edenlife_private.dc08c_window_open(r.status,r.edit_until,statement_timestamp()),
 edenlife_private.dc08c_author(r) AND r.status='draft',
 (r.author_id<>edenlife_private.dc08_actor() AND r.status='submitted' AND statement_timestamp()>=r.edit_until AND edenlife_private.dc08c_route_actor(r,false) IS NOT NULL),
 (r.author_id<>edenlife_private.dc08_actor() AND r.status='reviewed' AND statement_timestamp()>=r.edit_until AND edenlife_private.dc08c_route_actor(r,true) IS NOT NULL AND (r.classification<>'restricted' OR r.reviewed_by<>edenlife_private.dc08_actor())),
 (r.author_id<>edenlife_private.dc08_actor() AND r.status='approved' AND statement_timestamp()>=r.edit_until AND edenlife_private.dc08c_route_actor(r,true) IS NOT NULL),
 (r.author_id<>edenlife_private.dc08_actor() AND r.status='transmitted' AND tr.received_at IS NULL AND tr.sent_by<>edenlife_private.dc08_actor() AND
  ((tr.target_level='national' AND edenlife_private.dc08c_oversight(r.country_id,true,false)) OR EXISTS(SELECT 1 FROM public.dc08_mandates m JOIN public.dc08_slots s ON s.id=m.slot_id WHERE m.user_id=edenlife_private.dc08_actor() AND m.revoked_at IS NULL AND s.unit_id=tr.target_unit_id AND s.position_code IN ('CD','SDRH','CR','SR')))),
 (r.author_id<>edenlife_private.dc08_actor() AND r.status IN ('submitted','reviewed','approved','transmitted') AND statement_timestamp()>=r.edit_until AND edenlife_private.dc08c_route_actor(r,true) IS NOT NULL),
 (r.author_id<>edenlife_private.dc08_actor() AND r.status IN ('submitted','reviewed') AND statement_timestamp()>=r.edit_until AND edenlife_private.dc08c_route_actor(r,true) IS NOT NULL),
 (edenlife_private.dc08c_author(r) AND r.status='correction_requested' AND r.parent_report_id IS NULL AND NOT EXISTS(SELECT 1 FROM public.dc08_reports a WHERE a.parent_report_id=r.id))
 FROM public.dc08_reports r JOIN public.dc08_units u ON u.id=r.unit_id JOIN public.dc08_report_revisions v ON v.report_id=r.id AND v.revision=r.current_revision LEFT JOIN public.dc08_report_transmissions tr ON tr.report_id=r.id
 WHERE r.period=p_period AND edenlife_private.dc08c_scope_read(r) ORDER BY r.created_at DESC,r.id LIMIT least(greatest(coalesce(p_limit,50),1),100) OFFSET greatest(coalesce(p_offset,0),0)
$$;
DO $$ DECLARE f regprocedure; BEGIN FOR f IN SELECT p.oid::regprocedure FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname IN ('public','edenlife_private') AND left(p.proname,6)='dc08f_' LOOP
 EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC,anon,authenticated',f); END LOOP; END $$;
GRANT EXECUTE ON FUNCTION public.dc08f_create(uuid,date,text,text),public.dc08f_action(uuid,integer,text,text,text,text),public.dc08f_dashboard(date),public.dc08f_report(uuid),public.dc08f_territorial_sources(),public.dc08f_territorial_feed(date,integer,integer) TO authenticated;
COMMIT;
