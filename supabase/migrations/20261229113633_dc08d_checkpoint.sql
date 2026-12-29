-- DC-08D candidate, local only; additive after DC-08C.
BEGIN;
DO $$ BEGIN IF to_regclass('public.dc08_report_transmissions') IS NULL OR to_regprocedure('edenlife_private.dc08c_scope_read(public.dc08_reports)') IS NULL THEN RAISE EXCEPTION 'DC-08C prerequisite missing'; END IF; END $$;
CREATE TABLE public.dc08d_calendars (
 country_id uuid PRIMARY KEY REFERENCES public.dc08_countries(id), timezone_name text NOT NULL,
 due_day smallint NOT NULL DEFAULT 5 CHECK(due_day BETWEEN 1 AND 28)
);
INSERT INTO public.dc08d_calendars(country_id,timezone_name) SELECT id,'America/Port-au-Prince' FROM public.dc08_countries WHERE iso_code='HT';
CREATE TABLE public.dc08d_obligations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id),
 mandate_id uuid REFERENCES public.dc08_mandates(id), ambassador_assignment_id uuid REFERENCES public.dc08_report_ambassadors(id),
 country_id uuid NOT NULL, unit_id uuid NOT NULL, level smallint NOT NULL, position_code text NOT NULL,
 period date NOT NULL CHECK(period BETWEEN DATE '2000-01-01' AND DATE '2100-12-01' AND extract(day FROM period)=1),
 due_at timestamptz NOT NULL, timezone_name text NOT NULL, created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 FOREIGN KEY(unit_id,country_id,level) REFERENCES public.dc08_units(id,country_id,level),
 CHECK((mandate_id IS NOT NULL)<>(ambassador_assignment_id IS NOT NULL))
);
CREATE UNIQUE INDEX dc08d_obligation_mandate ON public.dc08d_obligations(mandate_id,period) WHERE mandate_id IS NOT NULL;
CREATE UNIQUE INDEX dc08d_obligation_amb ON public.dc08d_obligations(ambassador_assignment_id,period) WHERE ambassador_assignment_id IS NOT NULL;
CREATE INDEX dc08d_obligation_scope ON public.dc08d_obligations(country_id,unit_id,period);
CREATE TABLE public.dc08d_notifications (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), recipient_id uuid NOT NULL REFERENCES public.profiles(id),
 obligation_id uuid NOT NULL REFERENCES public.dc08d_obligations(id), kind text NOT NULL CHECK(kind IN ('due_7','due_3','due_1','due_today','late_1','late_3','late_week','escalation','report_event')),
 dedupe_key text NOT NULL, created_at timestamptz NOT NULL DEFAULT clock_timestamp(), read_at timestamptz,
 UNIQUE(recipient_id,obligation_id,dedupe_key)
);
CREATE TABLE public.dc08d_announcements (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), author_id uuid NOT NULL REFERENCES public.profiles(id),
 country_id uuid REFERENCES public.dc08_countries(id), unit_id uuid, unit_level smallint,
 position_code text CHECK(position_code IS NULL OR position_code IN ('CD','SDRH','RAFA','RDS','RPP','RCRP','RDP','RDD','RDL','CR','SR','RDC','TR','DR','ALS','PP','SS','AMB')),
 kind text NOT NULL CHECK(kind IN ('announcement','invitation','action')), urgency text NOT NULL CHECK(urgency IN ('normal','urgent')),
 title text NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 160 AND title ~ '[^[:space:]]'),
 body text NOT NULL CHECK(length(trim(body)) BETWEEN 1 AND 12000 AND body ~ '[^[:space:]]'),
 starts_at timestamptz NOT NULL, expires_at timestamptz NOT NULL CHECK(expires_at>starts_at),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(), published_at timestamptz, published_by uuid REFERENCES public.profiles(id),
 withdrawn_at timestamptz, withdrawn_by uuid REFERENCES public.profiles(id),
 FOREIGN KEY(unit_id,country_id,unit_level) REFERENCES public.dc08_units(id,country_id,level),
 CHECK((unit_id IS NULL AND unit_level IS NULL) OR (unit_id IS NOT NULL AND country_id IS NOT NULL AND unit_level IS NOT NULL)),
 CHECK((published_at IS NULL)=(published_by IS NULL)),CHECK((withdrawn_at IS NULL)=(withdrawn_by IS NULL)),CHECK(withdrawn_at IS NULL OR published_at IS NOT NULL)
);
CREATE TABLE public.dc08d_responses (
 announcement_id uuid NOT NULL REFERENCES public.dc08d_announcements(id), user_id uuid NOT NULL REFERENCES public.profiles(id),
 response text NOT NULL CHECK(response IN ('acknowledged','accepted','declined','done')), responded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(announcement_id,user_id)
);
CREATE TABLE public.dc08d_consolidations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), country_id uuid REFERENCES public.dc08_countries(id), unit_id uuid, unit_level smallint,
 period date NOT NULL CHECK(period BETWEEN DATE '2000-01-01' AND DATE '2100-12-01' AND extract(day FROM period)=1),
 version integer NOT NULL CHECK(version>0), created_by uuid NOT NULL REFERENCES public.profiles(id), created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 source_count integer NOT NULL CHECK(source_count>=0), UNIQUE NULLS NOT DISTINCT(country_id,unit_id,period,version),
 FOREIGN KEY(unit_id,country_id,unit_level) REFERENCES public.dc08_units(id,country_id,level),
 CHECK((unit_id IS NULL AND unit_level IS NULL) OR (unit_id IS NOT NULL AND country_id IS NOT NULL AND unit_level IS NOT NULL))
);
CREATE TABLE public.dc08d_consolidation_items (
 consolidation_id uuid NOT NULL REFERENCES public.dc08d_consolidations(id), report_id uuid NOT NULL REFERENCES public.dc08_reports(id),
 report_version integer NOT NULL, revision integer NOT NULL, received_at timestamptz NOT NULL,
 PRIMARY KEY(consolidation_id,report_id), FOREIGN KEY(report_id,revision) REFERENCES public.dc08_report_revisions(report_id,revision)
);
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['dc08d_calendars','dc08d_obligations','dc08d_notifications','dc08d_announcements','dc08d_responses','dc08d_consolidations','dc08d_consolidation_items'] LOOP
 EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
 EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC,anon,authenticated',t);
 END LOOP;
