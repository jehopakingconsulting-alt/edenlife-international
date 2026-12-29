-- DC-08A/B local candidate. Additive only. Do not apply remotely without approval.
BEGIN;
DO $$ BEGIN
 IF to_regprocedure('public.dc07d_transition_report(uuid,text,text,integer,text,text,text)') IS NULL
 OR to_regprocedure('edenlife_private.active_role()') IS NULL
 THEN RAISE EXCEPTION 'DC-07D prerequisite missing'; END IF;
END $$;

CREATE TABLE public.dc08_countries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), iso_code text NOT NULL UNIQUE CHECK(iso_code ~ '^[A-Z]{2}$'),
 name text NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 120)
);
CREATE TABLE public.dc08_units (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), country_id uuid NOT NULL REFERENCES public.dc08_countries(id),
 parent_id uuid, parent_level smallint, level smallint NOT NULL CHECK(level BETWEEN 1 AND 3),
 code text NOT NULL CHECK(code ~ '^[A-Z0-9_-]{1,32}$'), name text NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 120),
 UNIQUE(id,country_id,level), UNIQUE NULLS NOT DISTINCT(country_id,parent_id,code),
 FOREIGN KEY(parent_id,country_id,parent_level) REFERENCES public.dc08_units(id,country_id,level),
 CHECK ((level=1 AND parent_id IS NULL AND parent_level IS NULL) OR
 (level IN (2,3) AND parent_id IS NOT NULL AND parent_level IS NOT NULL AND parent_level=level-1))
);
-- Territorial levels 1/2/3 = department/region/sector. National is a separate country scope.
CREATE TABLE public.dc08_positions (
 code text PRIMARY KEY, level smallint NOT NULL CHECK(level BETWEEN 1 AND 3),
 title_fr text NOT NULL, provisional_code boolean NOT NULL DEFAULT false, UNIQUE(code,level)
);
CREATE TABLE public.dc08_slots (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), unit_id uuid NOT NULL, country_id uuid NOT NULL, level smallint NOT NULL,
 position_code text NOT NULL, UNIQUE(unit_id,position_code),
 FOREIGN KEY(unit_id,country_id,level) REFERENCES public.dc08_units(id,country_id,level),
 FOREIGN KEY(position_code,level) REFERENCES public.dc08_positions(code,level)
);
-- Bootstrap DG grants are deliberately EMPTY. Only a separately authorized DB administrator may bootstrap.
CREATE TABLE public.dc08_authorities (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id),
 kind text NOT NULL CHECK(kind IN ('dg','national_issuer')), country_id uuid REFERENCES public.dc08_countries(id),
 granted_by uuid REFERENCES public.profiles(id), granted_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 revoked_at timestamptz, revoked_by uuid REFERENCES public.profiles(id),
 CHECK ((kind='dg' AND country_id IS NULL AND granted_by IS NULL) OR (kind='national_issuer' AND country_id IS NOT NULL AND granted_by IS NOT NULL)),
 CHECK((revoked_at IS NULL)=(revoked_by IS NULL))
);
CREATE UNIQUE INDEX dc08_authority_active_uq ON public.dc08_authorities(user_id,kind,country_id) NULLS NOT DISTINCT WHERE revoked_at IS NULL;
CREATE TABLE public.dc08_invites (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slot_id uuid NOT NULL REFERENCES public.dc08_slots(id),
 recipient_id uuid NOT NULL REFERENCES public.profiles(id), issued_by uuid NOT NULL REFERENCES public.profiles(id),
 authority_id uuid NOT NULL REFERENCES public.dc08_authorities(id),
 code_digest bytea NOT NULL UNIQUE CHECK(octet_length(code_digest)=32), created_at timestamptz NOT NULL,
 expires_at timestamptz NOT NULL CHECK(expires_at=created_at+interval '72 hours'),
 used_at timestamptz, revoked_at timestamptz, revoked_by uuid REFERENCES public.profiles(id),
 CHECK(used_at IS NULL OR revoked_at IS NULL), CHECK((revoked_at IS NULL)=(revoked_by IS NULL))
);
CREATE TABLE public.dc08_mandates (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slot_id uuid NOT NULL REFERENCES public.dc08_slots(id),
 user_id uuid NOT NULL REFERENCES public.profiles(id), invite_id uuid NOT NULL UNIQUE REFERENCES public.dc08_invites(id),
 granted_at timestamptz NOT NULL, revoked_at timestamptz, revoked_by uuid REFERENCES public.profiles(id),
 revoke_reason text, CHECK((revoked_at IS NULL)=(revoked_by IS NULL)),
 CHECK((revoked_at IS NULL)=(revoke_reason IS NULL))
);
CREATE UNIQUE INDEX dc08_one_active_seat ON public.dc08_mandates(slot_id) WHERE revoked_at IS NULL;
CREATE INDEX dc08_mandates_user ON public.dc08_mandates(user_id) WHERE revoked_at IS NULL;
CREATE TABLE public.dc08_audit (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), actor_id uuid NOT NULL REFERENCES public.profiles(id),
 country_id uuid REFERENCES public.dc08_countries(id), action text NOT NULL CHECK(action IN ('delegate','revoke_delegate','issue','activate','revoke_invite','revoke_mandate')),
 target_id uuid NOT NULL, happened_at timestamptz NOT NULL DEFAULT clock_timestamp(), reason text
);
-- No authenticated direct writes; invitations (including digests) and authorities remain RPC/private only.
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['dc08_countries','dc08_units','dc08_positions','dc08_slots','dc08_authorities','dc08_invites','dc08_mandates','dc08_audit'] LOOP
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated',t);
 END LOOP;
