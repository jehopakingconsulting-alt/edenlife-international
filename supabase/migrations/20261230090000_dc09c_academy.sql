-- DC-09C • Preview • internal learning records only
create table edenlife_private.c_learning(
 ref uuid primary key, learner uuid not null references public.profiles(id),
 area text not null, job text not null, edition int not null default 1,
 attempts integer not null check(attempts>0), marks boolean[] not null,
 assessed timestamptz not null default now(), certificate uuid unique,
 check(cardinality(marks)=4 and array_position(marks,null) is null),
 check((certificate is not null)=(false<>all(marks))));
alter table edenlife_private.c_learning enable row level security;
revoke all on edenlife_private.c_learning from public, anon, authenticated;
create index c_learner on edenlife_private.c_learning(learner);
create view edenlife_private.c_targets as
 select id as ref,applicant as learner,area,job,country,unit,true as onboarding,stage from edenlife_private.b_cases where stage in ('accepted','trained')
 union all
 select m.id,m.user_id,'level'||s.level,s.position_code,s.country_id,s.unit_id,false,'active'
 from public.dc08_mandates m join public.dc08_slots s on s.id=m.slot_id where m.revoked_at is null and m.granted_at<=now()
 union all
 select id,user_id,scope,code,country_id,unit_id,false,'active' from public.dc08e_appointments
 where revoked_at is null and accepted_at is not null and starts_at<=now() and now()<ends_at;
revoke all on edenlife_private.c_targets from public,anon,authenticated;
create function edenlife_private.c_check_training() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.stage='trained' and old.stage is distinct from new.stage and not exists(
 select 1 from edenlife_private.c_learning where ref=new.id and learner=new.applicant and area=new.area and job=new.job and certificate is not null)
 then raise exception 'academy_required';end if;
 return new;
end $$;
revoke all on function edenlife_private.c_check_training() from public,anon,authenticated;
create trigger dc09c_training before update of stage on edenlife_private.b_cases for each row execute function edenlife_private.c_check_training();
create function public.dc09c_academy(p_ref uuid default null,answers jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 me uuid; dg boolean; course edenlife_private.c_targets%rowtype; results boolean[]; passed boolean;
begin
 if answers is not null then perform edenlife_private.dc08_lock();end if;
 me:=edenlife_private.dc08_actor();dg:=coalesce(edenlife_private.dc08e_dg(),false);
 if me is null then raise exception 'denied';end if;
 if answers is not null then
 select * into course from edenlife_private.c_targets where ref=p_ref and learner=me;
 if not found or jsonb_typeof(answers)<>'object' or not (answers ?& array['privacy','report','scope','task']) then raise exception 'denied';end if;
 results:=array[coalesce(answers->>'privacy','')='restricted',coalesce(answers->>'report','')='monthly',
 coalesce(answers->>'scope','')='refer',coalesce(answers->>'task','')=course.job];
 passed:=false<>all(results);
 insert into edenlife_private.c_learning as prev(ref,learner,area,job,attempts,marks,certificate)
 values(p_ref,me,course.area,course.job,1,results,case when passed then gen_random_uuid() end)
 on conflict(ref) do update set attempts=prev.attempts+1,marks=excluded.marks,assessed=now(),certificate=excluded.certificate
 where prev.certificate is null and prev.learner=me and prev.job=course.job and prev.area=course.area;
 if not found then raise exception 'completed';end if;
 if passed and course.onboarding and course.stage='accepted' then
 perform public.dc09b_people('trained',jsonb_build_object('id',p_ref,'stage','accepted','privacy','restricted','report','monthly','read','yes'));
 end if;
 return to_jsonb(passed);
 end if;
 return coalesce((select jsonb_agg(jsonb_build_object(
 'ref',t.ref,'own',t.learner=me,'name',concat_ws(' ',pr.first_name,pr.last_name),'area',t.area,'job',t.job,
 'country',c.name,'unit',u.name,'onboarding',t.onboarding,'attempts',coalesce(l.attempts,0),
 'marks',l.marks,'assessed',l.assessed,'certificate',l.certificate)
 order by (t.learner=me) desc,pr.last_name,t.ref)
 from edenlife_private.c_targets t join public.profiles pr on pr.id=t.learner
 left join public.dc08_countries c on c.id=t.country left join public.dc08_units u on u.id=t.unit
 left join edenlife_private.c_learning l on l.ref=t.ref and l.learner=t.learner and l.area=t.area and l.job=t.job
 where (p_ref is null or t.ref=p_ref) and (t.learner=me or dg or
 (t.area in ('commission','level1','level2','level3') and edenlife_private.dc08_authority(t.country,false) is not null))),'[]'::jsonb);
end $$;
revoke all on function public.dc09c_academy(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.dc09c_academy(uuid,jsonb) to authenticated;