END $$;
GRANT SELECT ON public.dc08d_obligations,public.dc08d_notifications,public.dc08d_announcements,public.dc08d_responses,public.dc08d_consolidations,public.dc08d_consolidation_items TO authenticated;

CREATE FUNCTION edenlife_private.dc08d_is_descendant(p_child uuid,p_parent uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 WITH RECURSIVE a AS(SELECT id,parent_id FROM public.dc08_units WHERE id=p_child UNION ALL SELECT u.id,u.parent_id FROM public.dc08_units u JOIN a ON a.parent_id=u.id)
 SELECT EXISTS(SELECT 1 FROM a WHERE id=p_parent)
$$;
CREATE FUNCTION edenlife_private.dc08d_recipient(p_user uuid) RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT p.id FROM public.profiles p JOIN auth.users u ON u.id=p.id JOIN public.account_access a ON a.user_id=p.id
 WHERE p.id=p_user AND p.status='active' AND u.email_confirmed_at IS NOT NULL
$$;
CREATE FUNCTION edenlife_private.dc08d_active_source(p_o public.dc08d_obligations) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT COALESCE(p_o.user_id=edenlife_private.dc08d_recipient(p_o.user_id) AND (
 EXISTS(SELECT 1 FROM public.dc08_mandates m WHERE m.id=p_o.mandate_id AND m.user_id=p_o.user_id AND m.revoked_at IS NULL)
 OR EXISTS(SELECT 1 FROM public.dc08_report_ambassadors a JOIN public.account_access aa ON aa.user_id=a.user_id WHERE a.id=p_o.ambassador_assignment_id AND a.user_id=p_o.user_id AND a.revoked_at IS NULL AND aa.role='ambassador')),false)
$$;
CREATE FUNCTION edenlife_private.dc08d_scope_read(p_country uuid,p_unit uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT edenlife_private.dc08d_recipient(edenlife_private.dc08_actor()) IS NOT NULL AND (
 edenlife_private.dc08_authority(NULL,true) IS NOT NULL OR edenlife_private.dc08c_oversight(p_country,false,false)
 OR EXISTS(SELECT 1 FROM public.dc08_mandates m JOIN public.dc08_slots s ON s.id=m.slot_id
 WHERE m.user_id=edenlife_private.dc08_actor() AND m.revoked_at IS NULL AND s.position_code IN ('CD','SDRH','CR','SR','ALS','SS')
 AND s.country_id=p_country AND edenlife_private.dc08d_is_descendant(p_unit,s.unit_id)))
$$;
CREATE FUNCTION edenlife_private.dc08d_manage(p_country uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT edenlife_private.dc08_authority(NULL,true) IS NOT NULL OR (p_country IS NOT NULL AND edenlife_private.dc08c_oversight(p_country,true,false))
$$;
CREATE FUNCTION edenlife_private.dc08d_obligation_read(p_o public.dc08d_obligations) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT COALESCE((p_o.user_id=edenlife_private.dc08_actor() AND edenlife_private.dc08d_active_source(p_o)) OR edenlife_private.dc08d_scope_read(p_o.country_id,p_o.unit_id),false)
$$;
CREATE FUNCTION edenlife_private.dc08d_notification_read(p_n public.dc08d_notifications) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT COALESCE(p_n.recipient_id=edenlife_private.dc08_actor() AND EXISTS(
 SELECT 1 FROM public.dc08d_obligations o WHERE o.id=p_n.obligation_id AND edenlife_private.dc08d_obligation_read(o)),false)
$$;
CREATE POLICY dc08d_obligation_read ON public.dc08d_obligations FOR SELECT TO authenticated USING(edenlife_private.dc08d_obligation_read(dc08d_obligations));
CREATE POLICY dc08d_notification_read ON public.dc08d_notifications FOR SELECT TO authenticated USING(edenlife_private.dc08d_notification_read(dc08d_notifications));

-- One immutable obligation per source with any overlap in the local calendar month.
-- No future month; if no verified country calendar configured, fail closed.
CREATE FUNCTION public.dc08d_generate(p_country uuid,p_period date) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE cal public.dc08d_calendars%ROWTYPE; t timestamptz; start_at timestamptz; end_at timestamptz; due timestamptz; total integer;
BEGIN
 PERFORM edenlife_private.dc08_lock(); t:=clock_timestamp();
 IF p_country IS NULL OR NOT edenlife_private.dc08d_manage(p_country) OR p_period IS NULL OR extract(day FROM p_period)<>1 OR p_period NOT BETWEEN DATE '2000-01-01' AND DATE '2100-12-01' THEN RAISE EXCEPTION 'Not authorized or period invalid' USING ERRCODE='42501'; END IF;
 SELECT * INTO cal FROM public.dc08d_calendars WHERE country_id=p_country;
 IF NOT FOUND OR NOT EXISTS(SELECT 1 FROM pg_timezone_names WHERE name=cal.timezone_name) THEN RAISE EXCEPTION 'Calendar unavailable' USING ERRCODE='22023'; END IF;
 start_at:=p_period::timestamp AT TIME ZONE cal.timezone_name; end_at:=(p_period+interval '1 month') AT TIME ZONE cal.timezone_name;
 IF start_at>t THEN RAISE EXCEPTION 'Future period' USING ERRCODE='22023'; END IF;
 due:=((p_period+interval '1 month')::date+ (cal.due_day-1) + time '23:59:59') AT TIME ZONE cal.timezone_name;
 WITH src AS (
 SELECT m.user_id,m.id mandate_id,NULL::uuid ambassador_assignment_id,s.country_id,s.unit_id,s.level,s.position_code FROM public.dc08_mandates m JOIN public.dc08_slots s ON s.id=m.slot_id
 WHERE s.country_id=p_country AND m.granted_at<end_at AND (m.revoked_at IS NULL OR m.revoked_at>start_at)
 UNION ALL SELECT a.user_id,NULL::uuid,a.id,a.country_id,a.unit_id,a.level,'AMB' FROM public.dc08_report_ambassadors a
 WHERE a.country_id=p_country AND a.granted_at<end_at AND (a.revoked_at IS NULL OR a.revoked_at>start_at)
 ), ins AS (
 INSERT INTO public.dc08d_obligations(user_id,mandate_id,ambassador_assignment_id,country_id,unit_id,level,position_code,period,due_at,timezone_name)
 SELECT user_id,mandate_id,ambassador_assignment_id,country_id,unit_id,level,position_code,p_period,due,cal.timezone_name FROM src ON CONFLICT DO NOTHING RETURNING 1
 ) SELECT count(*)::integer INTO total FROM ins;
 RETURN total;
END $$;

-- Dashboard computes from obligations, not from reports supplied by client. No report body ever returned.
CREATE FUNCTION public.dc08d_dashboard(p_period date,p_country uuid DEFAULT NULL,p_unit uuid DEFAULT NULL,p_position text DEFAULT NULL)
 RETURNS TABLE(country_id uuid,unit_id uuid,position_code text,expected bigint,received bigint,missing bigint,approved bigint,transmitted bigint,acknowledged bigint,late bigint,awaiting_review bigint,awaiting_approval bigint,correction_requested bigint,rejected bigint)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT o.country_id,o.unit_id,o.position_code,count(*),count(r.submitted_at),count(*) FILTER(WHERE r.submitted_at IS NULL),
 count(*) FILTER(WHERE r.status IN ('approved','transmitted')),count(t.report_id),count(t.received_at),
 count(*) FILTER(WHERE COALESCE(r.submitted_at,statement_timestamp())>o.due_at),
 count(*) FILTER(WHERE r.status='submitted' AND statement_timestamp()>=r.edit_until),
 count(*) FILTER(WHERE r.status='reviewed'),count(*) FILTER(WHERE r.status='correction_requested'),count(*) FILTER(WHERE r.status='rejected')
 FROM public.dc08d_obligations o LEFT JOIN public.dc08_reports r ON r.period=o.period AND r.parent_report_id IS NULL AND
 ((o.mandate_id IS NOT NULL AND r.mandate_id=o.mandate_id) OR (o.ambassador_assignment_id IS NOT NULL AND r.ambassador_assignment_id=o.ambassador_assignment_id))
 LEFT JOIN public.dc08_report_transmissions t ON t.report_id=r.id
 WHERE o.period=p_period AND (p_country IS NULL OR o.country_id=p_country) AND (p_unit IS NULL OR edenlife_private.dc08d_is_descendant(o.unit_id,p_unit))
 AND (p_position IS NULL OR o.position_code=p_position) AND edenlife_private.dc08d_obligation_read(o)
 GROUP BY o.country_id,o.unit_id,o.position_code ORDER BY 1,2,3
$$;
-- Exact reminder bucket by local civil day; no burst of missed reminders on catch-up.
CREATE FUNCTION edenlife_private.dc08d_reminder_bucket(p_delta integer) RETURNS text LANGUAGE sql IMMUTABLE SET search_path='' AS $$
 SELECT CASE WHEN p_delta < -7 THEN NULL WHEN p_delta <= -4 THEN 'due_7' WHEN p_delta <= -2 THEN 'due_3' WHEN p_delta=-1 THEN 'due_1'
 WHEN p_delta=0 THEN 'due_today' WHEN p_delta<=2 THEN 'late_1' WHEN p_delta<=6 THEN 'late_3' ELSE 'late_week:'||(p_delta/7)::text END
$$;
CREATE FUNCTION public.dc08d_refresh_notifications(p_country uuid,p_period date) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE t timestamptz; total integer:=0; n integer;
BEGIN
 PERFORM edenlife_private.dc08_lock(); t:=clock_timestamp();
 IF p_country IS NULL OR NOT edenlife_private.dc08d_manage(p_country) OR p_period IS NULL THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 WITH pending AS (
 SELECT o.*,edenlife_private.dc08d_reminder_bucket((t AT TIME ZONE o.timezone_name)::date-(o.due_at AT TIME ZONE o.timezone_name)::date) bucket
 FROM public.dc08d_obligations o WHERE o.country_id=p_country AND o.period=p_period AND edenlife_private.dc08d_active_source(o)
 AND NOT EXISTS(SELECT 1 FROM public.dc08_reports r WHERE r.period=o.period AND r.parent_report_id IS NULL AND r.submitted_at IS NOT NULL AND
 ((o.mandate_id IS NOT NULL AND r.mandate_id=o.mandate_id) OR (o.ambassador_assignment_id IS NOT NULL AND r.ambassador_assignment_id=o.ambassador_assignment_id)))
 ), ins AS (
 INSERT INTO public.dc08d_notifications(recipient_id,obligation_id,kind,dedupe_key,created_at)
 SELECT user_id,id,split_part(bucket,':',1),bucket,t FROM pending WHERE bucket IS NOT NULL
 ON CONFLICT DO NOTHING RETURNING 1)
 SELECT count(*)::integer INTO n FROM ins; total:=total+n;
 -- Escalation goes to active coordinator(s) of same/ancestor unit, excluding the author. No body/PII payload.
 WITH pending AS (
 SELECT o.*,edenlife_private.dc08d_reminder_bucket((t AT TIME ZONE o.timezone_name)::date-(o.due_at AT TIME ZONE o.timezone_name)::date) bucket
 FROM public.dc08d_obligations o WHERE o.country_id=p_country AND o.period=p_period AND edenlife_private.dc08d_active_source(o)
 AND NOT EXISTS(SELECT 1 FROM public.dc08_reports r WHERE r.period=o.period AND r.parent_report_id IS NULL AND r.submitted_at IS NOT NULL AND
 ((o.mandate_id IS NOT NULL AND r.mandate_id=o.mandate_id) OR (o.ambassador_assignment_id IS NOT NULL AND r.ambassador_assignment_id=o.ambassador_assignment_id)))
 ), ins AS (
 INSERT INTO public.dc08d_notifications(recipient_id,obligation_id,kind,dedupe_key,created_at)
 SELECT DISTINCT m.user_id,p.id,'escalation','escalation:'||p.bucket,t FROM pending p
 JOIN public.dc08_slots s ON s.country_id=p.country_id AND s.position_code IN ('CD','CR','ALS') AND edenlife_private.dc08d_is_descendant(p.unit_id,s.unit_id)
 JOIN public.dc08_mandates m ON m.slot_id=s.id AND m.revoked_at IS NULL AND m.user_id<>p.user_id
 WHERE (p.bucket='late_3' OR p.bucket LIKE 'late_week:%') AND edenlife_private.dc08d_recipient(m.user_id) IS NOT NULL
 ON CONFLICT DO NOTHING RETURNING 1)
 SELECT count(*)::integer INTO n FROM ins; total:=total+n;
 -- Report lifecycle notifications to current source owner; content/reasons never copied.
 WITH ins AS (
 INSERT INTO public.dc08d_notifications(recipient_id,obligation_id,kind,dedupe_key,created_at)
 SELECT o.user_id,o.id,'report_event','event:'||r.id::text||':'||e.event_no::text,t
 FROM public.dc08d_obligations o JOIN public.dc08_reports r ON r.period=o.period AND
 ((o.mandate_id IS NOT NULL AND r.mandate_id=o.mandate_id) OR (o.ambassador_assignment_id IS NOT NULL AND r.ambassador_assignment_id=o.ambassador_assignment_id))
 JOIN public.dc08_report_events e ON e.report_id=r.id
 WHERE o.country_id=p_country AND o.period=p_period AND edenlife_private.dc08d_active_source(o) AND e.action IN ('review','approve','transmit','acknowledge','request_addendum','reject')
 ON CONFLICT DO NOTHING RETURNING 1)
 SELECT count(*)::integer INTO n FROM ins; RETURN total+n;
END $$;
CREATE FUNCTION public.dc08d_mark_read(p_notification uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE n public.dc08d_notifications%ROWTYPE;
BEGIN
 PERFORM edenlife_private.dc08_lock(); SELECT * INTO n FROM public.dc08d_notifications WHERE id=p_notification;
 IF NOT FOUND OR NOT edenlife_private.dc08d_notification_read(n) THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 UPDATE public.dc08d_notifications SET read_at=COALESCE(read_at,clock_timestamp()) WHERE id=n.id;
END $$;
CREATE FUNCTION edenlife_private.dc08d_audience(p_a public.dc08d_announcements) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT edenlife_private.dc08_actor() IS NOT NULL AND (
 EXISTS(SELECT 1 FROM public.dc08_mandates m JOIN public.dc08_slots s ON s.id=m.slot_id WHERE m.user_id=edenlife_private.dc08_actor() AND m.revoked_at IS NULL
 AND (p_a.country_id IS NULL OR s.country_id=p_a.country_id) AND (p_a.unit_id IS NULL OR edenlife_private.dc08d_is_descendant(s.unit_id,p_a.unit_id)) AND (p_a.position_code IS NULL OR s.position_code=p_a.position_code))
 OR EXISTS(SELECT 1 FROM public.dc08_report_ambassadors a JOIN public.account_access aa ON aa.user_id=a.user_id WHERE a.user_id=edenlife_private.dc08_actor() AND a.revoked_at IS NULL AND aa.role='ambassador'
 AND (p_a.country_id IS NULL OR a.country_id=p_a.country_id) AND (p_a.unit_id IS NULL OR edenlife_private.dc08d_is_descendant(a.unit_id,p_a.unit_id)) AND (p_a.position_code IS NULL OR p_a.position_code='AMB'))
 OR (p_a.position_code IS NULL AND p_a.unit_id IS NULL AND (
  edenlife_private.dc08_authority(NULL,true) IS NOT NULL OR EXISTS(SELECT 1 FROM public.dc08_report_oversight o WHERE o.user_id=edenlife_private.dc08_actor() AND o.revoked_at IS NULL
   AND ((p_a.country_id IS NULL) OR (o.country_id=p_a.country_id AND o.capability IN ('national_reader','national_reviewer'))))
  ))
 )
$$;
CREATE FUNCTION edenlife_private.dc08d_announcement_read(p_a public.dc08d_announcements) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT COALESCE(edenlife_private.dc08d_manage(p_a.country_id) OR (
 p_a.published_at IS NOT NULL AND p_a.withdrawn_at IS NULL AND statement_timestamp()>=p_a.starts_at AND statement_timestamp()<p_a.expires_at AND edenlife_private.dc08d_audience(p_a)),false)
$$;
CREATE FUNCTION edenlife_private.dc08d_response_read(p_r public.dc08d_responses) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT COALESCE((SELECT edenlife_private.dc08d_manage(a.country_id) OR (p_r.user_id=edenlife_private.dc08_actor() AND edenlife_private.dc08d_announcement_read(a))
 FROM public.dc08d_announcements a WHERE a.id=p_r.announcement_id),false)
$$;
CREATE POLICY dc08d_announcement_read ON public.dc08d_announcements FOR SELECT TO authenticated USING(edenlife_private.dc08d_announcement_read(dc08d_announcements));
CREATE POLICY dc08d_response_read ON public.dc08d_responses FOR SELECT TO authenticated USING(edenlife_private.dc08d_response_read(dc08d_responses));
CREATE FUNCTION public.dc08d_create_announcement(p_country uuid,p_unit uuid,p_position text,p_kind text,p_urgency text,p_title text,p_body text,p_start timestamptz,p_expire timestamptz)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid; lev smallint; target uuid;
BEGIN
 PERFORM edenlife_private.dc08_lock(); actor:=edenlife_private.dc08_actor();
 IF actor IS NULL OR NOT edenlife_private.dc08d_manage(p_country) OR p_start IS NULL OR p_expire IS NULL OR p_expire<=clock_timestamp()
 THEN RAISE EXCEPTION 'Not authorized or invalid dates' USING ERRCODE='42501'; END IF;
 IF p_unit IS NOT NULL THEN SELECT level INTO lev FROM public.dc08_units WHERE id=p_unit AND country_id=p_country;
 IF NOT FOUND THEN RAISE EXCEPTION 'Not authorized or invalid unit' USING ERRCODE='42501'; END IF; END IF;
 INSERT INTO public.dc08d_announcements(author_id,country_id,unit_id,unit_level,position_code,kind,urgency,title,body,starts_at,expires_at)
 VALUES(actor,p_country,p_unit,lev,p_position,p_kind,p_urgency,trim(p_title),trim(p_body),p_start,p_expire) RETURNING id INTO target;
 RETURN target;
END $$;
CREATE FUNCTION public.dc08d_announcement_action(p_id uuid,p_action text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a public.dc08d_announcements%ROWTYPE; actor uuid; t timestamptz;
BEGIN
 PERFORM edenlife_private.dc08_lock(); actor:=edenlife_private.dc08_actor(); t:=clock_timestamp();
 SELECT * INTO a FROM public.dc08d_announcements WHERE id=p_id FOR UPDATE;
 IF NOT FOUND OR actor IS NULL OR NOT edenlife_private.dc08d_manage(a.country_id) THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 IF p_action='publish' AND a.published_at IS NULL AND a.withdrawn_at IS NULL AND a.expires_at>t THEN
 UPDATE public.dc08d_announcements SET published_at=t,published_by=actor WHERE id=a.id;
 ELSIF p_action='withdraw' AND a.published_at IS NOT NULL AND a.withdrawn_at IS NULL THEN
 UPDATE public.dc08d_announcements SET withdrawn_at=t,withdrawn_by=actor WHERE id=a.id;
 ELSE RAISE EXCEPTION 'Invalid action' USING ERRCODE='42501'; END IF;
END $$;
CREATE FUNCTION public.dc08d_respond(p_id uuid,p_response text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a public.dc08d_announcements%ROWTYPE; actor uuid; t timestamptz;
BEGIN
 PERFORM edenlife_private.dc08_lock(); actor:=edenlife_private.dc08_actor(); t:=clock_timestamp();
 SELECT * INTO a FROM public.dc08d_announcements WHERE id=p_id FOR UPDATE;
 IF NOT FOUND OR actor IS NULL OR a.published_at IS NULL OR a.withdrawn_at IS NOT NULL OR t<a.starts_at OR t>=a.expires_at OR NOT edenlife_private.dc08d_audience(a)
 OR NOT COALESCE((a.kind='announcement' AND p_response='acknowledged') OR (a.kind='invitation' AND p_response IN ('accepted','declined')) OR (a.kind='action' AND p_response='done'),false)
 THEN RAISE EXCEPTION 'Not authorized or invalid response' USING ERRCODE='42501'; END IF;
 INSERT INTO public.dc08d_responses(announcement_id,user_id,response,responded_at) VALUES(a.id,actor,p_response,t);
END $$;

CREATE FUNCTION edenlife_private.dc08d_consolidation_write(p_country uuid,p_unit uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT COALESCE(edenlife_private.dc08_actor() IS NOT NULL AND (
 edenlife_private.dc08d_manage(p_country)
 OR EXISTS(SELECT 1 FROM public.dc08_mandates m JOIN public.dc08_slots s ON s.id=m.slot_id
 WHERE m.user_id=edenlife_private.dc08_actor() AND m.revoked_at IS NULL AND s.country_id=p_country AND s.unit_id=p_unit AND s.position_code IN ('CD','CR','ALS'))
 ),false)
$$;
CREATE FUNCTION edenlife_private.dc08d_consolidation_read(p_c public.dc08d_consolidations) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT edenlife_private.dc08d_scope_read(p_c.country_id,p_c.unit_id)
$$;
CREATE FUNCTION edenlife_private.dc08d_item_read(p_i public.dc08d_consolidation_items) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS(SELECT 1 FROM public.dc08d_consolidations c WHERE c.id=p_i.consolidation_id AND edenlife_private.dc08d_consolidation_read(c)) AND edenlife_private.dc08c_header_read(p_i.report_id)
$$;
CREATE POLICY dc08d_consolidation_read ON public.dc08d_consolidations FOR SELECT TO authenticated USING(edenlife_private.dc08d_consolidation_read(dc08d_consolidations));
CREATE POLICY dc08d_item_read ON public.dc08d_consolidation_items FOR SELECT TO authenticated USING(edenlife_private.dc08d_item_read(dc08d_consolidation_items));
CREATE FUNCTION public.dc08d_consolidate(p_country uuid,p_unit uuid,p_period date) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE lev smallint; ver integer; target uuid; n integer; actor uuid;
BEGIN
 PERFORM edenlife_private.dc08_lock(); actor:=edenlife_private.dc08_actor();
 IF NOT edenlife_private.dc08d_consolidation_write(p_country,p_unit) OR p_period IS NULL OR extract(day FROM p_period)<>1 THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 IF p_unit IS NOT NULL THEN SELECT level INTO lev FROM public.dc08_units WHERE id=p_unit AND country_id=p_country; IF NOT FOUND THEN RAISE EXCEPTION 'Invalid scope' USING ERRCODE='42501'; END IF; END IF;
 SELECT count(*)::integer INTO n FROM public.dc08_reports r JOIN public.dc08_report_transmissions t ON t.report_id=r.id
 WHERE r.period=p_period AND r.status='transmitted' AND t.received_at IS NOT NULL AND (p_country IS NULL OR r.country_id=p_country)
 AND (p_unit IS NULL OR edenlife_private.dc08d_is_descendant(r.unit_id,p_unit)) AND edenlife_private.dc08c_scope_read(r);
 IF n=0 THEN RAISE EXCEPTION 'No acknowledged reports in scope' USING ERRCODE='22023'; END IF;
 SELECT COALESCE(max(version),0)+1 INTO ver FROM public.dc08d_consolidations WHERE country_id IS NOT DISTINCT FROM p_country AND unit_id IS NOT DISTINCT FROM p_unit AND period=p_period;
 INSERT INTO public.dc08d_consolidations(country_id,unit_id,unit_level,period,version,created_by,source_count) VALUES(p_country,p_unit,lev,p_period,ver,actor,n) RETURNING id INTO target;
 INSERT INTO public.dc08d_consolidation_items(consolidation_id,report_id,report_version,revision,received_at)
 SELECT target,r.id,r.workflow_version,r.current_revision,t.received_at FROM public.dc08_reports r JOIN public.dc08_report_transmissions t ON t.report_id=r.id
 WHERE r.period=p_period AND r.status='transmitted' AND t.received_at IS NOT NULL AND (p_country IS NULL OR r.country_id=p_country)
 AND (p_unit IS NULL OR edenlife_private.dc08d_is_descendant(r.unit_id,p_unit)) AND edenlife_private.dc08c_scope_read(r);
 RETURN target;
END $$;
-- UI context includes only accessible geographic labels and explicit action capabilities.
CREATE FUNCTION public.dc08d_context() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 WITH actor AS (SELECT edenlife_private.dc08_actor() id),
 own_units AS (
 SELECT s.unit_id FROM public.dc08_mandates m JOIN public.dc08_slots s ON s.id=m.slot_id,actor a WHERE m.user_id=a.id AND m.revoked_at IS NULL
 UNION SELECT r.unit_id FROM public.dc08_report_ambassadors r JOIN public.account_access aa ON aa.user_id=r.user_id,actor a
 WHERE r.user_id=a.id AND r.revoked_at IS NULL AND aa.role='ambassador'
 ), units AS (
 SELECT u.id,u.country_id,u.name,u.level,edenlife_private.dc08d_consolidation_write(u.country_id,u.id) can_consolidate
 FROM public.dc08_units u WHERE edenlife_private.dc08d_scope_read(u.country_id,u.id) OR u.id IN(SELECT unit_id FROM own_units)
 ), countries AS (
 SELECT c.id,c.name,c.iso_code,edenlife_private.dc08d_manage(c.id) can_manage
 FROM public.dc08_countries c WHERE c.id IN(SELECT country_id FROM units) OR edenlife_private.dc08d_scope_read(c.id,NULL) OR edenlife_private.dc08d_manage(c.id)
 ), allowed AS (
 SELECT id IS NOT NULL AND (EXISTS(SELECT 1 FROM own_units) OR EXISTS(SELECT 1 FROM public.dc08_report_oversight o WHERE o.user_id=actor.id AND o.revoked_at IS NULL) OR edenlife_private.dc08_authority(NULL,true) IS NOT NULL) ok FROM actor
 )
 SELECT jsonb_build_object('allowed',(SELECT ok FROM allowed),'global_manage',edenlife_private.dc08_authority(NULL,true) IS NOT NULL,
 'countries',COALESCE((SELECT jsonb_agg(to_jsonb(c) ORDER BY c.name) FROM countries c),'[]'::jsonb),
 'units',COALESCE((SELECT jsonb_agg(to_jsonb(u) ORDER BY u.level,u.name) FROM units u),'[]'::jsonb))
$$;
CREATE FUNCTION public.dc08d_announcement_feed() RETURNS TABLE(id uuid,kind text,urgency text,title text,body text,country_id uuid,unit_id uuid,position_code text,starts_at timestamptz,expires_at timestamptz,published_at timestamptz,withdrawn_at timestamptz,can_manage boolean,can_respond boolean,my_response text,response_count bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT a.id,a.kind,a.urgency,a.title,a.body,a.country_id,a.unit_id,a.position_code,a.starts_at,a.expires_at,a.published_at,a.withdrawn_at,
 edenlife_private.dc08d_manage(a.country_id),
 a.published_at IS NOT NULL AND a.withdrawn_at IS NULL AND statement_timestamp()>=a.starts_at AND statement_timestamp()<a.expires_at AND edenlife_private.dc08d_audience(a) AND my.response IS NULL,
 my.response,CASE WHEN edenlife_private.dc08d_manage(a.country_id) THEN (SELECT count(*) FROM public.dc08d_responses z WHERE z.announcement_id=a.id) END
 FROM public.dc08d_announcements a LEFT JOIN public.dc08d_responses my ON my.announcement_id=a.id AND my.user_id=edenlife_private.dc08_actor()
 WHERE edenlife_private.dc08d_announcement_read(a) ORDER BY a.created_at DESC LIMIT 100
$$;
DO $$ DECLARE f regprocedure; BEGIN
 FOR f IN SELECT p.oid::regprocedure FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname IN ('public','edenlife_private') AND left(p.proname,6)='dc08d_' LOOP
 EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC,anon,authenticated',f);
 END LOOP;
END $$;
GRANT EXECUTE ON FUNCTION edenlife_private.dc08d_obligation_read(public.dc08d_obligations),edenlife_private.dc08d_notification_read(public.dc08d_notifications),edenlife_private.dc08d_announcement_read(public.dc08d_announcements),edenlife_private.dc08d_response_read(public.dc08d_responses),edenlife_private.dc08d_consolidation_read(public.dc08d_consolidations),edenlife_private.dc08d_item_read(public.dc08d_consolidation_items) TO authenticated;
GRANT EXECUTE ON FUNCTION public.dc08d_context(),public.dc08d_announcement_feed(),public.dc08d_generate(uuid,date),public.dc08d_dashboard(date,uuid,uuid,text),public.dc08d_refresh_notifications(uuid,date),public.dc08d_mark_read(uuid),public.dc08d_create_announcement(uuid,uuid,text,text,text,text,text,timestamptz,timestamptz),public.dc08d_announcement_action(uuid,text),public.dc08d_respond(uuid,text),public.dc08d_consolidate(uuid,uuid,date) TO authenticated;
COMMIT;
