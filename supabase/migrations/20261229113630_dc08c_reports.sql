-- DC-08C candidate; local only, additive after DC-08AB.
BEGIN;
DO $$ BEGIN
 IF to_regclass('public.dc08_mandates') IS NULL OR to_regprocedure('edenlife_private.dc08_actor()') IS NULL
 OR to_regprocedure('edenlife_private.dc08_lock()') IS NULL THEN RAISE EXCEPTION 'DC-08AB prerequisite missing'; END IF;
END $$;

-- Assignments and oversight are deliberately empty on install. No legacy app role automatically grants them.
CREATE TABLE public.dc08_report_ambassadors (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id),
 unit_id uuid NOT NULL, country_id uuid NOT NULL, level smallint NOT NULL,
 granted_at timestamptz NOT NULL DEFAULT clock_timestamp(), granted_by uuid NOT NULL REFERENCES public.profiles(id),
 revoked_at timestamptz, revoked_by uuid REFERENCES public.profiles(id), revoke_reason text,
 CHECK((revoked_at IS NULL)=(revoked_by IS NULL)),CHECK((revoked_at IS NULL)=(revoke_reason IS NULL)),
 FOREIGN KEY(unit_id,country_id,level) REFERENCES public.dc08_units(id,country_id,level)
);
CREATE UNIQUE INDEX dc08_amb_one_active ON public.dc08_report_ambassadors(user_id) WHERE revoked_at IS NULL;
CREATE TABLE public.dc08_report_oversight (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id),
 capability text NOT NULL CHECK(capability IN ('national_reader','national_reviewer','international_reader')),
 country_id uuid REFERENCES public.dc08_countries(id), can_read_restricted boolean NOT NULL DEFAULT false,
 granted_at timestamptz NOT NULL DEFAULT clock_timestamp(), revoked_at timestamptz,
 CHECK ((capability='international_reader' AND country_id IS NULL) OR (capability IN ('national_reader','national_reviewer') AND country_id IS NOT NULL))
);
CREATE UNIQUE INDEX dc08_oversight_active ON public.dc08_report_oversight(user_id,capability,country_id) NULLS NOT DISTINCT WHERE revoked_at IS NULL;

