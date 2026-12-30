begin;
create temp table actors(id uuid, dg boolean);
insert into actors values(gen_random_uuid(),false);
create function pg_temp.dc08_actor() returns uuid language sql as $$select id from pg_temp.actors$$;
create function pg_temp.dc08e_dg() returns boolean language sql as $$select dg from pg_temp.actors$$;
create function pg_temp.dc08_authority(uuid,boolean) returns uuid language sql as $$select null::uuid$$;
create function pg_temp.dc08_lock() returns void language plpgsql as $$begin return;end$$;
create temp table fakes(id uuid,first_name text,last_name text,email text,email_confirmed_at timestamptz);
insert into fakes select id,'A','Example','a@example.invalid',now() from actors;
-- DC-09B. Preview only. No changes to appointments or access controls.
create temp table pg_temp.b_cases(
 id uuid primary key default gen_random_uuid(), applicant uuid not null ,
 area text not null, job text not null, country uuid ,
 unit uuid , motivation text not null check(length(trim(motivation)) between 30 and 1800),
 stage text not null default 'submitted', interview timestamptz, trained timestamptz,
 created timestamptz not null default now(), changed timestamptz not null default now(),
 history jsonb not null default '[]', cv bytea not null, proof bytea);
create unique index b_open on pg_temp.b_cases(applicant,area,job,country,unit) nulls not distinct where stage not in ('rejected','withdrawn');
alter table pg_temp.b_cases enable row level security;
revoke all on pg_temp.b_cases from public,anon,authenticated;
create function pg_temp.b_pdf(d text) returns bytea language plpgsql immutable strict set search_path='' as $$
declare b bytea;
begin
 if length(d)>480000 then raise exception 'size';end if;
 b:=decode(d,'base64');
 if length(b) not between 16 and 350000 or substring(b from 1 for 5)<>convert_to('%PDF-','UTF8') or
 position(convert_to('%%EOF','UTF8') in substring(b from greatest(length(b)-63,1)))=0 then raise exception 'pdf';end if;
 return b;
end $$;
revoke all on function pg_temp.b_pdf(text) from public,anon,authenticated;

create function pg_temp.dc09b_people(op text,p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 a uuid; dg boolean; r pg_temp.b_cases; reviewer boolean;
 v_area text:=p->>'area'; v_job text:=p->>'job'; c uuid:=nullif(p->>'country','')::uuid; u uuid:=nullif(p->>'unit','')::uuid;
 reason text:=trim(coalesce(p->>'reason','')); next_stage text;
begin
 if op not in ('list','cv','proof') then perform pg_temp.dc08_lock();end if;
 a:=pg_temp.dc08_actor(); dg:=coalesce(pg_temp.dc08e_dg(),false);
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
 order by b.changed desc) from pg_temp.b_cases b join pg_temp.fakes pr on pr.id=b.applicant join pg_temp.fakes au on au.id=b.applicant
 left join public.dc08_countries ct on ct.id=b.country left join public.dc08_units un on un.id=b.unit
 where (b.applicant=a or (b.stage not in ('withdrawn','rejected') and (dg or (b.area in ('level1','level2','level3','commission') and pg_temp.dc08_authority(b.country,false) is not null))))),'[]'));
 end if;
 if op='submit' then
 if not exists(select 1 from public.dc08_slots s where s.unit_id=u and s.country_id=c and s.position_code=v_job and v_area='level'||s.level)
 and not exists(select 1 from public.dc08e_positions x where x.scope=v_area and x.code=v_job and
 ((v_area='international' and c is null and u is null) or (v_area in ('national','independent') and c is not null and u is null)
 or (v_area='commission' and exists(select 1 from public.dc08_units z where z.id=u and z.country_id=c and z.level=1)))) then raise exception 'position';end if;
 insert into pg_temp.b_cases(applicant,area,job,country,unit,motivation,cv,proof)
 values(a,v_area,v_job,c,u,p->>'motivation',pg_temp.b_pdf(p->>'cv'),pg_temp.b_pdf(p->>'proof')) returning * into r;
 return to_jsonb(r.id);
 end if;
 select * into r from pg_temp.b_cases where id=(p->>'id')::uuid;
 if not found then raise exception 'denied';end if;
 reviewer:=a<>r.applicant and (dg or (r.area in ('level1','level2','level3','commission') and pg_temp.dc08_authority(r.country,false) is not null));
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
 update pg_temp.b_cases set stage=next_stage,interview=r.interview,trained=r.trained,changed=now(),
 history=history||jsonb_build_array(jsonb_build_object('actor',a,'stage',next_stage,'at',now(),'reason',reason)) where id=r.id;
 return to_jsonb(r.id);
