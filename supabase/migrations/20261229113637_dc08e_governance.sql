-- Local candidate only. No appointments or pastor records seeded.
BEGIN;
DO $$ BEGIN IF to_regclass('public.dc08d_obligations') IS NULL THEN RAISE EXCEPTION 'DC-08D prerequisite missing'; END IF; END $$;
CREATE TABLE public.dc08e_positions (
 scope text NOT NULL CHECK(scope IN ('international','national','independent','commission')),
 code text NOT NULL,title_fr text NOT NULL,provisional_code boolean NOT NULL DEFAULT false,
 PRIMARY KEY(scope,code));
INSERT INTO public.dc08e_positions VALUES
('international','PDG','Président-directeur général',false),
('international','CI','Coordonnateur(trice) international(e)',false),
('international','SDRH','Secrétaire et directeur(trice) des ressources humaines',false),
('international','DDS','Directeur(trice) du développement stratégique',false),
('international','DPP','Directeur(trice) des prospectus et des projets',false),
('international','DAFA','Directeur(trice) des affaires financières et administratives',false),
('international','DCRP','Directeur(trice) de la communication et des relations publiques',true),
('international','DDL','Directeur(trice) de la logistique',false),
('international','DAP','Directeur(trice) de la planification',true),
('national','DN','Directeur(trice) national(e)',false),
('national','SGCN','Secrétaire général(e) et consultant(e) national(e)',false),
('national','DACO','Directeur(trice) des affaires commerciales',false),
('national','DAC','Directeur(trice) des affaires consulaires',false),
('national','DAP','Directeur(trice) de la planification',false),
('national','DDS','Directeur(trice) du développement stratégique',false),
('national','TR','Trésorier(ère)',false),
('national','DDL','Directeur(trice) des distributions et de la logistique',false),
('national','DCRP','Directeur(trice) de la communication et des relations publiques',false),
('national','DAM','Directeur(trice) des affaires ministérielles',false),
('national','DPP','Directeur(trice) des prospectus et des projets',true),
('independent','DOSA','Directeur(trice) des opérations et du soutien administratif',false),
('independent','SSNCP','Surintendant(e) spécial(e) national(e) des Collabo Pasteurs',true),
('commission','COM','Membre de la commission Collabo Pasteurs',true);
CREATE TABLE public.dc08e_appointments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),scope text NOT NULL,code text NOT NULL,
 country_id uuid REFERENCES public.dc08_countries(id),unit_id uuid,unit_level smallint,
 user_id uuid NOT NULL REFERENCES public.profiles(id),issued_by uuid NOT NULL REFERENCES public.profiles(id),
 issued_at timestamptz NOT NULL DEFAULT clock_timestamp(),expires_at timestamptz NOT NULL,
 starts_at timestamptz NOT NULL,ends_at timestamptz NOT NULL,
 token_digest bytea NOT NULL UNIQUE CHECK(octet_length(token_digest)=32),
 accepted_at timestamptz,revoked_at timestamptz,revoked_by uuid REFERENCES public.profiles(id),reason text,
 FOREIGN KEY(scope,code) REFERENCES public.dc08e_positions(scope,code),
 FOREIGN KEY(unit_id,country_id,unit_level) REFERENCES public.dc08_units(id,country_id,level),
 CHECK(ends_at>starts_at AND expires_at>issued_at AND ends_at>expires_at),
 CHECK((scope='international' AND country_id IS NULL AND unit_id IS NULL AND unit_level IS NULL)
 OR (scope IN ('national','independent') AND country_id IS NOT NULL AND unit_id IS NULL AND unit_level IS NULL)
 OR (scope='commission' AND country_id IS NOT NULL AND unit_id IS NOT NULL AND unit_level=1)),
 CHECK((revoked_at IS NULL)=(revoked_by IS NULL) AND (revoked_at IS NULL)=(reason IS NULL))
);
CREATE INDEX dc08e_appointments_user ON public.dc08e_appointments(user_id,scope,country_id) WHERE revoked_at IS NULL;
CREATE TABLE public.dc08e_pastor_applications (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id),
 country_id uuid NOT NULL,unit_id uuid NOT NULL,unit_level smallint NOT NULL DEFAULT 1 CHECK(unit_level=1),
 church_name text NOT NULL CHECK(length(trim(church_name)) BETWEEN 1 AND 180),
 consent_version text NOT NULL CHECK(consent_version='dc08e-v1'),consented_at timestamptz NOT NULL,
 status text NOT NULL CHECK(status IN ('submitted','reviewed','approved','rejected','withdrawn','suspended')),
 reviewer_id uuid REFERENCES public.profiles(id),decider_id uuid REFERENCES public.profiles(id),
 version integer NOT NULL DEFAULT 0,created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 FOREIGN KEY(unit_id,country_id,unit_level) REFERENCES public.dc08_units(id,country_id,level),
 CHECK(reviewer_id IS NULL OR reviewer_id<>user_id),
 CHECK(decider_id IS NULL OR (decider_id<>user_id AND decider_id<>reviewer_id))
);
CREATE INDEX dc08e_pastor_scope ON public.dc08e_pastor_applications(country_id,unit_id,status);
CREATE TABLE public.dc08e_audit (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,actor_id uuid NOT NULL REFERENCES public.profiles(id),
 country_id uuid REFERENCES public.dc08_countries(id),unit_id uuid REFERENCES public.dc08_units(id),
 target_id uuid NOT NULL,action text NOT NULL CHECK(action IN ('nominate','accept','revoke','apply','review','approve','reject','withdraw','suspend')),
 reason text,happened_at timestamptz NOT NULL DEFAULT clock_timestamp());