CREATE TABLE public.dc08_reports (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), author_id uuid NOT NULL REFERENCES public.profiles(id),
 mandate_id uuid REFERENCES public.dc08_mandates(id), ambassador_assignment_id uuid REFERENCES public.dc08_report_ambassadors(id),
 unit_id uuid NOT NULL, country_id uuid NOT NULL, level smallint NOT NULL,
 author_position text NOT NULL, period date NOT NULL CHECK(period BETWEEN DATE '2000-01-01' AND DATE '2100-12-01' AND extract(day FROM period)=1),
 parent_report_id uuid REFERENCES public.dc08_reports(id),
 classification text NOT NULL CHECK(classification IN ('internal','restricted')),
 status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','submitted','reviewed','approved','transmitted','correction_requested','rejected')),
 workflow_version integer NOT NULL DEFAULT 0 CHECK(workflow_version>=0),
 current_revision integer NOT NULL DEFAULT 1 CHECK(current_revision>0),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(), submitted_at timestamptz, edit_until timestamptz,
 reviewed_by uuid REFERENCES public.profiles(id), approved_by uuid REFERENCES public.profiles(id),
 FOREIGN KEY(unit_id,country_id,level) REFERENCES public.dc08_units(id,country_id,level),
 CHECK((mandate_id IS NOT NULL) <> (ambassador_assignment_id IS NOT NULL)),
 CHECK((status='draft' AND submitted_at IS NULL AND edit_until IS NULL) OR
 (status<>'draft' AND submitted_at IS NOT NULL AND edit_until IS NOT NULL AND edit_until=submitted_at+interval '24 hours')),
 CHECK(reviewed_by IS NULL OR reviewed_by<>author_id), CHECK(approved_by IS NULL OR approved_by<>author_id)
);
CREATE UNIQUE INDEX dc08_report_monthly_mandate ON public.dc08_reports(mandate_id,period) WHERE parent_report_id IS NULL AND mandate_id IS NOT NULL;
CREATE UNIQUE INDEX dc08_report_monthly_amb ON public.dc08_reports(ambassador_assignment_id,period) WHERE parent_report_id IS NULL AND ambassador_assignment_id IS NOT NULL;
CREATE UNIQUE INDEX dc08_report_addendum_once ON public.dc08_reports(parent_report_id) WHERE parent_report_id IS NOT NULL;
CREATE INDEX dc08_reports_scope_idx ON public.dc08_reports(country_id,unit_id,period,status);
CREATE INDEX dc08_reports_author_idx ON public.dc08_reports(author_id);
CREATE TABLE public.dc08_report_revisions (
 report_id uuid NOT NULL REFERENCES public.dc08_reports(id), revision integer NOT NULL CHECK(revision>0),
 title text NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 160 AND title ~ '[^[:space:]]'),
 body text NOT NULL CHECK(length(trim(body)) BETWEEN 1 AND 20000 AND body ~ '[^[:space:]]'),
 actor_id uuid NOT NULL REFERENCES public.profiles(id), created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(report_id,revision)
);
CREATE TABLE public.dc08_report_events (
 report_id uuid NOT NULL REFERENCES public.dc08_reports(id), event_no integer NOT NULL CHECK(event_no>=0),
 actor_id uuid NOT NULL REFERENCES public.profiles(id), actor_position text NOT NULL,
 action text NOT NULL CHECK(action IN ('create','revise','submit','review','approve','transmit','acknowledge','request_addendum','reject')),
 prior_status text, next_status text NOT NULL, revision integer NOT NULL CHECK(revision>0),
 reason text CHECK(reason IS NULL OR (length(trim(reason)) BETWEEN 1 AND 1000 AND reason ~ '[^[:space:]]')),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(report_id,event_no),
 FOREIGN KEY(report_id,revision) REFERENCES public.dc08_report_revisions(report_id,revision)
);
CREATE TABLE public.dc08_report_transmissions (
 report_id uuid PRIMARY KEY REFERENCES public.dc08_reports(id),
 country_id uuid NOT NULL REFERENCES public.dc08_countries(id), target_unit_id uuid REFERENCES public.dc08_units(id),
 target_level text NOT NULL CHECK(target_level IN ('national','territorial')),
 sent_by uuid NOT NULL REFERENCES public.profiles(id), sent_at timestamptz NOT NULL,
 received_by uuid REFERENCES public.profiles(id), received_at timestamptz,
 CHECK((target_level='national' AND target_unit_id IS NULL) OR (target_level='territorial' AND target_unit_id IS NOT NULL)),
 CHECK((received_by IS NULL)=(received_at IS NULL)), CHECK(received_by IS NULL OR received_by<>sent_by),
 CHECK(received_at IS NULL OR received_at>=sent_at)
);
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['dc08_report_ambassadors','dc08_report_oversight','dc08_reports','dc08_report_revisions','dc08_report_events','dc08_report_transmissions'] LOOP
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated',t);
 END LOOP;
END $$;
GRANT SELECT ON public.dc08_report_ambassadors,public.dc08_reports,public.dc08_report_revisions,public.dc08_report_events,public.dc08_report_transmissions TO authenticated;

CREATE POLICY dc08c_amb_assignment_read ON public.dc08_report_ambassadors FOR SELECT TO authenticated USING(
 (revoked_at IS NULL AND user_id=edenlife_private.dc08_actor() AND edenlife_private.active_role()='ambassador')
 OR edenlife_private.dc08_authority(country_id) IS NOT NULL
);

