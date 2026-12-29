-- Preview only. No backfill, no account creation, no changes to role assignments.
create table edenlife_private.dc08m_events(
 id uuid primary key default gen_random_uuid(),
 subject_id uuid not null, country_id uuid, unit_id uuid, source_id uuid not null,
 scope text not null, position_code text not null,
 event_kind text not null check(event_kind in ('issued','activated','cancelled','ended')),
 recorded_at timestamptz not null default clock_timestamp(), acknowledged_at timestamptz,
 unique(source_id,event_kind)
);
alter table edenlife_private.dc08m_events enable row level security;
revoke all on edenlife_private.dc08m_events from public,anon,authenticated;
create index dc08m_subject on edenlife_private.dc08m_events(subject_id,recorded_at desc);
create index dc08m_country on edenlife_private.dc08m_events(country_id,recorded_at desc);

create function edenlife_private.dc08m_collect() returns trigger language plpgsql security definer set search_path='' as $$
declare who uuid; c uuid; u uuid; k text; pos text; area text;
begin
 if tg_table_name='dc08e_appointments' then
   who:=new.user_id; c:=new.country_id; u:=new.unit_id; pos:=new.code; area:=new.scope;
   if tg_op='INSERT' then k:='issued';
   elsif new.revoked_at is not null and old.revoked_at is null then
    k:=case when new.accepted_at is null then 'cancelled' else 'ended' end;
   elsif new.accepted_at is not null and old.accepted_at is null then k:='activated';
   end if;
 else
   select country_id,unit_id,position_code into strict c,u,pos from public.dc08_slots where id=new.slot_id;
   area:='territorial';
   if tg_table_name='dc08_invites' then
    who:=new.recipient_id;
    if tg_op='INSERT' then k:='issued';
    elsif new.revoked_at is not null and old.revoked_at is null then k:='cancelled'; end if;
   else
    who:=new.user_id;
    if tg_op='INSERT' then k:='activated';
    elsif new.revoked_at is not null and old.revoked_at is null then k:='ended'; end if;
   end if;
 end if;
 if k is not null then
  insert into edenlife_private.dc08m_events(subject_id,country_id,unit_id,source_id,scope,position_code,event_kind)
  values(who,c,u,new.id,area,pos,k);
 end if;
 return new;
end $$;
revoke all on function edenlife_private.dc08m_collect() from public,anon,authenticated;
create trigger dc08m_invite after insert or update of revoked_at on public.dc08_invites for each row execute function edenlife_private.dc08m_collect();
create trigger dc08m_seat after insert or update of revoked_at on public.dc08_mandates for each row execute function edenlife_private.dc08m_collect();
create trigger dc08m_office after insert or update of accepted_at,revoked_at on public.dc08e_appointments for each row execute function edenlife_private.dc08m_collect();

create function public.dc08m_feed(p_register boolean,p_page integer)
returns table(id uuid,subject_id uuid,scope text,position_code text,territory text,event_kind text,recorded_at timestamptz,acknowledged_at timestamptz)
language sql stable security definer set search_path='' as $$
 select e.id,e.subject_id,e.scope,e.position_code,concat_ws(' · ',c.name,u.name),e.event_kind,e.recorded_at,e.acknowledged_at
 from edenlife_private.dc08m_events e left join public.dc08_countries c on c.id=e.country_id
 left join public.dc08_units u on u.id=e.unit_id
 where p_page between 1 and 10000 and edenlife_private.dc08_actor() is not null and
 case when p_register then edenlife_private.dc08e_dg() or
   (e.scope='territorial' and edenlife_private.dc08_authority(e.country_id) is not null) or
   (e.scope='commission' and edenlife_private.dc08e_commission_manager(e.country_id))
 else e.subject_id=edenlife_private.dc08_actor() end
 order by e.recorded_at desc,e.id desc limit 26 offset ((greatest(1,least(p_page,10000))-1)*25)
$$;
create function public.dc08m_ack(p_id uuid) returns boolean language plpgsql security definer set search_path='' as $$
begin
 update edenlife_private.dc08m_events set acknowledged_at=clock_timestamp()
 where id=p_id and subject_id=edenlife_private.dc08_actor() and acknowledged_at is null;
 return found;
end $$;

-- Terminate and reissue in the same transaction. Delegate checks to the original RPCs.
create function public.dc08m_replace(p_id uuid,p_institutional boolean,p_successor uuid,p_reason text,p_end timestamptz)
returns table(access_code text,expires_at timestamptz) language plpgsql security definer set search_path='' as $$
declare a public.dc08e_appointments%rowtype; s uuid;
begin
 perform edenlife_private.dc08_lock();
 if edenlife_private.dc08_actor() is null or p_successor is null or p_institutional is null
 or length(trim(coalesce(p_reason,''))) not between 1 and 500 then raise insufficient_privilege; end if;
 if p_institutional then
  select * into a from public.dc08e_appointments where id=p_id and revoked_at is null and accepted_at is not null
    and user_id<>p_successor and starts_at<=clock_timestamp() and ends_at>clock_timestamp();
  if not found then raise insufficient_privilege; end if;
  perform public.dc08e_revoke(p_id,p_reason);
  return query select r.access_code,r.expires_at from public.dc08e_nominate(a.scope,a.code,a.country_id,a.unit_id,p_successor,clock_timestamp(),p_end) r;
 else
  select slot_id into s from public.dc08_mandates where id=p_id and user_id<>p_successor and revoked_at is null;
  if not found or p_end is not null then raise insufficient_privilege; end if;
  perform public.dc08_revoke_mandate(p_id,p_reason);
  return query select r.access_code,r.expires_at from public.dc08_issue_invite(s,p_successor) r;
 end if;
 if not found then raise insufficient_privilege; end if;
end $$;
revoke all on function public.dc08m_feed(boolean,integer),public.dc08m_ack(uuid),public.dc08m_replace(uuid,boolean,uuid,text,timestamptz) from public,anon,authenticated;
grant execute on function public.dc08m_feed(boolean,integer),public.dc08m_ack(uuid),public.dc08m_replace(uuid,boolean,uuid,text,timestamptz) to authenticated;