DO $$ DECLARE t text; BEGIN FOREACH t IN ARRAY ARRAY['dc08e_positions','dc08e_appointments','dc08e_pastor_applications','dc08e_audit'] LOOP
 EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
 EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC,anon,authenticated',t);
 END LOOP; END $$;
-- All tables private. Only explicit, narrowly scoped RPCs expose fields.
CREATE FUNCTION edenlife_private.dc08e_verified() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT p.id FROM public.profiles p JOIN auth.users u ON u.id=p.id
 JOIN public.account_access a ON a.user_id=p.id WHERE p.id=auth.uid() AND p.status='active'
 AND u.email_confirmed_at IS NOT NULL AND auth.jwt()->>'aal' IN ('aal1','aal2')
$$;
CREATE FUNCTION edenlife_private.dc08e_has(p_scope text,p_code text,p_country uuid,p_unit uuid DEFAULT NULL) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS(SELECT 1 FROM public.dc08e_appointments a WHERE a.user_id=edenlife_private.dc08_actor()
 AND a.scope=p_scope AND (p_code IS NULL OR a.code=p_code) AND a.country_id IS NOT DISTINCT FROM p_country
 AND a.unit_id IS NOT DISTINCT FROM p_unit AND a.accepted_at IS NOT NULL AND a.revoked_at IS NULL
 AND a.starts_at<=statement_timestamp() AND a.ends_at>statement_timestamp())
