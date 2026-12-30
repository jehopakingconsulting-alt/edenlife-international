-- DC-09B. Preview only. No changes to appointments or access controls.
create table edenlife_private.b_cases(
 id uuid primary key default gen_random_uuid(), applicant uuid not null references public.profiles(id),
 area text not null, job text not null, country uuid references public.dc08_countries(id),
 unit uuid references public.dc08_units(id), motivation text not null check(length(trim(motivation)) between 30 and 1800),
 stage text not null default 'submitted', interview timestamptz, trained timestamptz,
 created timestamptz not null default now(), changed timestamptz not null default now(),
 history jsonb not null default '[]', cv bytea not null, proof bytea);
create unique index b_open on edenlife_private.b_cases(applicant,area,job,country,unit) nulls not distinct where stage not in ('rejected','withdrawn');
alter table edenlife_private.b_cases enable row level security;
revoke all on edenlife_private.b_cases from public,anon,authenticated;
create function edenlife_private.b_pdf(d text) returns bytea language plpgsql immutable strict set search_path='' as $$
declare b bytea;
begin
 if length(d)>480000 then raise exception 'size';end if;
 b:=decode(d,'base64');
 if length(b) not between 16 and 350000 or substring(b from 1 for 5)<>convert_to('%PDF-','UTF8') or
 position(convert_to('%%EOF','UTF8') in substring(b from greatest(length(b)-63,1)))=0 then raise exception 'pdf';end if;
 return b;
end $$;
revoke all on function edenlife_private.b_pdf(text) from public,anon,authenticated;

create function public.dc09b_people(op text,p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 a uuid; dg boolean; r edenlife_private.b_cases; reviewer boolean;
 v_area text:=p->>'area'; v_job text:=p->>'job'; c uuid:=nullif(p->>'country','')::uuid; u uuid:=nullif(p->>'unit','')::uuid;
 reason text:=trim(coalesce(p->>'reason','')); next_stage text;
begin
 if op not in ('list','cv','proof') then perform edenlife_private.dc08_lock();end if;
 a:=edenlife_private.dc08_actor(); dg:=coalesce(edenlife_private.dc08e_dg(),false);
 if a is null then raise exception 'denied';end if;
 if op='list' then
 return jsonb_build_object(
 'countries',(select jsonb_agg(jsonb_build_object('id',id,'name',name,'iso_code',iso_code)) from public.dc08_countries),
 'units',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'level',level,'country',country_id) order by name) from public.dc08_units),'[]'),
 'cases',coalesce((select jsonb_agg(jsonb_build_object(
 'id',b.id,'own',b.applicant=a,'dg',dg and a<>b.applicant,'name',concat_ws(' ',pr.first_name,pr.last_name),
 'recipient',case when a<>b.applicant and b.stage='trained' then b.applicant end,
 'email',case when a<>b.applicant and b.stage in ('approved','trained') and au.email_confirmed_at is not null then au.email end,
 'area',b.area,'job',b.job,'country',ct.name,'unit',un.name,'motivation',motivation,'proof',proof is not null,
 'stage',stage,'interview',interview,'created',b.created,'history',(select jsonb_agg(e-'actor' order by n) from jsonb_array_elements(history) with ordinality h(e,n)),
 'active',trained is not null and (exists(select 1 from public.dc08_mandates m join public.dc08_slots s on s.id=m.slot_id
 where m.user_id=b.applicant and m.revoked_at is null and m.granted_at>=trained and s.unit_id=b.unit and s.country_id=b.country and s.position_code=b.job and b.area='level'||s.level)
 or exists(select 1 from public.dc08e_appointments ap where ap.user_id=b.applicant and ap.scope=b.area and ap.code=b.job and ap.country_id is not distinct from b.country and ap.unit_id is not distinct from b.unit and ap.revoked_at is null and ap.accepted_at>=trained and now()>=ap.starts_at and now()<ap.ends_at)))
 order by b.changed desc) from edenlife_private.b_cases b join public.profiles pr on pr.id=b.applicant join auth.users au on au.id=b.applicant
 left join public.dc08_countries ct on ct.id=b.country left join public.dc08_units un on un.id=b.unit
 where (b.applicant=a or (b.stage not in ('withdrawn','rejected') and (dg or (b.area in ('level1','level2','level3','commission') and edenlife_private.dc08_authority(b.country,false) is not null))))),'[]'));
 end if;
 if op='submit' then
 if not exists(select 1 from public.dc08_slots s where s.unit_id=u and s.country_id=c and s.position_code=v_job and v_area='level'||s.level)
 and not exists(select 1 from public.dc08e_positions x where x.scope=v_area and x.code=v_job and
 ((v_area='international' and c is null and u is null) or (v_area in ('national','independent') and c is not null and u is null)
 or (v_area='commission' and exists(select 1 from public.dc08_units z where z.id=u and z.country_id=c and z.level=1)))) then raise exception 'position';end if;
 insert into edenlife_private.b_cases(applicant,area,job,country,unit,motivation,cv,proof)
 values(a,v_area,v_job,c,u,p->>'motivation',edenlife_private.b_pdf(p->>'cv'),edenlife_private.b_pdf(p->>'proof')) returning * into r;
 return to_jsonb(r.id);
 end if;
 select * into r from edenlife_private.b_cases where id=(p->>'id')::uuid;
 if not found then raise exception 'denied';end if;
 reviewer:=a<>r.applicant and (dg or (r.area in ('level1','level2','level3','commission') and edenlife_private.dc08_authority(r.country,false) is not null));
 if op in ('cv','proof') and (a=r.applicant or (reviewer and r.stage not in ('withdrawn','rejected'))) then
 return to_jsonb(encode(case when op='cv' then r.cv else r.proof end,'base64'));end if;
 if r.stage is distinct from p->>'stage' or length(reason)>600 then raise exception 'stale';end if;
 if reviewer and op='shortlisted' and r.stage='submitted' then next_stage:=op;
 elsif reviewer and op='interview' and r.stage='shortlisted' then
 r.interview:=(p->>'date')::timestamptz;
 if r.interview is null or r.interview<=now() or r.interview>now()+interval '1 year' then raise exception 'date';end if;
 next_stage:=op;
 elsif reviewer and op='recommended' and r.stage='interview' and r.interview<=now() and length(reason)>=10 then next_stage:=op;
 elsif reviewer and dg and op='approved' and r.stage='recommended' then next_stage:=op;
 elsif reviewer and op='rejected' and length(reason)>=10 and (r.stage in ('submitted','shortlisted','interview') or (dg and r.stage='recommended')) then next_stage:=op;
 elsif a=r.applicant and op='accepted' and r.stage='approved' then next_stage:=op;
 elsif a=r.applicant and op='trained' and r.stage='accepted' and p->>'privacy'='restricted' and p->>'report'='monthly' and p->>'read'='yes' then next_stage:=op;r.trained:=now();
 elsif a=r.applicant and op='withdrawn' and r.stage not in ('rejected','trained','withdrawn') then next_stage:=op;
 else raise exception 'denied';end if;
 update edenlife_private.b_cases set stage=next_stage,interview=r.interview,trained=r.trained,changed=now(),
 history=history||jsonb_build_array(jsonb_build_object('actor',a,'stage',next_stage,'at',now(),'reason',reason)) where id=r.id;
 return to_jsonb(r.id);
end $$;
revoke all on function public.dc09b_people(text,jsonb) from public,anon,authenticated;
grant execute on function public.dc09b_people(text,jsonb) to authenticated;