end $$;
revoke all on function pg_temp.dc09b_people(text,jsonb) from public,anon,authenticated;
grant execute on function pg_temp.dc09b_people(text,jsonb) to authenticated;
-- DC-09C • Preview • internal learning records only
create temp table pg_temp.c_learning(
 ref uuid primary key, learner uuid not null ,
 area text not null, job text not null, edition int not null default 1,
 attempts integer not null check(attempts>0), marks boolean[] not null,
 assessed timestamptz not null default now(), certificate uuid unique,
 check(cardinality(marks)=4 and array_position(marks,null) is null),
 check((certificate is not null)=(false<>all(marks))));
alter table pg_temp.c_learning enable row level security;
revoke all on pg_temp.c_learning from public, anon, authenticated;
create index c_learner on pg_temp.c_learning(learner);
create temp view pg_temp.c_targets as
 select id as ref,applicant as learner,area,job,country,unit,true as onboarding,stage from pg_temp.b_cases where stage in ('accepted','trained')
;
revoke all on pg_temp.c_targets from public,anon,authenticated;
create function pg_temp.c_check_training() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.stage='trained' and old.stage is distinct from new.stage and not exists(
 select 1 from pg_temp.c_learning where ref=new.id and learner=new.applicant and area=new.area and job=new.job and certificate is not null)
 then raise exception 'academy_required';end if;
 return new;