$$;
CREATE FUNCTION edenlife_private.dc08e_dg() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT edenlife_private.dc08_authority(NULL,true) IS NOT NULL
$$;
CREATE FUNCTION edenlife_private.dc08e_country_supervision(p_country uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT edenlife_private.dc08e_dg() OR edenlife_private.dc08e_has('international',NULL,NULL)
 OR edenlife_private.dc08e_has('national',NULL,p_country)
 OR edenlife_private.dc08e_has('independent','DOSA',p_country)
$$;
CREATE FUNCTION edenlife_private.dc08e_pastor_supervision(p_country uuid,p_unit uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT edenlife_private.dc08e_country_supervision(p_country)
 OR edenlife_private.dc08e_has('independent','SSNCP',p_country)
 OR edenlife_private.dc08e_has('commission','COM',p_country,p_unit)
 OR EXISTS(SELECT 1 FROM public.dc08_mandates m JOIN public.dc08_slots s ON s.id=m.slot_id
 WHERE m.user_id=edenlife_private.dc08_actor() AND m.revoked_at IS NULL AND s.country_id=p_country AND s.unit_id=p_unit AND s.position_code IN ('CD','SDRH'))
$$;
CREATE FUNCTION edenlife_private.dc08e_commission_manager(p_country uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT edenlife_private.dc08e_dg() OR edenlife_private.dc08e_has('national','DN',p_country)
$$;
CREATE FUNCTION public.dc08e_nominate(p_scope text,p_code text,p_country uuid,p_unit uuid,p_user uuid,p_start timestamptz,p_end timestamptz)
 RETURNS TABLE(appointment_id uuid,access_code text,expires_at timestamptz) LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid; t timestamptz; token text; target uuid; ttl timestamptz; lev smallint;
BEGIN
 PERFORM edenlife_private.dc08_lock();actor:=edenlife_private.dc08_actor();t:=clock_timestamp();ttl:=t+interval '72 hours';
 IF actor IS NULL OR p_user IS NULL OR p_user=actor OR p_start IS NULL OR p_end IS NULL OR p_start<t-interval '5 minutes' OR p_end<=greatest(p_start,ttl)
 OR NOT (edenlife_private.dc08e_dg() OR (p_scope='commission' AND edenlife_private.dc08e_commission_manager(p_country)))
 OR NOT EXISTS(SELECT 1 FROM public.dc08e_positions p WHERE p.scope=p_scope AND p.code=p_code)
 OR NOT EXISTS(SELECT 1 FROM public.profiles p JOIN auth.users u ON u.id=p.id JOIN public.account_access a ON a.user_id=p.id WHERE p.id=p_user AND p.status='active' AND u.email_confirmed_at IS NOT NULL)
 THEN RAISE EXCEPTION 'Not authorized or invalid appointment' USING ERRCODE='42501'; END IF;
 IF p_scope='commission' THEN SELECT u.level INTO lev FROM public.dc08_units u WHERE u.id=p_unit AND u.country_id=p_country AND u.level=1; IF NOT FOUND THEN RAISE EXCEPTION 'Invalid department' USING ERRCODE='42501'; END IF; END IF;
 IF EXISTS(SELECT 1 FROM public.dc08e_appointments a WHERE a.scope=p_scope AND a.code=p_code AND a.country_id IS NOT DISTINCT FROM p_country AND a.unit_id IS NOT DISTINCT FROM p_unit
 AND (p_scope<>'commission' OR a.user_id=p_user) AND a.revoked_at IS NULL AND (a.accepted_at IS NOT NULL OR a.expires_at>t)
 AND a.starts_at<p_end AND a.ends_at>p_start)
 THEN RAISE EXCEPTION 'Seat unavailable' USING ERRCODE='42501'; END IF;
 token:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
 INSERT INTO public.dc08e_appointments(scope,code,country_id,unit_id,unit_level,user_id,issued_by,issued_at,expires_at,starts_at,ends_at,token_digest)
 VALUES(p_scope,p_code,p_country,p_unit,lev,p_user,actor,t,ttl,p_start,p_end,sha256(convert_to(token,'UTF8'))) RETURNING id INTO target;
 INSERT INTO public.dc08e_audit(actor_id,country_id,unit_id,target_id,action) VALUES(actor,p_country,p_unit,target,'nominate');
 RETURN QUERY SELECT target,token,ttl;
END $$;
CREATE FUNCTION public.dc08e_accept(p_code text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid; a public.dc08e_appointments%ROWTYPE; t timestamptz;
BEGIN
 PERFORM edenlife_private.dc08_lock();actor:=edenlife_private.dc08_actor();t:=clock_timestamp();
 IF actor IS NULL OR p_code IS NULL OR p_code !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'Invalid nomination' USING ERRCODE='42501'; END IF;
 SELECT * INTO a FROM public.dc08e_appointments WHERE token_digest=sha256(convert_to(p_code,'UTF8'));
 IF NOT FOUND OR a.user_id<>actor OR a.revoked_at IS NOT NULL OR a.accepted_at IS NOT NULL OR t>=a.expires_at OR t>=a.ends_at
 THEN RAISE EXCEPTION 'Invalid nomination' USING ERRCODE='42501'; END IF;
 -- Revalidate original issuer, independently of current recipient.
 IF NOT EXISTS(SELECT 1 FROM public.profiles p JOIN auth.users u ON u.id=p.id WHERE p.id=a.issued_by AND p.status='active' AND u.email_confirmed_at IS NOT NULL)
 OR NOT (EXISTS(SELECT 1 FROM public.dc08_authorities d WHERE d.user_id=a.issued_by AND d.kind='dg' AND edenlife_private.dc08_authority_valid(d.id))
 OR (a.scope='commission' AND EXISTS(SELECT 1 FROM public.dc08e_appointments d WHERE d.user_id=a.issued_by AND d.scope='national' AND d.code='DN' AND d.country_id=a.country_id AND d.accepted_at IS NOT NULL AND d.revoked_at IS NULL AND d.starts_at<=t AND d.ends_at>t)))
 THEN RAISE EXCEPTION 'Invalid nomination' USING ERRCODE='42501'; END IF;
 UPDATE public.dc08e_appointments SET accepted_at=t WHERE id=a.id;
 INSERT INTO public.dc08e_audit(actor_id,country_id,unit_id,target_id,action) VALUES(actor,a.country_id,a.unit_id,a.id,'accept');
 RETURN a.id;
END $$;
CREATE FUNCTION public.dc08e_revoke(p_id uuid,p_reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid; a public.dc08e_appointments%ROWTYPE;
BEGIN
 PERFORM edenlife_private.dc08_lock();actor:=edenlife_private.dc08_actor();SELECT * INTO a FROM public.dc08e_appointments WHERE id=p_id;
 IF NOT FOUND OR actor IS NULL OR a.user_id=actor OR a.revoked_at IS NOT NULL OR p_reason IS NULL OR length(trim(p_reason)) NOT BETWEEN 1 AND 500
 OR NOT (edenlife_private.dc08e_dg() OR (a.scope='commission' AND edenlife_private.dc08e_commission_manager(a.country_id)))
 THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 UPDATE public.dc08e_appointments SET revoked_at=clock_timestamp(),revoked_by=actor,reason=trim(p_reason) WHERE id=a.id;
 INSERT INTO public.dc08e_audit(actor_id,country_id,unit_id,target_id,action,reason) VALUES(actor,a.country_id,a.unit_id,a.id,'revoke',trim(p_reason));
END $$;
-- Public directory shows only organizational geography, never members, seats or application counts.
CREATE FUNCTION public.dc08e_pastor_directory() RETURNS TABLE(country_id uuid,country_name text,unit_id uuid,unit_name text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT c.id,c.name,u.id,u.name FROM public.dc08_countries c JOIN public.dc08_units u ON u.country_id=c.id WHERE u.level=1 AND c.iso_code='HT' ORDER BY u.name
$$;
CREATE FUNCTION public.dc08e_pastor_apply(p_unit uuid,p_church text,p_consent boolean) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid; u public.dc08_units%ROWTYPE; target uuid;
BEGIN
 actor:=edenlife_private.dc08e_verified(); SELECT * INTO u FROM public.dc08_units WHERE id=p_unit AND level=1;
 IF actor IS NULL OR u.id IS NULL OR NOT EXISTS(SELECT 1 FROM public.dc08_countries c WHERE c.id=u.country_id AND c.iso_code='HT')
 OR p_consent IS DISTINCT FROM true OR p_church IS NULL OR length(trim(p_church)) NOT BETWEEN 1 AND 180
 THEN RAISE EXCEPTION 'Invalid application' USING ERRCODE='42501'; END IF;
 INSERT INTO public.dc08e_pastor_applications(user_id,country_id,unit_id,church_name,consent_version,consented_at,status)
 VALUES(actor,u.country_id,u.id,trim(p_church),'dc08e-v1',clock_timestamp(),'submitted') RETURNING id INTO target;
 INSERT INTO public.dc08e_audit(actor_id,country_id,unit_id,target_id,action) VALUES(actor,u.country_id,u.id,target,'apply'); RETURN target;
END $$;
CREATE FUNCTION public.dc08e_pastor_action(p_id uuid,p_version integer,p_action text,p_reason text DEFAULT NULL) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid; a public.dc08e_pastor_applications%ROWTYPE; next_state text;
BEGIN
 PERFORM edenlife_private.dc08_lock();actor:=edenlife_private.dc08e_verified();SELECT * INTO a FROM public.dc08e_pastor_applications WHERE id=p_id FOR UPDATE;
 IF NOT FOUND OR actor IS NULL OR a.version IS DISTINCT FROM p_version THEN RAISE EXCEPTION 'Invalid action' USING ERRCODE='42501'; END IF;
 IF p_action='withdraw' AND a.user_id=actor AND a.status IN ('submitted','reviewed','approved') THEN next_state:='withdrawn';
 ELSIF actor=edenlife_private.dc08_actor() AND actor<>a.user_id AND edenlife_private.dc08e_has('commission','COM',a.country_id,a.unit_id) THEN
  IF p_action='review' AND a.status='submitted' THEN next_state:='reviewed';
  ELSIF p_action IN ('approve','reject') AND a.status='reviewed' AND actor<>a.reviewer_id THEN
   IF p_action='reject' AND (p_reason IS NULL OR length(trim(p_reason)) NOT BETWEEN 1 AND 500) THEN RAISE EXCEPTION 'Reason required' USING ERRCODE='42501'; END IF;
   next_state:=CASE WHEN p_action='approve' THEN 'approved' ELSE 'rejected' END;
  ELSIF p_action='suspend' AND a.status='approved' AND p_reason IS NOT NULL AND length(trim(p_reason)) BETWEEN 1 AND 500 THEN next_state:='suspended';
  END IF;
 END IF;
 IF next_state IS NULL THEN RAISE EXCEPTION 'Invalid action' USING ERRCODE='42501'; END IF;
 UPDATE public.dc08e_pastor_applications SET status=next_state,version=version+1,
 reviewer_id=CASE WHEN p_action='review' THEN actor ELSE reviewer_id END,
 decider_id=CASE WHEN p_action IN ('approve','reject') THEN actor ELSE decider_id END WHERE id=a.id;
 INSERT INTO public.dc08e_audit(actor_id,country_id,unit_id,target_id,action,reason)
 VALUES(actor,a.country_id,a.unit_id,a.id,p_action,CASE WHEN p_action IN ('reject','suspend') THEN trim(p_reason) END);
 RETURN a.version+1;
END $$;
CREATE FUNCTION public.dc08e_my_pastor_application() RETURNS TABLE(id uuid,unit_id uuid,church_name text,status text,version integer,created_at timestamptz)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT a.id,a.unit_id,a.church_name,a.status,a.version,a.created_at FROM public.dc08e_pastor_applications a WHERE a.user_id=edenlife_private.dc08e_verified()
$$;
CREATE FUNCTION public.dc08e_commission_queue(p_unit uuid,p_limit integer DEFAULT 50,p_offset integer DEFAULT 0)
 RETURNS TABLE(id uuid,applicant_id uuid,first_name text,last_name text,church_name text,status text,version integer,created_at timestamptz)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT a.id,a.user_id,p.first_name,p.last_name,a.church_name,a.status,a.version,a.created_at
 FROM public.dc08e_pastor_applications a JOIN public.profiles p ON p.id=a.user_id
 WHERE a.unit_id=p_unit AND (edenlife_private.dc08e_has('commission','COM',a.country_id,a.unit_id) OR edenlife_private.dc08e_has('independent','SSNCP',a.country_id))
 AND a.status<>'withdrawn'
 ORDER BY a.created_at DESC,a.id LIMIT least(greatest(coalesce(p_limit,50),1),100) OFFSET greatest(coalesce(p_offset,0),0)
$$;
CREATE FUNCTION public.dc08e_pastor_metrics(p_country uuid) RETURNS TABLE(unit_id uuid,unit_name text,submitted bigint,reviewed bigint,approved bigint,rejected bigint,suspended bigint,goal integer)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT u.id,u.name,count(a.id) FILTER(WHERE a.status='submitted'),count(a.id) FILTER(WHERE a.status='reviewed'),
 count(a.id) FILTER(WHERE a.status='approved'),count(a.id) FILTER(WHERE a.status='rejected'),count(a.id) FILTER(WHERE a.status='suspended'),1000
 FROM public.dc08_units u JOIN public.dc08_countries c ON c.id=u.country_id LEFT JOIN public.dc08e_pastor_applications a ON a.unit_id=u.id
 WHERE u.country_id=p_country AND u.level=1 AND c.iso_code='HT' AND edenlife_private.dc08e_pastor_supervision(u.country_id,u.id)
 GROUP BY u.id,u.name ORDER BY u.name
$$;
-- Read-only functional oversight, no inherited write or restricted report permission.
CREATE FUNCTION public.dc08e_report_overview(p_country uuid,p_period date) RETURNS TABLE(unit_id uuid,unit_name text,expected bigint,received bigint,missing bigint,late bigint)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT u.id,u.name,count(o.id),count(r.submitted_at),count(o.id) FILTER(WHERE r.submitted_at IS NULL),
 count(o.id) FILTER(WHERE coalesce(r.submitted_at,statement_timestamp())>o.due_at)
 FROM public.dc08_units u LEFT JOIN public.dc08d_obligations o ON o.unit_id=u.id AND o.period=p_period
 LEFT JOIN public.dc08_reports r ON r.period=o.period AND r.parent_report_id IS NULL AND ((r.mandate_id=o.mandate_id AND o.mandate_id IS NOT NULL) OR (r.ambassador_assignment_id=o.ambassador_assignment_id AND o.ambassador_assignment_id IS NOT NULL))
 WHERE u.country_id=p_country AND edenlife_private.dc08e_country_supervision(p_country) GROUP BY u.id,u.name ORDER BY u.name
$$;
CREATE FUNCTION public.dc08e_internal_reports(p_country uuid,p_period date,p_limit integer DEFAULT 50,p_offset integer DEFAULT 0)
 RETURNS TABLE(id uuid,unit_id uuid,position_code text,status text,title text,body text,revision integer)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT r.id,r.unit_id,r.author_position,r.status,v.title,v.body,v.revision FROM public.dc08_reports r JOIN public.dc08_report_revisions v ON v.report_id=r.id AND v.revision=r.current_revision
 WHERE r.country_id=p_country AND r.period=p_period AND r.classification='internal' AND r.status<>'draft' AND edenlife_private.dc08e_country_supervision(p_country)
 ORDER BY r.created_at DESC,r.id LIMIT least(greatest(coalesce(p_limit,50),1),100) OFFSET greatest(coalesce(p_offset,0),0)
$$;
CREATE FUNCTION public.dc08e_my_appointments() RETURNS TABLE(id uuid,scope text,code text,title_fr text,country_id uuid,unit_id uuid,starts_at timestamptz,ends_at timestamptz,accepted_at timestamptz,revoked_at timestamptz,is_active boolean)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT a.id,a.scope,a.code,p.title_fr,a.country_id,a.unit_id,a.starts_at,a.ends_at,a.accepted_at,a.revoked_at,(a.accepted_at IS NOT NULL AND a.revoked_at IS NULL AND a.starts_at<=statement_timestamp() AND a.ends_at>statement_timestamp())
 FROM public.dc08e_appointments a JOIN public.dc08e_positions p ON p.scope=a.scope AND p.code=a.code
 WHERE a.user_id=edenlife_private.dc08_actor() ORDER BY a.issued_at DESC
$$;
CREATE FUNCTION public.dc08e_context() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT jsonb_build_object(
 'dg',edenlife_private.dc08e_dg(),
 'countries',COALESCE((SELECT jsonb_agg(jsonb_build_object('id',c.id,'name',c.name,'can_nominate_commission',edenlife_private.dc08e_commission_manager(c.id)) ORDER BY c.name)
 FROM public.dc08_countries c WHERE edenlife_private.dc08e_country_supervision(c.id) OR edenlife_private.dc08e_has('independent','SSNCP',c.id)
 OR EXISTS(SELECT 1 FROM public.dc08_units u WHERE u.country_id=c.id AND u.level=1 AND edenlife_private.dc08e_pastor_supervision(c.id,u.id))), '[]'::jsonb),
 'units',COALESCE((SELECT jsonb_agg(jsonb_build_object('id',u.id,'country_id',u.country_id,'name',u.name) ORDER BY u.name) FROM public.dc08_units u
 WHERE u.level=1 AND edenlife_private.dc08e_pastor_supervision(u.country_id,u.id)), '[]'::jsonb),
 'positions',COALESCE((SELECT jsonb_agg(jsonb_build_object('scope',p.scope,'code',p.code,'title',p.title_fr) ORDER BY p.scope,p.code) FROM public.dc08e_positions p
 WHERE edenlife_private.dc08e_dg() OR (p.scope='commission' AND EXISTS(SELECT 1 FROM public.dc08_countries c WHERE edenlife_private.dc08e_commission_manager(c.id)))), '[]'::jsonb))
$$;
CREATE FUNCTION public.dc08e_appointment_register(p_limit integer DEFAULT 50,p_offset integer DEFAULT 0) RETURNS TABLE(id uuid,scope text,code text,country_id uuid,unit_id uuid,user_id uuid,starts_at timestamptz,ends_at timestamptz,accepted_at timestamptz,revoked_at timestamptz,expires_at timestamptz,is_active boolean)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT a.id,a.scope,a.code,a.country_id,a.unit_id,a.user_id,a.starts_at,a.ends_at,a.accepted_at,a.revoked_at,a.expires_at,(a.accepted_at IS NOT NULL AND a.revoked_at IS NULL AND a.starts_at<=statement_timestamp() AND a.ends_at>statement_timestamp())
 FROM public.dc08e_appointments a WHERE edenlife_private.dc08e_dg() OR (a.scope='commission' AND edenlife_private.dc08e_commission_manager(a.country_id))
 ORDER BY a.issued_at DESC,a.id LIMIT least(greatest(coalesce(p_limit,50),1),100) OFFSET greatest(coalesce(p_offset,0),0)
$$;
DO $$ DECLARE f regprocedure; BEGIN FOR f IN SELECT p.oid::regprocedure FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname IN ('public','edenlife_private') AND left(p.proname,6)='dc08e_' LOOP
 EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC,anon,authenticated',f); END LOOP; END $$;
GRANT EXECUTE ON FUNCTION public.dc08e_pastor_directory() TO anon,authenticated;
GRANT EXECUTE ON FUNCTION public.dc08e_nominate(text,text,uuid,uuid,uuid,timestamptz,timestamptz),public.dc08e_accept(text),public.dc08e_revoke(uuid,text),public.dc08e_pastor_apply(uuid,text,boolean),public.dc08e_pastor_action(uuid,integer,text,text),public.dc08e_my_pastor_application(),public.dc08e_commission_queue(uuid,integer,integer),public.dc08e_pastor_metrics(uuid),public.dc08e_report_overview(uuid,date),public.dc08e_internal_reports(uuid,date,integer,integer),public.dc08e_my_appointments(),public.dc08e_context(),public.dc08e_appointment_register(integer,integer) TO authenticated;
COMMIT;