END $$;
GRANT SELECT ON public.dc08_countries,public.dc08_units,public.dc08_positions,public.dc08_slots,public.dc08_mandates,public.dc08_audit TO authenticated;

-- Real authorization is separate from profile self-editable data and legacy role.
CREATE FUNCTION edenlife_private.dc08_actor() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT p.id FROM public.profiles p JOIN auth.users u ON u.id=p.id JOIN public.account_access a ON a.user_id=p.id
 WHERE p.id=auth.uid() AND p.status='active' AND u.email_confirmed_at IS NOT NULL AND auth.jwt()->>'aal'='aal2'
$$;
CREATE FUNCTION edenlife_private.dc08_authority_valid(p_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS(SELECT 1 FROM public.dc08_authorities a JOIN public.profiles p ON p.id=a.user_id JOIN auth.users u ON u.id=p.id JOIN public.account_access aa ON aa.user_id=p.id
 WHERE a.id=p_id AND a.revoked_at IS NULL AND p.status='active' AND u.email_confirmed_at IS NOT NULL
 AND ((a.kind='dg' AND aa.role='executive_management') OR (a.kind='national_issuer' AND aa.role IN ('coordinator','administrator'))))
$$;
CREATE FUNCTION edenlife_private.dc08_authority(p_country uuid,p_dg_only boolean DEFAULT false) RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT a.id FROM public.dc08_authorities a WHERE a.user_id=edenlife_private.dc08_actor() AND edenlife_private.dc08_authority_valid(a.id)
 AND (a.kind='dg' OR (NOT p_dg_only AND a.kind='national_issuer' AND a.country_id=p_country))
 ORDER BY CASE WHEN a.kind='dg' THEN 0 ELSE 1 END LIMIT 1
$$;
CREATE FUNCTION edenlife_private.dc08_country_visible(p_country uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT edenlife_private.dc08_authority(p_country) IS NOT NULL OR EXISTS(SELECT 1 FROM public.dc08_mandates m JOIN public.dc08_slots s ON s.id=m.slot_id WHERE m.user_id=edenlife_private.dc08_actor() AND m.revoked_at IS NULL AND s.country_id=p_country)
$$;
CREATE FUNCTION edenlife_private.dc08_unit_visible(p_unit uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 WITH RECURSIVE ancestors AS (
 SELECT u.id,u.parent_id,u.country_id FROM public.dc08_units u WHERE u.id=p_unit
 UNION ALL SELECT u.id,u.parent_id,u.country_id FROM public.dc08_units u JOIN ancestors a ON a.parent_id=u.id
 ), own_units AS (
 SELECT s.unit_id FROM public.dc08_mandates m JOIN public.dc08_slots s ON s.id=m.slot_id
 WHERE m.user_id=edenlife_private.dc08_actor() AND m.revoked_at IS NULL
 )
 SELECT EXISTS(SELECT 1 FROM ancestors a WHERE edenlife_private.dc08_authority(a.country_id) IS NOT NULL)
 OR EXISTS(SELECT 1 FROM own_units o WHERE o.unit_id=p_unit)
 -- Directory visibility deliberately restricts ordinary mandate holders to their own unit, until oversight matrix is ratified.
$$;
CREATE FUNCTION edenlife_private.dc08_audit(p_actor uuid,p_country uuid,p_action text,p_target uuid,p_reason text DEFAULT NULL) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
 INSERT INTO public.dc08_audit(actor_id,country_id,action,target_id,reason) VALUES(p_actor,p_country,p_action,p_target,p_reason)
$$;
-- Serialize governance actions; free-tier volume is small. This also prevents delegate-revocation/activation races.
CREATE FUNCTION edenlife_private.dc08_lock() RETURNS void LANGUAGE sql SET search_path='' AS $$ SELECT pg_advisory_xact_lock(584081,1) $$;

CREATE POLICY dc08_country_read ON public.dc08_countries FOR SELECT TO authenticated USING(edenlife_private.dc08_country_visible(id));
CREATE POLICY dc08_unit_read ON public.dc08_units FOR SELECT TO authenticated USING(edenlife_private.dc08_unit_visible(id));
CREATE POLICY dc08_position_read ON public.dc08_positions FOR SELECT TO authenticated USING(edenlife_private.dc08_actor() IS NOT NULL AND (EXISTS(SELECT 1 FROM public.dc08_mandates m WHERE m.user_id=edenlife_private.dc08_actor() AND m.revoked_at IS NULL) OR edenlife_private.dc08_authority(NULL,true) IS NOT NULL OR EXISTS(SELECT 1 FROM public.dc08_countries c WHERE edenlife_private.dc08_authority(c.id) IS NOT NULL)));
CREATE POLICY dc08_slot_read ON public.dc08_slots FOR SELECT TO authenticated USING(edenlife_private.dc08_unit_visible(unit_id));
CREATE POLICY dc08_mandate_read ON public.dc08_mandates FOR SELECT TO authenticated USING( revoked_at IS NULL AND user_id=edenlife_private.dc08_actor() OR EXISTS(SELECT 1 FROM public.dc08_slots s WHERE s.id=slot_id AND edenlife_private.dc08_authority(s.country_id) IS NOT NULL));
CREATE POLICY dc08_audit_read ON public.dc08_audit FOR SELECT TO authenticated USING(edenlife_private.dc08_authority(country_id) IS NOT NULL);

CREATE FUNCTION public.dc08_delegate_national(p_user uuid,p_country uuid) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid; target uuid;
BEGIN
 PERFORM edenlife_private.dc08_lock(); actor:=edenlife_private.dc08_actor();
 IF edenlife_private.dc08_authority(NULL,true) IS NULL OR p_user IS NULL OR p_user=actor OR p_country IS NULL
 OR NOT EXISTS(SELECT 1 FROM public.profiles p JOIN auth.users u ON u.id=p.id JOIN public.account_access a ON a.user_id=p.id WHERE p.id=p_user AND p.status='active' AND u.email_confirmed_at IS NOT NULL AND a.role IN ('coordinator','administrator'))
 THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 INSERT INTO public.dc08_authorities(user_id,kind,country_id,granted_by) VALUES(p_user,'national_issuer',p_country,actor) RETURNING id INTO target;
 PERFORM edenlife_private.dc08_audit(actor,p_country,'delegate',target); RETURN target;
END $$;
CREATE FUNCTION public.dc08_revoke_national(p_id uuid,p_reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid; r public.dc08_authorities%ROWTYPE;
BEGIN
 PERFORM edenlife_private.dc08_lock(); actor:=edenlife_private.dc08_actor();
 IF edenlife_private.dc08_authority(NULL,true) IS NULL OR length(trim(coalesce(p_reason,''))) NOT BETWEEN 1 AND 1000 THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 SELECT * INTO r FROM public.dc08_authorities WHERE id=p_id AND kind='national_issuer' AND revoked_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 UPDATE public.dc08_authorities SET revoked_at=clock_timestamp(),revoked_by=actor WHERE id=r.id;
 WITH canceled AS (UPDATE public.dc08_invites SET revoked_at=clock_timestamp(),revoked_by=actor WHERE authority_id=r.id AND used_at IS NULL AND revoked_at IS NULL RETURNING id)
 INSERT INTO public.dc08_audit(actor_id,country_id,action,target_id,reason) SELECT actor,r.country_id,'revoke_invite',id,'Delegation revoked' FROM canceled;
 PERFORM edenlife_private.dc08_audit(actor,r.country_id,'revoke_delegate',r.id,trim(p_reason));
END $$;

CREATE FUNCTION public.dc08_issue_invite(p_slot uuid,p_recipient uuid) RETURNS TABLE(invite_id uuid,access_code text,expires_at timestamptz) LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid; s public.dc08_slots%ROWTYPE; authority uuid; token text; t timestamptz; target uuid;
BEGIN
 PERFORM edenlife_private.dc08_lock(); actor:=edenlife_private.dc08_actor(); SELECT * INTO s FROM public.dc08_slots WHERE id=p_slot;
 authority:=edenlife_private.dc08_authority(s.country_id);
 IF s.id IS NULL OR authority IS NULL OR p_recipient IS NULL OR p_recipient=actor
 OR NOT EXISTS(SELECT 1 FROM public.profiles p JOIN auth.users u ON u.id=p.id JOIN public.account_access a ON a.user_id=p.id WHERE p.id=p_recipient AND p.status='active' AND u.email_confirmed_at IS NOT NULL)
 OR EXISTS(SELECT 1 FROM public.dc08_mandates m WHERE m.slot_id=p_slot AND m.revoked_at IS NULL)
 THEN RAISE EXCEPTION 'Not authorized or seat unavailable' USING ERRCODE='42501'; END IF;
 t:=clock_timestamp();
 WITH canceled AS (UPDATE public.dc08_invites i SET revoked_at=t,revoked_by=actor WHERE i.slot_id=p_slot AND i.used_at IS NULL AND i.revoked_at IS NULL RETURNING i.id)
 INSERT INTO public.dc08_audit(actor_id,country_id,action,target_id,reason) SELECT actor,s.country_id,'revoke_invite',id,'Invitation replaced' FROM canceled;
 -- 244 random bits (two independent v4 UUIDs); never persist the plaintext code.
 token:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
 INSERT INTO public.dc08_invites(slot_id,recipient_id,issued_by,authority_id,code_digest,created_at,expires_at)
 VALUES(p_slot,p_recipient,actor,authority,sha256(convert_to(token,'UTF8')),t,t+interval '72 hours') RETURNING id INTO target;
 PERFORM edenlife_private.dc08_audit(actor,s.country_id,'issue',target);
 RETURN QUERY SELECT target,token,t+interval '72 hours';
END $$;
CREATE FUNCTION public.dc08_activate_invite(p_code text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid; r public.dc08_invites%ROWTYPE; s public.dc08_slots%ROWTYPE; target uuid; t timestamptz;
BEGIN
 PERFORM edenlife_private.dc08_lock(); actor:=edenlife_private.dc08_actor(); t:=clock_timestamp();
 IF actor IS NULL OR p_code IS NULL OR p_code !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'Invalid code or authorization' USING ERRCODE='42501'; END IF;
 SELECT * INTO r FROM public.dc08_invites WHERE code_digest=sha256(convert_to(p_code,'UTF8'));
 IF NOT FOUND OR r.recipient_id<>actor OR r.used_at IS NOT NULL OR r.revoked_at IS NOT NULL OR t>=r.expires_at
 OR NOT edenlife_private.dc08_authority_valid(r.authority_id)
 OR EXISTS(SELECT 1 FROM public.dc08_mandates m WHERE m.slot_id=r.slot_id AND m.revoked_at IS NULL)
 THEN RAISE EXCEPTION 'Invalid code or authorization' USING ERRCODE='42501'; END IF;
 SELECT * INTO s FROM public.dc08_slots WHERE id=r.slot_id;
 INSERT INTO public.dc08_mandates(slot_id,user_id,invite_id,granted_at) VALUES(r.slot_id,actor,r.id,t) RETURNING id INTO target;
 UPDATE public.dc08_invites SET used_at=t WHERE id=r.id;
 PERFORM edenlife_private.dc08_audit(actor,s.country_id,'activate',target);
 RETURN target;
END $$;
CREATE FUNCTION public.dc08_revoke_invite(p_id uuid,p_reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid; r public.dc08_invites%ROWTYPE; c uuid;
BEGIN
 PERFORM edenlife_private.dc08_lock(); actor:=edenlife_private.dc08_actor();
 SELECT * INTO r FROM public.dc08_invites WHERE id=p_id AND used_at IS NULL AND revoked_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 SELECT country_id INTO c FROM public.dc08_slots WHERE id=r.slot_id;
 IF edenlife_private.dc08_authority(c) IS NULL OR length(trim(coalesce(p_reason,''))) NOT BETWEEN 1 AND 1000 THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 UPDATE public.dc08_invites SET revoked_at=clock_timestamp(),revoked_by=actor WHERE id=r.id;
 PERFORM edenlife_private.dc08_audit(actor,c,'revoke_invite',r.id,trim(p_reason));
END $$;
CREATE FUNCTION public.dc08_revoke_mandate(p_id uuid,p_reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid; r public.dc08_mandates%ROWTYPE; c uuid;
BEGIN
 PERFORM edenlife_private.dc08_lock(); actor:=edenlife_private.dc08_actor();
 SELECT * INTO r FROM public.dc08_mandates WHERE id=p_id AND revoked_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 SELECT country_id INTO c FROM public.dc08_slots WHERE id=r.slot_id;
 IF edenlife_private.dc08_authority(c) IS NULL OR r.user_id=actor OR length(trim(coalesce(p_reason,''))) NOT BETWEEN 1 AND 1000 THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 UPDATE public.dc08_mandates SET revoked_at=clock_timestamp(),revoked_by=actor,revoke_reason=trim(p_reason) WHERE id=r.id;
 PERFORM edenlife_private.dc08_audit(actor,c,'revoke_mandate',r.id,trim(p_reason));
END $$;

-- RPC listing exposes only pending invite metadata and no digest.
CREATE FUNCTION public.dc08_list_invites(p_country uuid) RETURNS TABLE(invite_id uuid,slot_id uuid,recipient_id uuid,issued_by uuid,created_at timestamptz,expires_at timestamptz,used_at timestamptz,revoked_at timestamptz)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT i.id,i.slot_id,i.recipient_id,i.issued_by,i.created_at,i.expires_at,i.used_at,i.revoked_at
 FROM public.dc08_invites i JOIN public.dc08_slots s ON s.id=i.slot_id WHERE s.country_id=p_country AND edenlife_private.dc08_authority(p_country) IS NOT NULL
 ORDER BY i.created_at DESC
$$;

DO $$ DECLARE f regprocedure; BEGIN
 FOR f IN SELECT p.oid::regprocedure FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname IN ('public','edenlife_private') AND p.proname LIKE 'dc08_%' LOOP
  EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated',f);
 END LOOP;
END $$;
GRANT EXECUTE ON FUNCTION edenlife_private.dc08_actor(),edenlife_private.dc08_authority(uuid,boolean),edenlife_private.dc08_country_visible(uuid),edenlife_private.dc08_unit_visible(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.dc08_delegate_national(uuid,uuid),public.dc08_revoke_national(uuid,text),public.dc08_issue_invite(uuid,uuid),public.dc08_activate_invite(text),public.dc08_revoke_invite(uuid,text),public.dc08_revoke_mandate(uuid,text),public.dc08_list_invites(uuid) TO authenticated;

-- Approved design catalog only; no user, delegation or mandate created.
INSERT INTO public.dc08_positions(code,level,title_fr,provisional_code) VALUES
('CD',1,'Coordonnateur(trice) départemental(e)',false),('SDRH',1,'Secrétaire et directeur(trice) des ressources humaines',false),
('RAFA',1,'Responsable des affaires financières et administratives',false),('RDS',1,'Responsable du développement stratégique',false),
('RPP',1,'Responsable des prospectus et des projets',false),('RCRP',1,'Responsable de la communication et des relations publiques',true),
('RDP',1,'Responsable de la planification',false),('RDD',1,'Responsable des distributions',false),('RDL',1,'Responsable de la logistique',false),
('CR',2,'Coordonnateur(trice) régional(e)',false),('SR',2,'Secrétaire régional(e)',false),('RDC',2,'Responsable de la communication',false),
('TR',2,'Trésorier(ère)',false),('DR',2,'Délégué(e)',true),('ALS',3,'Agent de liaison sectoriel',false),('PP',3,'Porte-parole',true),('SS',3,'Secrétaire',true);
INSERT INTO public.dc08_countries(iso_code,name) VALUES('HT','Haïti');
INSERT INTO public.dc08_units(country_id,level,code,name)
 SELECT c.id,1,v.code,v.name FROM public.dc08_countries c CROSS JOIN (VALUES
 ('OUEST1','Ouest 1'),('OUEST2','Ouest 2'),('NORD','Nord'),('NORD_EST','Nord-Est'),('NORD_OUEST','Nord-Ouest'),('SUD','Sud'),('SUD_EST','Sud-Est'),('NIPPES','Nippes'),('GRAND_ANSE','Grand’Anse'),('CENTRE','Centre'),('ARTIBONITE','Artibonite')) AS v(code,name) WHERE c.iso_code='HT';
INSERT INTO public.dc08_slots(unit_id,country_id,level,position_code)
 SELECT u.id,u.country_id,u.level,p.code FROM public.dc08_units u JOIN public.dc08_positions p ON p.level=u.level;
COMMIT;