end $$;
revoke all on function pg_temp.c_check_training() from public,anon,authenticated;
create trigger dc09c_training before update of stage on pg_temp.b_cases for each row execute function pg_temp.c_check_training();
create function pg_temp.dc09c_academy(p_ref uuid default null,answers jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 me uuid; dg boolean; course pg_temp.c_targets%rowtype; results boolean[]; passed boolean;
begin
 if answers is not null then perform pg_temp.dc08_lock();end if;
 me:=pg_temp.dc08_actor();dg:=coalesce(pg_temp.dc08e_dg(),false);
 if me is null then raise exception 'denied';end if;
 if answers is not null then
 select * into course from pg_temp.c_targets where ref=p_ref and learner=me;
 if not found or jsonb_typeof(answers)<>'object' or not (answers ?& array['privacy','report','scope','task']) then raise exception 'denied';end if;
 results:=array[coalesce(answers->>'privacy','')='restricted',coalesce(answers->>'report','')='monthly',
 coalesce(answers->>'scope','')='refer',coalesce(answers->>'task','')=course.job];
 passed:=false<>all(results);
 insert into pg_temp.c_learning as prev(ref,learner,area,job,attempts,marks,certificate)
 values(p_ref,me,course.area,course.job,1,results,case when passed then gen_random_uuid() end)
 on conflict(ref) do update set attempts=prev.attempts+1,marks=excluded.marks,assessed=now(),certificate=excluded.certificate
 where prev.certificate is null and prev.learner=me and prev.job=course.job and prev.area=course.area;
 if not found then raise exception 'completed';end if;
 if passed and course.onboarding and course.stage='accepted' then
 perform pg_temp.dc09b_people('trained',jsonb_build_object('id',p_ref,'stage','accepted','privacy','restricted','report','monthly','read','yes'));
 end if;
 return to_jsonb(passed);
 end if;
 return coalesce((select jsonb_agg(jsonb_build_object(
 'ref',t.ref,'own',t.learner=me,'name',concat_ws(' ',pr.first_name,pr.last_name),'area',t.area,'job',t.job,
 'country',c.name,'unit',u.name,'onboarding',t.onboarding,'attempts',coalesce(l.attempts,0),
 'marks',l.marks,'assessed',l.assessed,'certificate',l.certificate)
 order by (t.learner=me) desc,pr.last_name,t.ref)
 from pg_temp.c_targets t join pg_temp.fakes pr on pr.id=t.learner
 left join public.dc08_countries c on c.id=t.country left join public.dc08_units u on u.id=t.unit
 left join pg_temp.c_learning l on l.ref=t.ref and l.learner=t.learner and l.area=t.area and l.job=t.job
 where (p_ref is null or t.ref=p_ref) and (t.learner=me or dg or
 (t.area in ('commission','level1','level2','level3') and pg_temp.dc08_authority(t.country,false) is not null))),'[]'::jsonb);
end $$;
revoke all on function pg_temp.dc09c_academy(uuid,jsonb) from public,anon,authenticated;
grant execute on function pg_temp.dc09c_academy(uuid,jsonb) to authenticated;
do $$
declare i jsonb; d jsonb; a uuid:=pg_temp.dc08_actor(); denied boolean;
begin
 i:=pg_temp.dc09b_people('submit',jsonb_build_object('area','international','job','PDG','motivation',repeat('x',40),'cv',encode(convert_to('%PDF-1.7 testing %%EOF','UTF8'),'base64')));
 d:=jsonb_build_object('id',i,'stage','submitted');
 assert jsonb_array_length(pg_temp.dc09b_people('list')->'cases')=1;
 update actors set dg=true;
 denied:=false;begin perform pg_temp.dc09b_people('shortlisted',d);exception when raise_exception then denied:=true;end;assert denied;
 update actors set dg=false,id=gen_random_uuid();
 assert jsonb_array_length(pg_temp.dc09b_people('list')->'cases')=0;
 denied:=false;begin perform pg_temp.dc09b_people('cv',d);exception when raise_exception then denied:=true;end;assert denied;
 update actors set dg=true;
 perform pg_temp.dc09b_people('shortlisted',d);
 perform pg_temp.dc09b_people('interview',d||jsonb_build_object('stage','shortlisted','date',now()+interval '1 day'));
 update pg_temp.b_cases set interview=now()-interval '1 day';
 perform pg_temp.dc09b_people('recommended',d||'{"stage":"interview","reason":"Test complet."}'::jsonb);
 perform pg_temp.dc09b_people('approved',d||'{"stage":"recommended"}'::jsonb);
 update actors set dg=false,id=a;
 perform pg_temp.dc09b_people('accepted',d||'{"stage":"approved"}'::jsonb);

 denied:=false;begin perform pg_temp.dc09b_people('trained',d||'{"stage":"accepted","privacy":"restricted","report":"monthly","read":"yes"}'::jsonb);exception when raise_exception then denied:=true;end;assert denied;
 update actors set id=gen_random_uuid();
 assert jsonb_array_length(pg_temp.dc09c_academy())=0;
 update actors set dg=true;
 assert jsonb_array_length(pg_temp.dc09c_academy())=1;
 denied:=false;begin perform pg_temp.dc09c_academy((d->>'id')::uuid,'{"privacy":"restricted","report":"monthly","scope":"refer","task":"PDG"}');exception when raise_exception then denied:=true;end;assert denied;
 update actors set dg=false,id=a;
 assert pg_temp.dc09c_academy((d->>'id')::uuid,'{"privacy":"restricted","report":"monthly","scope":"refer","task":"DOSA"}')='false'::jsonb;
 assert pg_temp.dc09b_people('list')#>>'{cases,0,stage}'='accepted';
 assert pg_temp.dc09c_academy((d->>'id')::uuid,'{"privacy":"restricted","report":"monthly","scope":"refer","task":"PDG"}')='true'::jsonb;
 assert pg_temp.dc09b_people('list')#>>'{cases,0,stage}'='trained';
 assert pg_temp.dc09c_academy()#>>'{0,certificate}' is not null;
 assert pg_temp.dc09c_academy()#>>'{0,attempts}'='2';
 denied:=false;begin perform pg_temp.dc09c_academy((d->>'id')::uuid,'{"privacy":"restricted","report":"monthly","scope":"refer","task":"PDG"}');exception when raise_exception then denied:=true;end;assert denied;
 assert pg_temp.dc09b_people('list')#>>'{cases,0,active}'='false';
end $$;
select 'passed' as checks;rollback;
