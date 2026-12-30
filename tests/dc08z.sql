-- Before applying the DC-08Z migration, run as migration owner on Preview.
begin;
-- Read-only overview, DG and AAL2 via dc08e_dg -> dc08_authority -> dc08_actor.
create function public.dc08z_network(p_country uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if not coalesce(edenlife_private.dc08e_dg(),false) or not exists(select 1 from public.dc08_countries where id=p_country)
 then raise insufficient_privilege; end if;
 return (
 with seats as materialized (
 select s.country_id,s.unit_id,s.position_code code,
 case when m.id is not null then 'active' when i.expires_at is not null then 'pending' else 'vacant' end state,
 case when m.id is null then i.expires_at end deadline
 from public.dc08_slots s
 left join public.dc08_mandates m on m.slot_id=s.id and m.revoked_at is null
 left join lateral (select max(v.expires_at) expires_at from public.dc08_invites v
 where v.slot_id=s.id and v.revoked_at is null and v.used_at is null and v.expires_at>statement_timestamp()) i on true
 ), totals as (
 select country_id,count(*) total,count(*) filter(where state='active') filled,count(*) filter(where state='pending') pending from seats group by country_id
 ), locations as (
 select c.id,c.iso_code,c.name,coalesce(u.n,0) units,coalesce(t.total,0) total,coalesce(t.filled,0) filled,coalesce(t.pending,0) pending
 from public.dc08_countries c left join totals t on c.id=t.country_id
 left join (select country_id,count(*) n from public.dc08_units group by country_id) u on c.id=u.country_id
 ), offices as (
 select p.scope,p.code,p.title_fr,
 case when x.accepted_at is null and x.id is not null then 'pending' when x.starts_at>statement_timestamp() then 'planned' when x.id is not null then 'active' else 'vacant' end state,
 case when x.accepted_at is null then least(x.expires_at,x.ends_at) else x.ends_at end deadline,x.starts_at
 from public.dc08e_positions p left join lateral (
 select a.* from public.dc08e_appointments a where a.scope=p.scope and a.code=p.code and a.unit_id is null
 and a.country_id is not distinct from (case when p.scope='international' then null::uuid else p_country end)
 and a.revoked_at is null and a.ends_at>statement_timestamp() and (a.accepted_at is not null or a.expires_at>statement_timestamp())
 order by (a.accepted_at is not null and a.starts_at<=statement_timestamp()) desc,a.issued_at desc limit 1
 ) x on true where p.scope in ('international','national','independent')
 )
 select jsonb_build_object('countries',(select jsonb_agg(to_jsonb(l) order by l.name) from locations l),
 'units',public.dc08y_tree(p_country)->'units',
 'seats',coalesce((select jsonb_agg(to_jsonb(s) order by s.code) from seats s where country_id=p_country),'[]'::jsonb),
 'offices',(select jsonb_agg(to_jsonb(o) order by o.scope,o.code) from offices o),'asof',statement_timestamp())
 );
end $$;
revoke all on function public.dc08z_network(uuid) from public,anon,authenticated;
grant execute on function public.dc08z_network(uuid) to authenticated;
do $$ begin
 begin perform public.dc08z_network((select id from public.dc08_countries where iso_code='HT'));raise exception 'Unexpected access';exception when insufficient_privilege then null;end;
end $$;
-- Exercise the aggregate without assuming another user or modifying any records.
with seats as materialized (
 select s.country_id,s.unit_id,s.position_code code,
 case when m.id is not null then 'active' when i.expires_at is not null then 'pending' else 'vacant' end state,
 case when m.id is null then i.expires_at end deadline
 from public.dc08_slots s
 left join public.dc08_mandates m on m.slot_id=s.id and m.revoked_at is null
 left join lateral (select max(v.expires_at) expires_at from public.dc08_invites v
 where v.slot_id=s.id and v.revoked_at is null and v.used_at is null and v.expires_at>statement_timestamp()) i on true
 ), totals as (
 select country_id,count(*) total,count(*) filter(where state='active') filled,count(*) filter(where state='pending') pending from seats group by country_id
 ), locations as (
 select c.id,c.iso_code,c.name,coalesce(u.n,0) units,coalesce(t.total,0) total,coalesce(t.filled,0) filled,coalesce(t.pending,0) pending
 from public.dc08_countries c left join totals t on c.id=t.country_id
 left join (select country_id,count(*) n from public.dc08_units group by country_id) u on c.id=u.country_id
 ), offices as (
 select p.scope,p.code,p.title_fr,
 case when x.accepted_at is null and x.id is not null then 'pending' when x.starts_at>statement_timestamp() then 'planned' when x.id is not null then 'active' else 'vacant' end state,
 case when x.accepted_at is null then least(x.expires_at,x.ends_at) else x.ends_at end deadline,x.starts_at
 from public.dc08e_positions p left join lateral (
 select a.* from public.dc08e_appointments a where a.scope=p.scope and a.code=p.code and a.unit_id is null
 and a.country_id is not distinct from (case when p.scope='international' then null::uuid else (select id from public.dc08_countries where iso_code='HT') end)
 and a.revoked_at is null and a.ends_at>statement_timestamp() and (a.accepted_at is not null or a.expires_at>statement_timestamp())
 order by (a.accepted_at is not null and a.starts_at<=statement_timestamp()) desc,a.issued_at desc limit 1
 ) x on true where p.scope in ('international','national','independent')
 )
 
select (select count(*) from locations) countries, (select sum(units) from locations) units, (select count(*) from seats) seats,(select count(*) from offices) offices,(select count(*) from locations where units>0) organized,has_function_privilege('anon','public.dc08z_network(uuid)','execute') anonymous;
rollback;