-- Managerial assignment does not grant a legacy ambassador role or any national/CA authority.
CREATE FUNCTION public.dc08c_assign_ambassador(p_user uuid,p_unit uuid) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid; u public.dc08_units%ROWTYPE; target uuid;
BEGIN
 PERFORM edenlife_private.dc08_lock(); actor:=edenlife_private.dc08_actor();
 SELECT * INTO u FROM public.dc08_units WHERE id=p_unit;
 IF actor IS NULL OR p_user IS NULL OR p_user=actor OR u.id IS NULL OR edenlife_private.dc08_authority(u.country_id) IS NULL
 OR NOT EXISTS(SELECT 1 FROM public.profiles p JOIN auth.users au ON au.id=p.id JOIN public.account_access a ON a.user_id=p.id
 WHERE p.id=p_user AND p.status='active' AND au.email_confirmed_at IS NOT NULL AND a.role='ambassador')
 THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 INSERT INTO public.dc08_report_ambassadors(user_id,unit_id,country_id,level,granted_by)
 VALUES(p_user,u.id,u.country_id,u.level,actor) RETURNING id INTO target;
 RETURN target;
END $$;
CREATE FUNCTION public.dc08c_revoke_ambassador(p_assignment uuid,p_reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid; a public.dc08_report_ambassadors%ROWTYPE;
BEGIN
 PERFORM edenlife_private.dc08_lock(); actor:=edenlife_private.dc08_actor();
 SELECT * INTO a FROM public.dc08_report_ambassadors WHERE id=p_assignment AND revoked_at IS NULL;
 IF NOT FOUND OR actor IS NULL OR a.user_id=actor OR edenlife_private.dc08_authority(a.country_id) IS NULL
 OR p_reason IS NULL OR length(trim(p_reason)) NOT BETWEEN 1 AND 1000 OR p_reason !~ '[^[:space:]]'
 THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 UPDATE public.dc08_report_ambassadors SET revoked_at=clock_timestamp(),revoked_by=actor,revoke_reason=trim(p_reason) WHERE id=a.id;
END $$;

-- Verify active identity and explicit author assignment on every operation. Revocation closes old JWT access.
CREATE FUNCTION edenlife_private.dc08c_author(p_r public.dc08_reports) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT COALESCE(p_r.author_id=edenlife_private.dc08_actor() AND (
 EXISTS(SELECT 1 FROM public.dc08_mandates m JOIN public.dc08_slots s ON s.id=m.slot_id
 WHERE m.id=p_r.mandate_id AND m.user_id=p_r.author_id AND m.revoked_at IS NULL AND s.unit_id=p_r.unit_id AND s.position_code=p_r.author_position)
 OR EXISTS(SELECT 1 FROM public.dc08_report_ambassadors a JOIN public.account_access aa ON aa.user_id=a.user_id
 WHERE a.id=p_r.ambassador_assignment_id AND a.user_id=p_r.author_id AND a.revoked_at IS NULL AND a.unit_id=p_r.unit_id AND aa.role='ambassador')),false)
$$;

-- Explicit routing: regular post checked by secretariat then coordinator; secretariat's own report by coordinator;
-- coordinator's own report escalates to parent. Department coordinator escalates to national reviewer.
-- Ambassadors follow the unit to which their reporting assignment was explicitly granted.
CREATE FUNCTION edenlife_private.dc08c_route(p_r public.dc08_reports)
 RETURNS TABLE(check_unit uuid,approval_unit uuid,check_code text,approval_code text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT
 CASE WHEN p_r.author_position IN ('CD','CR','ALS') THEN u.parent_id ELSE u.id END,
 CASE WHEN p_r.author_position IN ('CD','CR','ALS') OR (p_r.classification='restricted' AND p_r.author_position IN ('SDRH','SR','SS')) THEN u.parent_id ELSE u.id END,
 CASE WHEN p_r.author_position='CD' THEN 'NATIONAL'
 WHEN p_r.author_position='CR' THEN 'SDRH' WHEN p_r.author_position='ALS' THEN 'SR'
 WHEN p_r.author_position='SDRH' THEN 'CD' WHEN p_r.author_position='SR' THEN 'CR' WHEN p_r.author_position='SS' THEN 'ALS'
 WHEN p_r.level=1 THEN 'SDRH' WHEN p_r.level=2 THEN 'SR' ELSE 'SS' END,
 CASE WHEN p_r.author_position='CD' OR (p_r.author_position='SDRH' AND p_r.classification='restricted') THEN 'NATIONAL'
 WHEN p_r.author_position='SR' AND p_r.classification='restricted' THEN 'CD'
 WHEN p_r.author_position='SS' AND p_r.classification='restricted' THEN 'CR'
 WHEN p_r.author_position='CR' THEN 'CD' WHEN p_r.author_position='ALS' THEN 'CR'
 WHEN p_r.level=1 THEN 'CD' WHEN p_r.level=2 THEN 'CR' ELSE 'ALS' END
 FROM public.dc08_units u WHERE u.id=p_r.unit_id
$$;
CREATE FUNCTION edenlife_private.dc08c_oversight(p_country uuid,p_review boolean,p_restricted boolean) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS(SELECT 1 FROM public.dc08_report_oversight o
 WHERE o.user_id=edenlife_private.dc08_actor() AND o.revoked_at IS NULL
 AND (CASE WHEN p_review THEN o.capability='national_reviewer' AND o.country_id=p_country
 ELSE (o.capability='international_reader' OR o.country_id=p_country) END)
 AND (NOT p_restricted OR o.can_read_restricted))
$$;
CREATE FUNCTION edenlife_private.dc08c_route_actor(p_r public.dc08_reports,p_approve boolean) RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT CASE WHEN (CASE WHEN p_approve THEN z.approval_code ELSE z.check_code END)='NATIONAL'
 THEN CASE WHEN edenlife_private.dc08c_oversight(p_r.country_id,true,p_r.classification='restricted') THEN 'NATIONAL' END
 ELSE (SELECT s.position_code FROM public.dc08_mandates m JOIN public.dc08_slots s ON s.id=m.slot_id
 WHERE m.user_id=edenlife_private.dc08_actor() AND m.revoked_at IS NULL AND s.unit_id=(CASE WHEN p_approve THEN z.approval_unit ELSE z.check_unit END) AND s.position_code=(CASE WHEN p_approve THEN z.approval_code ELSE z.check_code END) LIMIT 1) END
 FROM edenlife_private.dc08c_route(p_r) z
$$;
CREATE FUNCTION edenlife_private.dc08c_scope_read(p_r public.dc08_reports) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 WITH RECURSIVE ancestors AS (
 SELECT u.id,u.parent_id FROM public.dc08_units u WHERE u.id=p_r.unit_id
 UNION ALL SELECT u.id,u.parent_id FROM public.dc08_units u JOIN ancestors a ON a.parent_id=u.id
 )
 SELECT COALESCE(edenlife_private.dc08c_author(p_r) OR
 (p_r.status<>'draft' AND edenlife_private.dc08_actor() IS NOT NULL AND (
 edenlife_private.dc08_authority(NULL,true) IS NOT NULL OR edenlife_private.dc08c_oversight(p_r.country_id,false,false)
 OR EXISTS(SELECT 1 FROM public.dc08_mandates m JOIN public.dc08_slots s ON s.id=m.slot_id JOIN ancestors a ON a.id=s.unit_id
 WHERE m.user_id=edenlife_private.dc08_actor() AND m.revoked_at IS NULL AND s.position_code IN ('CD','SDRH','CR','SR','ALS','SS'))
 )),false)
$$;
CREATE FUNCTION edenlife_private.dc08c_content_read(p_report uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT COALESCE((SELECT edenlife_private.dc08c_scope_read(r) AND (
 r.classification='internal' OR edenlife_private.dc08c_author(r)
 OR edenlife_private.dc08_authority(NULL,true) IS NOT NULL
 OR edenlife_private.dc08c_oversight(r.country_id,false,true)
 OR edenlife_private.dc08c_route_actor(r,false) IS NOT NULL OR edenlife_private.dc08c_route_actor(r,true) IS NOT NULL)
 FROM public.dc08_reports r WHERE r.id=p_report),false)
$$;
CREATE POLICY dc08c_read_headers ON public.dc08_reports FOR SELECT TO authenticated USING(edenlife_private.dc08c_scope_read(dc08_reports));
CREATE POLICY dc08c_read_revisions ON public.dc08_report_revisions FOR SELECT TO authenticated USING(edenlife_private.dc08c_content_read(report_id));
CREATE POLICY dc08c_read_events ON public.dc08_report_events FOR SELECT TO authenticated USING(edenlife_private.dc08c_content_read(report_id));
CREATE FUNCTION edenlife_private.dc08c_header_read(p_report uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT COALESCE((SELECT edenlife_private.dc08c_scope_read(r) FROM public.dc08_reports r WHERE r.id=p_report),false)
$$;
CREATE POLICY dc08c_read_transmissions ON public.dc08_report_transmissions FOR SELECT TO authenticated USING(edenlife_private.dc08c_header_read(report_id));

-- A single write entry for new reports and separate linked addenda; source assignment cannot be spoofed.
CREATE FUNCTION public.dc08c_create_report(p_mandate uuid,p_ambassador_assignment uuid,p_period date,p_title text,p_body text,p_classification text DEFAULT 'internal',p_parent uuid DEFAULT NULL)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid; r public.dc08_reports%ROWTYPE; parent public.dc08_reports%ROWTYPE; target uuid; t timestamptz;
BEGIN
 PERFORM edenlife_private.dc08_lock(); actor:=edenlife_private.dc08_actor(); t:=clock_timestamp();
 IF actor IS NULL OR (p_mandate IS NULL)=(p_ambassador_assignment IS NULL)
 OR p_period IS NULL OR p_period NOT BETWEEN DATE '2000-01-01' AND DATE '2100-12-01' OR extract(day FROM p_period)<>1
 OR p_classification IS NULL OR p_classification NOT IN ('internal','restricted')
 THEN RAISE EXCEPTION 'Not authorized or invalid source' USING ERRCODE='42501'; END IF;
 r.author_id:=actor;r.mandate_id:=p_mandate;r.ambassador_assignment_id:=p_ambassador_assignment;r.period:=p_period;
 IF p_mandate IS NOT NULL THEN
  SELECT s.unit_id,s.country_id,s.level,s.position_code INTO r.unit_id,r.country_id,r.level,r.author_position
  FROM public.dc08_mandates m JOIN public.dc08_slots s ON s.id=m.slot_id WHERE m.id=p_mandate AND m.user_id=actor AND m.revoked_at IS NULL;
 ELSE
  SELECT a.unit_id,a.country_id,a.level,'AMB' INTO r.unit_id,r.country_id,r.level,r.author_position
  FROM public.dc08_report_ambassadors a JOIN public.account_access aa ON aa.user_id=a.user_id WHERE a.id=p_ambassador_assignment AND a.user_id=actor AND a.revoked_at IS NULL AND aa.role='ambassador';
 END IF;
 IF r.unit_id IS NULL THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 r.classification:=CASE WHEN r.author_position IN ('SDRH','RAFA','TR') THEN 'restricted' ELSE p_classification END;
 IF p_parent IS NOT NULL THEN
  SELECT * INTO parent FROM public.dc08_reports WHERE id=p_parent FOR UPDATE;
  IF NOT FOUND OR parent.status IS DISTINCT FROM 'correction_requested' OR NOT edenlife_private.dc08c_author(parent)
  OR parent.mandate_id IS DISTINCT FROM p_mandate OR parent.ambassador_assignment_id IS DISTINCT FROM p_ambassador_assignment OR parent.period<>p_period
  THEN RAISE EXCEPTION 'Addendum not authorized' USING ERRCODE='42501'; END IF;
  IF parent.classification='restricted' THEN r.classification:='restricted'; END IF;
 END IF;
 INSERT INTO public.dc08_reports(author_id,mandate_id,ambassador_assignment_id,unit_id,country_id,level,author_position,period,parent_report_id,classification,created_at)
 VALUES(actor,p_mandate,p_ambassador_assignment,r.unit_id,r.country_id,r.level,r.author_position,p_period,p_parent,r.classification,t) RETURNING id INTO target;
 INSERT INTO public.dc08_report_revisions(report_id,revision,title,body,actor_id,created_at) VALUES(target,1,trim(p_title),trim(p_body),actor,t);
 INSERT INTO public.dc08_report_events(report_id,event_no,actor_id,actor_position,action,next_status,revision,created_at) VALUES(target,0,actor,r.author_position,'create','draft',1,t);
 RETURN target;
END $$;

CREATE FUNCTION edenlife_private.dc08c_window_open(p_status text,p_deadline timestamptz,p_at timestamptz) RETURNS boolean
 LANGUAGE sql IMMUTABLE SET search_path='' AS $$
 SELECT COALESCE(p_status='draft' OR (p_status='submitted' AND p_at<p_deadline),false)
$$;

-- All revision and state transitions use the same serialized governance lock plus row lock.
-- Clock checked AFTER locks; timestamps are server-controlled and never reset.
CREATE FUNCTION public.dc08c_report_action(p_report uuid,p_expected_version integer,p_action text,p_title text DEFAULT NULL,p_body text DEFAULT NULL,p_reason text DEFAULT NULL)
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid; r public.dc08_reports%ROWTYPE; t timestamptz; actor_pos text; next_state text; rev integer; review_actor uuid; approve_actor uuid; submitted timestamptz; deadline timestamptz; tr public.dc08_report_transmissions%ROWTYPE; dest uuid;
BEGIN
 PERFORM edenlife_private.dc08_lock(); actor:=edenlife_private.dc08_actor();
 IF actor IS NULL OR p_report IS NULL OR p_expected_version IS NULL OR p_action IS NULL THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 SELECT * INTO r FROM public.dc08_reports WHERE id=p_report FOR UPDATE;
 IF NOT FOUND OR r.workflow_version<>p_expected_version THEN RAISE EXCEPTION 'Not authorized or stale state' USING ERRCODE='42501'; END IF;
 t:=clock_timestamp(); next_state:=r.status; rev:=r.current_revision; review_actor:=r.reviewed_by; approve_actor:=r.approved_by;submitted:=r.submitted_at;deadline:=r.edit_until;
 IF p_action='revise' THEN
  IF NOT edenlife_private.dc08c_author(r) OR NOT edenlife_private.dc08c_window_open(r.status,r.edit_until,t) OR p_title IS NULL OR p_body IS NULL OR p_reason IS NOT NULL
  THEN RAISE EXCEPTION 'Revision not authorized' USING ERRCODE='42501'; END IF;
  actor_pos:=r.author_position;rev:=rev+1;
  INSERT INTO public.dc08_report_revisions(report_id,revision,title,body,actor_id,created_at) VALUES(r.id,rev,trim(p_title),trim(p_body),actor,t);
 ELSIF p_action='submit' THEN
  IF NOT edenlife_private.dc08c_author(r) OR r.status<>'draft' OR p_title IS NOT NULL OR p_body IS NOT NULL OR p_reason IS NOT NULL
  THEN RAISE EXCEPTION 'Submission not authorized' USING ERRCODE='42501'; END IF;
  actor_pos:=r.author_position;next_state:='submitted';submitted:=t;deadline:=t+interval '24 hours';
 ELSE
  IF r.author_id=actor OR r.status='draft' OR r.edit_until IS NULL OR t<r.edit_until OR p_title IS NOT NULL OR p_body IS NOT NULL
  THEN RAISE EXCEPTION 'Review not authorized' USING ERRCODE='42501'; END IF;
  IF p_action IN ('request_addendum','reject') THEN
   IF p_reason IS NULL OR char_length(trim(p_reason)) NOT BETWEEN 1 AND 1000 OR p_reason !~ '[^[:space:]]' THEN RAISE EXCEPTION 'Reason required' USING ERRCODE='22023'; END IF;
  ELSIF p_reason IS NOT NULL THEN RAISE EXCEPTION 'Unexpected reason' USING ERRCODE='22023'; END IF;
  IF p_action='acknowledge' THEN
   SELECT * INTO tr FROM public.dc08_report_transmissions WHERE report_id=r.id FOR UPDATE;
   IF NOT FOUND OR r.status<>'transmitted' OR tr.received_at IS NOT NULL OR tr.sent_by=actor
   THEN RAISE EXCEPTION 'Receipt not authorized' USING ERRCODE='42501'; END IF;
   IF tr.target_level='national' THEN
    IF edenlife_private.dc08c_oversight(r.country_id,true,false) THEN actor_pos:='NATIONAL'; END IF;
   ELSE
    SELECT s.position_code INTO actor_pos FROM public.dc08_mandates m JOIN public.dc08_slots s ON s.id=m.slot_id
    WHERE m.user_id=actor AND m.revoked_at IS NULL AND s.unit_id=tr.target_unit_id AND s.position_code IN ('CD','SDRH','CR','SR') ORDER BY s.position_code LIMIT 1;
   END IF;
   IF actor_pos IS NULL OR NOT edenlife_private.dc08c_scope_read(r) THEN RAISE EXCEPTION 'Receipt not authorized' USING ERRCODE='42501'; END IF;
  ELSE
   actor_pos:=edenlife_private.dc08c_route_actor(r,p_action<>'review');
  END IF;
  IF actor_pos IS NULL THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
  CASE p_action
   WHEN 'review' THEN
    IF r.status<>'submitted' THEN RAISE EXCEPTION 'Invalid transition' USING ERRCODE='42501'; END IF;
    next_state:='reviewed';review_actor:=actor;
   WHEN 'approve' THEN
    IF r.status<>'reviewed' OR review_actor IS NULL OR (r.classification='restricted' AND review_actor=actor)
    THEN RAISE EXCEPTION 'Independent review required' USING ERRCODE='42501'; END IF;
    next_state:='approved';approve_actor:=actor;
   WHEN 'transmit' THEN
    IF r.status<>'approved' OR approve_actor IS NULL THEN RAISE EXCEPTION 'Invalid transition' USING ERRCODE='42501'; END IF;
    next_state:='transmitted';
    SELECT parent_id INTO dest FROM public.dc08_units WHERE id=r.unit_id;
    INSERT INTO public.dc08_report_transmissions(report_id,country_id,target_unit_id,target_level,sent_by,sent_at)
    VALUES(r.id,r.country_id,dest,CASE WHEN r.level=1 THEN 'national' ELSE 'territorial' END,actor,t);
   WHEN 'acknowledge' THEN
    UPDATE public.dc08_report_transmissions SET received_by=actor,received_at=t WHERE report_id=r.id;
   WHEN 'request_addendum' THEN
    IF r.status NOT IN ('submitted','reviewed','approved','transmitted') THEN RAISE EXCEPTION 'Invalid transition' USING ERRCODE='42501'; END IF;
    next_state:='correction_requested';
   WHEN 'reject' THEN
    IF r.status NOT IN ('submitted','reviewed') THEN RAISE EXCEPTION 'Invalid transition' USING ERRCODE='42501'; END IF;
    next_state:='rejected';
   ELSE RAISE EXCEPTION 'Invalid action' USING ERRCODE='42501';
  END CASE;
 END IF;
 UPDATE public.dc08_reports SET status=next_state,workflow_version=r.workflow_version+1,current_revision=rev,submitted_at=submitted,edit_until=deadline,reviewed_by=review_actor,approved_by=approve_actor WHERE id=r.id;
 INSERT INTO public.dc08_report_events(report_id,event_no,actor_id,actor_position,action,prior_status,next_status,revision,reason,created_at)
 VALUES(r.id,r.workflow_version+1,actor,actor_pos,p_action,r.status,next_state,rev,trim(p_reason),t);
 RETURN r.workflow_version+1;
END $$;

DO $$ DECLARE f regprocedure; BEGIN
 FOR f IN SELECT p.oid::regprocedure FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname IN ('public','edenlife_private') AND left(p.proname,6)='dc08c_' LOOP
  EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated',f);
 END LOOP;
END $$;
GRANT EXECUTE ON FUNCTION edenlife_private.dc08c_scope_read(public.dc08_reports),edenlife_private.dc08c_content_read(uuid),edenlife_private.dc08c_header_read(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.dc08c_assign_ambassador(uuid,uuid),public.dc08c_revoke_ambassador(uuid,text),public.dc08c_create_report(uuid,uuid,date,text,text,text,uuid),public.dc08c_report_action(uuid,integer,text,text,text,text) TO authenticated;
COMMIT;
