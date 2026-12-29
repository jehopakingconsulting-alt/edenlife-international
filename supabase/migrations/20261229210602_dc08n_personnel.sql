-- EDENLIFE Preview only. No changes to existing profiles or editorial media.
create table edenlife_private.n_people (
 person uuid primary key references public.profiles(id),
 serial text not null unique default ('ELI-'||upper(left(replace(gen_random_uuid()::text,'-',''),12)))
);
create table edenlife_private.n_cards (
 badge uuid primary key default gen_random_uuid(),
 assignment uuid unique not null, person uuid not null references edenlife_private.n_people(person),
 office boolean not null
);
create index n_cards_person on edenlife_private.n_cards(person);
create table edenlife_private.n_files (
 badge uuid references edenlife_private.n_cards(badge), slot integer check(slot between 0 and 10),
 content bytea not null, stored_at timestamptz not null default clock_timestamp(),
 primary key(badge,slot), check(octet_length(content) between 20 and case when slot=0 then 64000 else 240000 end)
);
create table edenlife_private.n_renewals (
 badge uuid references edenlife_private.n_cards(badge), actor uuid not null,
 prior_end timestamptz not null,new_end timestamptz not null, renewed_at timestamptz not null default clock_timestamp(),
 primary key(badge,prior_end),check(new_end>prior_end)
);
alter table edenlife_private.n_people enable row level security;
alter table edenlife_private.n_cards enable row level security;
alter table edenlife_private.n_files enable row level security;
alter table edenlife_private.n_renewals enable row level security;
revoke all on edenlife_private.n_people,edenlife_private.n_cards,edenlife_private.n_files,edenlife_private.n_renewals from public,anon,authenticated;

create function edenlife_private.n_enroll() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into edenlife_private.n_people(person) values(new.user_id) on conflict(person) do nothing;
 insert into edenlife_private.n_cards(assignment,person,office) values(new.id,new.user_id,tg_table_name='dc08e_appointments');
 return new;
end $$;
revoke all on function edenlife_private.n_enroll() from public,anon,authenticated;
create trigger n_seat after insert on public.dc08_mandates for each row execute function edenlife_private.n_enroll();
create trigger n_office after update of accepted_at on public.dc08e_appointments for each row
 when(old.accepted_at is null and new.accepted_at is not null) execute function edenlife_private.n_enroll();

create function public.dc08n_directory(p_badge uuid default null,p_page integer default 1,p_search text default '')
returns table(badge uuid,serial text,full_name text,area text,position_code text,title_fr text,country text,territory text,
 starts timestamptz,ends timestamptz,own boolean,can_renew boolean,can_open boolean,renewals bigint)
language sql volatile security definer set search_path='' as $$
 with actor as materialized (select clock_timestamp() as checked_at, edenlife_private.dc08_actor() me,edenlife_private.dc08e_dg() dg),
 positions as (
 select m.id,m.user_id,s.country_id,s.unit_id,('level'||s.level)::text as area,s.position_code,p.title_fr,m.granted_at as starts,null::timestamptz as ends
 from public.dc08_mandates m join public.dc08_slots s on s.id=m.slot_id join public.dc08_positions p on p.code=s.position_code
 where m.revoked_at is null
 union all
 select a.id,a.user_id,a.country_id,a.unit_id,a.scope,a.code,p.title_fr,a.starts_at,a.ends_at
 from public.dc08e_appointments a join public.dc08e_positions p on p.code=a.code and p.scope=a.scope
 where a.revoked_at is null and a.accepted_at is not null and a.starts_at<=(select checked_at from actor) and a.ends_at>(select checked_at from actor)
 ), permitted as (
 select b.badge,n.serial,trim(concat_ws(' ',f.first_name,f.last_name)) as full_name,t.area,t.position_code,t.title_fr,
 coalesce(c.name,'International') as country,concat_ws(' / ',g.name,h.name,u.name) as territory,t.starts,t.ends,
 t.user_id=v.me as own,b.office and v.dg and t.user_id<>v.me as can_renew,v.dg or t.user_id=v.me as can_open,
 (select count(*) from edenlife_private.n_renewals r where r.badge=b.badge) as renewals
 from positions t join edenlife_private.n_cards b on b.assignment=t.id and b.person=t.user_id
 join edenlife_private.n_people n on n.person=b.person join public.profiles f on f.id=b.person
 join auth.users au on au.id=b.person join public.account_access ac on ac.user_id=b.person cross join actor v
 left join public.dc08_countries c on c.id=t.country_id left join public.dc08_units u on u.id=t.unit_id
 left join public.dc08_units h on h.id=u.parent_id left join public.dc08_units g on g.id=h.parent_id
 where v.me is not null and f.status='active' and au.email_confirmed_at is not null
 and (p_badge is null or b.badge=p_badge)
 and (v.dg or t.user_id=v.me or
 (t.area in ('level1','level2','level3') and edenlife_private.dc08_authority(t.country_id) is not null)
 or (t.area='commission' and edenlife_private.dc08e_commission_manager(t.country_id)))
 )
 select * from permitted d where p_page between 1 and 9999 and length(p_search)<=80 and
 strpos(lower(concat_ws(' ',d.serial,d.full_name,d.country,d.territory,d.position_code,d.title_fr)),lower(trim(p_search)))>0
 order by d.country,d.territory,d.area,d.position_code,d.badge limit 51 offset (greatest(1,least(p_page,9999))-1)*50
