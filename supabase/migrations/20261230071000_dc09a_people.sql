-- Separate card lifecycle from the underlying appointment. No automatic issuance.
create table edenlife_private.a_cards(
 ticket uuid primary key default gen_random_uuid(),
 badge uuid not null references edenlife_private.n_cards(badge),
 issuer uuid not null,issued_at timestamptz not null default clock_timestamp(),
 revoked_by uuid,revoked_at timestamptz,reason text,
 check((revoked_at is null and revoked_by is null and reason is null) or
 (revoked_at is not null and revoked_by is not null and reason is not null and length(trim(reason)) between 5 and 300))
);
create unique index a_one_live on edenlife_private.a_cards(badge) where revoked_at is null;
alter table edenlife_private.a_cards enable row level security;
revoke all on edenlife_private.a_cards from public,anon,authenticated;

create function public.dc09a_card(p_badge uuid,p_action text,p_current uuid default null,p_reason text default null)
returns boolean language plpgsql security definer set search_path='' as $$
declare r record; me uuid; dg boolean;
begin
 perform edenlife_private.dc08_lock();
 me:=edenlife_private.dc08_actor();dg:=edenlife_private.dc08e_dg();
 if me is null or p_badge is null then raise insufficient_privilege; end if;
 select * into r from public.dc08n_directory(p_badge);
 if not found or not r.can_open then raise insufficient_privilege;end if;
 if p_action='issue' and dg and p_current is null and length(trim(r.full_name))>0 then
  insert into edenlife_private.a_cards(badge,issuer) values(p_badge,me);
 elsif p_action='revoke' and (dg or r.own) and p_current is not null and length(trim(p_reason)) between 5 and 300 then
  update edenlife_private.a_cards set revoked_at=clock_timestamp(),revoked_by=me,reason=trim(p_reason)
  where ticket=p_current and badge=p_badge and revoked_at is null;
  if not found then raise insufficient_privilege;end if;
 else raise insufficient_privilege;end if;
 return true;
end $$;

create function public.dc09a_verify(p_ticket uuid) returns jsonb
language sql volatile security definer set search_path='' as $$
 select jsonb_build_object('serial',r.serial,'name',r.full_name,'title',r.title_fr,'area',concat_ws(' / ',r.country,nullif(r.territory,'')),'ends',r.ends)
 from edenlife_private.a_cards c cross join lateral public.dc08n_directory(c.badge) r
 where c.ticket=p_ticket and c.revoked_at is null and r.badge=c.badge
$$;

create function public.dc09a_file(p_badge uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare b edenlife_private.n_cards%rowtype; now_month date:=date_trunc('month',statement_timestamp() at time zone 'UTC')::date;
begin
 if p_badge is null or not exists(select from public.dc08n_directory(p_badge) where can_open)
 then raise insufficient_privilege; end if;
 select * into strict b from edenlife_private.n_cards where badge=p_badge;
 return (
 with months as (select (now_month-n*interval '1 month')::date period from generate_series(0,11) n),
 reports as (
 select m.period,coalesce(r.due_at,edenlife_private.dc08f_due(a.country_id,m.period)) due,r.first_submitted_at sent,r.status
 from months m join public.dc08e_appointments a on b.office and a.id=b.assignment and edenlife_private.dc08f_eligible(a,m.period)
 left join public.dc08f_monthly_reports r on r.appointment_id=a.id and r.period=m.period
 union all
 select o.period,o.due_at,r.submitted_at,r.status
 from months m join public.dc08d_obligations o on not b.office and o.period=m.period and o.mandate_id=b.assignment
 left join public.dc08_reports r on r.mandate_id=o.mandate_id and r.period=o.period and r.parent_report_id is null
 )
 select jsonb_build_object(
 'dg',edenlife_private.dc08e_dg(),
 'ticket',(select ticket from edenlife_private.a_cards where badge=b.badge and revoked_at is null),
 'issues',(select count(*) from edenlife_private.a_cards where badge=b.badge),
 'reports',coalesce((select jsonb_agg(jsonb_build_object('period',period,'due',due,'sent',sent,
 'late',coalesce(sent,statement_timestamp())>due,'state',coalesce(status,'missing')) order by period desc) from reports),'[]'::jsonb),
 'decisions',(select jsonb_build_array(count(*) filter(where state='closed'),count(*) filter(where state not in ('cancelled','closed')),
 count(*) filter(where state not in ('cancelled','closed','submitted') and due_on<(statement_timestamp() at time zone 'UTC')::date)) from edenlife_private.p_decisions where badge=b.badge)
 ));
end $$;
revoke all on function public.dc09a_card(uuid,text,uuid,text),public.dc09a_verify(uuid),public.dc09a_file(uuid) from public,anon,authenticated;
grant execute on function public.dc09a_card(uuid,text,uuid,text),public.dc09a_verify(uuid),public.dc09a_file(uuid) to authenticated;
