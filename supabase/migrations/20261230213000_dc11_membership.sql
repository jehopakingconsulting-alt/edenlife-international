-- V2 only. Applications are independent of user accounts and institutional roles.
create table edenlife_private.dc11_applications (
 id uuid primary key default gen_random_uuid(),
 unit_id uuid not null references public.dc08_units(id),
 full_name text not null, email text not null, city text not null,
 locale text not null check(locale in ('fr','en','es')),
 submitted_at timestamptz not null default now(),
 status text not null default 'pending' check(status in ('pending','approved','declined')),
 decided_by uuid, decided_at timestamptz, mandate_id uuid,
 check ((status='pending')=(decided_at is null))
);
create unique index dc11_open on edenlife_private.dc11_applications(email)
 where status in ('pending','approved');
create index dc11_unit_queue on edenlife_private.dc11_applications(unit_id,status,submitted_at);
create table edenlife_private.dc11_newsletter (
 email text primary key, locale text not null check(locale in ('fr','en','es')),
 consent_at timestamptz not null default now(), requested_at timestamptz,
 consent_version text not null default 'dc11'
);
alter table edenlife_private.dc11_newsletter enable row level security;
alter table edenlife_private.dc11_applications enable row level security;
revoke all on edenlife_private.dc11_applications, edenlife_private.dc11_newsletter from public,anon,authenticated;
create function public.dc11_submit(p_kind text,p_email text,p_locale text,p_consent boolean,
 p_name text default '',p_city text default '',p_department text default '')
returns boolean language plpgsql security definer set search_path='' as $$
declare addr text:=lower(trim(p_email)); dept uuid;
begin
 if p_consent is not true or p_locale is null or p_locale not in ('fr','en','es')
 or addr is null or length(addr)>254 or addr !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' then return false; end if;
 if p_kind='newsletter' then
  insert into edenlife_private.dc11_newsletter(email,locale) values(addr,p_locale) on conflict do nothing;
  return true;
 end if;
 if p_kind is distinct from 'membership' or coalesce(length(trim(p_name)),0) not between 2 and 150
 or coalesce(length(trim(p_city)),0) not between 2 and 100 then return false; end if;
 select u.id into dept from public.dc08_units u join public.dc08_countries c on c.id=u.country_id
 where u.level=1 and u.code=p_department and c.iso_code='HT';
 if dept is null then return false; end if;
 insert into edenlife_private.dc11_applications(unit_id,full_name,email,city,locale)
 values(dept,trim(p_name),addr,trim(p_city),p_locale) on conflict do nothing;
 return true;
end $$;
create function public.dc11_review(p_id uuid default null,p_decision text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=edenlife_private.dc08_actor(); chosen uuid; result jsonb;
begin
 if actor is null then return null; end if;
 if p_id is not null then
  if p_decision is null or p_decision not in ('approved','declined') then return null; end if;
  select m.id into chosen from public.dc08_mandates m join public.dc08_slots s on s.id=m.slot_id
    join edenlife_private.dc11_applications a on a.unit_id=s.unit_id
   where a.id=p_id and a.status='pending' and m.user_id=actor and m.revoked_at is null
     and s.level=1 and s.position_code in ('CD','SDRH')
     and a.email<>lower((select email from auth.users where id=actor))
   limit 1 for update of m,a;
  if chosen is null then return null; end if;
  update edenlife_private.dc11_applications set status=p_decision,decided_by=actor,
    decided_at=now(),mandate_id=chosen where id=p_id and status='pending';
  if not found then return null; end if;
  return jsonb_build_object('saved',true);
 end if;
 with units as (select distinct u.id,u.name from public.dc08_mandates m
 join public.dc08_slots s on s.id=m.slot_id join public.dc08_units u on u.id=s.unit_id
 where m.user_id=actor and m.revoked_at is null and s.level=1 and s.position_code in ('CD','SDRH'))
 select case when exists(select 1 from units) then jsonb_build_object(
 'units',(select jsonb_agg(name) from units),
 'requests',coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'name',a.full_name,'city',a.city,
 'department',u.name,'email',a.email,'date',a.submitted_at) order by a.submitted_at)
 from edenlife_private.dc11_applications a join units u on u.id=a.unit_id where a.status='pending'),'[]'::jsonb)) end into result;
 return result;
end $$;
revoke all on function public.dc11_submit(text,text,text,boolean,text,text,text),public.dc11_review(uuid,text) from public,anon,authenticated;
grant execute on function public.dc11_submit(text,text,text,boolean,text,text,text) to anon,authenticated;
grant execute on function public.dc11_review(uuid,text) to authenticated;
