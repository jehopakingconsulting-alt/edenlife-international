-- Test only with transaction-local, fabricated records. No authentication data or real appointments.
begin;
create temp table n_cards (badge uuid primary key);
create function pg_temp.dc08_lock() returns void language plpgsql as $$ begin return;end $$;
create function pg_temp.dc08_actor() returns uuid language sql as $$select gen_random_uuid()$$;
create function pg_temp.dc08e_dg() returns boolean language sql as $$select true$$;
create function pg_temp.dc08n_directory(id uuid) returns table(badge uuid,can_open boolean,own boolean,full_name text,serial text,title_fr text,country text,territory text,ends timestamptz) language sql as $$
select badge,true,false,'Test','TEST','Test','Test','Test',null::timestamptz from pg_temp.n_cards where badge=id
$$;
-- Separate card lifecycle from the underlying appointment. No automatic issuance.
create temp table a_cards(
 ticket uuid primary key default gen_random_uuid(),
 badge uuid not null references pg_temp.n_cards(badge),
 issuer uuid not null,issued_at timestamptz not null default clock_timestamp(),
 revoked_by uuid,revoked_at timestamptz,reason text,
 check((revoked_at is null and revoked_by is null and reason is null) or
 (revoked_at is not null and revoked_by is not null and reason is not null and length(trim(reason)) between 5 and 300))
);
create unique index a_one_live on pg_temp.a_cards(badge) where revoked_at is null;



create function pg_temp.dc09a_card(p_badge uuid,p_action text,p_current uuid default null,p_reason text default null)
returns boolean language plpgsql security definer set search_path='' as $$
declare r record; me uuid; dg boolean;
begin
 perform pg_temp.dc08_lock();
 me:=pg_temp.dc08_actor();dg:=pg_temp.dc08e_dg();
 if me is null or p_badge is null then raise insufficient_privilege; end if;
 select * into r from pg_temp.dc08n_directory(p_badge);
 if not found or not r.can_open then raise insufficient_privilege;end if;
 if p_action='issue' and dg and p_current is null and length(trim(r.full_name))>0 then
  insert into pg_temp.a_cards(badge,issuer) values(p_badge,me);
 elsif p_action='revoke' and (dg or r.own) and p_current is not null and length(trim(p_reason)) between 5 and 300 then
  update pg_temp.a_cards set revoked_at=clock_timestamp(),revoked_by=me,reason=trim(p_reason)
  where ticket=p_current and badge=p_badge and revoked_at is null;
  if not found then raise insufficient_privilege;end if;
 else raise insufficient_privilege;end if;
 return true;
end $$;

create function pg_temp.dc09a_verify(p_ticket uuid) returns jsonb
language sql volatile security definer set search_path='' as $$
 select jsonb_build_object('serial',r.serial,'name',r.full_name,'title',r.title_fr,'area',concat_ws(' / ',r.country,nullif(r.territory,'')),'ends',r.ends)
 from pg_temp.a_cards c cross join lateral pg_temp.dc08n_directory(c.badge) r
 where c.ticket=p_ticket and c.revoked_at is null and r.badge=c.badge
$$;


do $$
declare b uuid:=gen_random_uuid();t uuid;n uuid;
begin
 insert into pg_temp.n_cards values(b);
 perform pg_temp.dc09a_card(b,'issue');
 select ticket into strict t from pg_temp.a_cards where badge=b;
 if pg_temp.dc09a_verify(t)->>'serial' is distinct from 'TEST' then raise exception 'First verification';end if;
 begin perform pg_temp.dc09a_card(b,'issue');raise exception 'Duplicate';exception when unique_violation then null;end;
 begin perform pg_temp.dc09a_card(b,'revoke',t,'');raise exception 'No reason';exception when insufficient_privilege then null;end;
 perform pg_temp.dc09a_card(b,'revoke',t,'Lost card');
 if pg_temp.dc09a_verify(t) is not null then raise exception 'Still valid';end if;
 perform pg_temp.dc09a_card(b,'issue');
 select ticket into strict n from pg_temp.a_cards where badge=b and revoked_at is null;
 if n=t or pg_temp.dc09a_verify(t) is not null or pg_temp.dc09a_verify(n) is null then raise exception 'Reissue';end if;
 begin perform pg_temp.dc09a_card(b,'revoke',t,'Old card');raise exception 'Stale revoke';exception when insufficient_privilege then null;end;
end $$;
select count(*) cards, count(*) filter(where revoked_at is null) valid from pg_temp.a_cards;
rollback;