$$;

create function public.dc08n_file(p_badge uuid,p_slot integer,p_data text default null) returns text
language plpgsql security definer set search_path='' as $$
declare r record; payload bytea;
begin
 if p_slot is null or p_slot not between 0 and 10 or p_badge is null then raise insufficient_privilege; end if;
 if p_data is not null then perform edenlife_private.dc08_lock();end if;
 select * into r from public.dc08n_directory(p_badge);
 if not found or not r.can_open then raise insufficient_privilege; end if;
 if p_data is null then
  return (select replace(encode(content,'base64'),chr(10),'') from edenlife_private.n_files where badge=p_badge and slot=p_slot);
 end if;
 if not r.own or length(p_data)>320000 then raise insufficient_privilege; end if;
 payload:=decode(p_data,'base64');
 if substring(payload from 1 for 4)<>decode('52494646','hex') or substring(payload from 9 for 4)<>decode('57454250','hex')
 or octet_length(payload) not between 20 and (case when p_slot=0 then 64000 else 240000 end)
 then raise exception 'Invalid image';end if;
 if (select coalesce(sum(octet_length(content)),0) from edenlife_private.n_files where (badge,slot)<>(p_badge,p_slot))+octet_length(payload)>12000000 then raise exception 'Preview quota'; end if;
 insert into edenlife_private.n_files(badge,slot,content) values(p_badge,p_slot,payload)
 on conflict(badge,slot) do update set content=excluded.content,stored_at=clock_timestamp() where excluded.slot=0;
 if not found then raise exception 'Occupied slot';end if;
 return 'ok';
end $$;

create function public.dc08n_renew(p_badge uuid,p_current timestamptz,p_end timestamptz) returns boolean
language plpgsql security definer set search_path='' as $$
declare a public.dc08e_appointments%rowtype;
begin
 perform edenlife_private.dc08_lock();
 if not edenlife_private.dc08e_dg() or p_end is null or p_current is null or p_end<=p_current or p_end>p_current+interval '1 year'
 or not exists(select from public.dc08n_directory(p_badge) d where d.badge=p_badge and d.can_renew)
 then raise insufficient_privilege;end if;
 select x.* into a from public.dc08e_appointments x join edenlife_private.n_cards b on b.assignment=x.id
 where b.badge=p_badge and x.ends_at=p_current and x.ends_at>clock_timestamp() and x.revoked_at is null for update of x;
 if not found then raise insufficient_privilege;end if;
 if exists(select from public.dc08e_appointments z where z.id<>a.id and z.scope=a.scope and z.code=a.code
 and z.country_id is not distinct from a.country_id and z.unit_id is not distinct from a.unit_id
 and (z.scope<>'commission' or z.user_id=a.user_id) and z.revoked_at is null and (z.accepted_at is not null or z.expires_at>clock_timestamp())
 and z.starts_at<p_end and z.ends_at>p_current) then raise exception 'Seat reserved';end if;
 insert into edenlife_private.n_renewals(badge,actor,prior_end,new_end) values(p_badge,edenlife_private.dc08_actor(),p_current,p_end);
 update public.dc08e_appointments set ends_at=p_end where id=a.id;
 return true;
end $$;
revoke all on function public.dc08n_directory(uuid,integer,text),public.dc08n_file(uuid,integer,text),public.dc08n_renew(uuid,timestamptz,timestamptz) from public,anon,authenticated;
grant execute on function public.dc08n_directory(uuid,integer,text),public.dc08n_file(uuid,integer,text),public.dc08n_renew(uuid,timestamptz,timestamptz) to authenticated;
