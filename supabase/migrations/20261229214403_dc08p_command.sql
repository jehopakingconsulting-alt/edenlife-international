-- Preview only. Operational decisions are separate from signed office documents.
create table edenlife_private.p_decisions(
 id uuid primary key default gen_random_uuid(), badge uuid not null references edenlife_private.n_cards(badge),
 issuer uuid not null, assigned_to uuid not null, label text not null, title text not null check(length(trim(title)) between 5 and 220),
 due_on date not null, state text not null default 'assigned' check(state in ('assigned','working','submitted','closed','cancelled')),
 version integer not null default 1, updated_at timestamptz not null default clock_timestamp(),check(issuer<>assigned_to)
);
create index p_by_holder on edenlife_private.p_decisions(assigned_to,state,due_on);
create index p_by_date on edenlife_private.p_decisions(due_on,state);
create table edenlife_private.p_history(
 decision uuid references edenlife_private.p_decisions(id),version integer not null,actor uuid not null,
 op text not null,note text,changed_at timestamptz not null default clock_timestamp(),primary key(decision,version)
);
alter table edenlife_private.p_decisions enable row level security;
alter table edenlife_private.p_history enable row level security;
revoke all on edenlife_private.p_decisions,edenlife_private.p_history from public,anon,authenticated;

create function public.dc08p_act(p_op text,p_id uuid,p_version int,p_text text,p_due date default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare me uuid; dg boolean; r record; d edenlife_private.p_decisions; next_state text; msg text:=trim(coalesce(p_text,'')); today date;
begin
 perform edenlife_private.dc08_lock();
 me:=edenlife_private.dc08_actor();dg:=edenlife_private.dc08e_dg();today:=(clock_timestamp() at time zone 'UTC')::date;
 if me is null or p_id is null or p_op is null or length(msg)>1000 then raise insufficient_privilege;end if;
 if p_op='assign' then
  if not dg or p_due is null or p_due not between today and today+730 or p_version<>0 or p_version is null or length(msg) not between 5 and 220 then raise insufficient_privilege; end if;
  select b.person,t.full_name,t.position_code,t.territory,t.country,t.ends into r from public.dc08n_directory(p_id) t join edenlife_private.n_cards b on b.badge=t.badge where not t.own;
  if not found or (r.ends is not null and p_due>(r.ends at time zone 'UTC')::date) then raise insufficient_privilege;end if;
  insert into edenlife_private.p_decisions(badge,issuer,assigned_to,label,title,due_on)
  values(p_id,me,r.person,concat_ws(' · ',r.full_name,r.position_code,r.country,nullif(r.territory,'')),msg,p_due) returning * into d;
 else
  select * into d from edenlife_private.p_decisions where id=p_id and version=p_version for update;
  if not found or d.state in ('closed','cancelled') then raise insufficient_privilege;end if;
  if p_op='cancel' and dg and d.assigned_to<>me then next_state:='cancelled';
  elsif not exists(select from public.dc08n_directory(d.badge) a where a.badge=d.badge) then raise insufficient_privilege;
  elsif me=d.assigned_to and p_op='start' and d.state='assigned' then next_state:='working';
  elsif me=d.assigned_to and p_op='submit' and d.state='working' then next_state:='submitted';
  elsif dg and me<>d.assigned_to and d.state='submitted' and p_op in ('return','close') then next_state:=case when p_op='return' then 'working' else 'closed' end;
  else raise insufficient_privilege;end if;
  if p_op in ('submit','return','cancel','close') and length(msg)<5 then raise insufficient_privilege;end if;
  update edenlife_private.p_decisions set version=d.version+1,state=next_state,updated_at=clock_timestamp() where id=d.id returning * into d;
 end if;
 insert into edenlife_private.p_history(decision,version,actor,op,note) values(d.id,d.version,me,p_op,nullif(msg,''));
 return d.id;
end $$;

create function public.dc08p_tasks(p_page int default 1,p_archive boolean default false)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=edenlife_private.dc08_actor();dg boolean:=edenlife_private.dc08e_dg();result jsonb;
begin
 if me is null or p_page is null or p_page not between 1 and 9999 then raise insufficient_privilege;end if;
 with items as (
 select d.* from edenlife_private.p_decisions d where (dg or (d.assigned_to=me and exists(select from public.dc08n_directory(d.badge) where own)))
 and (d.state in ('closed','cancelled'))=p_archive order by d.due_on,d.id limit 26 offset (p_page-1)*25
 )
 select coalesce(jsonb_agg(jsonb_build_object('id',i.id,'title',i.title,'label',i.label,'due',i.due_on,'state',i.state,
 'v',i.version,'mine',i.assigned_to=me,'live',exists(select from public.dc08n_directory(i.badge)),
 'history',(select jsonb_agg(jsonb_build_object('op',h.op,'note',h.note,'at',h.changed_at) order by h.version desc)
 from edenlife_private.p_history h where h.decision=i.id)) order by i.due_on,i.id),'[]') into result from items i;
 return result;
end $$;

create function public.dc08p_command(p_country uuid,p_period date)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=edenlife_private.dc08_actor(); result jsonb; today date:=(statement_timestamp() at time zone 'UTC')::date;
begin
 if me is null or not edenlife_private.dc08e_dg() or p_period is null or not isfinite(p_period) or extract(day from p_period)<>1
 or p_period not between date '2000-01-01' and date '2100-12-01' or not exists(select from public.dc08_countries where id=p_country) then raise insufficient_privilege;end if;
 with reports as materialized (
 select o.due_at,o.position_code='AMB' amb,r.submitted_at,r.status
 from public.dc08d_obligations o left join public.dc08_reports r on r.period=o.period and r.parent_report_id is null and
 ((o.mandate_id is not null and o.mandate_id=r.mandate_id) or (o.ambassador_assignment_id is not null and o.ambassador_assignment_id=r.ambassador_assignment_id))
 where o.country_id=p_country and o.period=p_period and edenlife_private.dc08d_obligation_read(o)
 ), offices as materialized (select * from public.dc08f_dashboard(p_period) where country_id=p_country or country_id is null),
 entries as materialized (
 select (event_at at time zone 'UTC')::date as day,'office' kind,subject title,id target from edenlife_private.o_documents where state='signed' and event_at is not null
 union all select due_on,'decision',title,null from edenlife_private.p_decisions where state not in ('closed','cancelled')
 union all select (starts_at at time zone 'UTC')::date,'announcement',title,null from public.dc08d_announcements a where published_at is not null and withdrawn_at is null and edenlife_private.dc08d_announcement_read(a)
 union all select (ends_at at time zone 'UTC')::date,'term',code,null from public.dc08e_appointments where accepted_at is not null and revoked_at is null
 union all select (due_at at time zone 'UTC')::date,'reports',count(*)::text,null from reports group by 1
 union all select (due_at at time zone 'UTC')::date,'institutional',count(*)::text,null from offices group by 1
 ), calendar as (select * from entries where day>=p_period and day<(p_period+interval '1 month') order by day,kind,title limit 101)
 select jsonb_build_object(
 'today',today,
 'reports',(select jsonb_build_object('expected',count(*),'received',count(submitted_at),'overdue',count(*) filter(where submitted_at is null and due_at<statement_timestamp()),
 'late',count(*) filter(where submitted_at>due_at),'ambExpected',count(*) filter(where amb),'ambReceived',count(submitted_at) filter(where amb),
 'corrections',count(*) filter(where status='correction_requested')) from reports),
 'offices',(select jsonb_build_object('expected',count(*),'received',count(*) filter(where status not in ('missing','draft')),
 'overdue',count(*) filter(where late and status in ('missing','draft'))) from offices),
 'units',(select coalesce(jsonb_agg(t),'[]') from public.dc08e_report_overview(p_country,p_period) t),
 'pastors',(select coalesce(jsonb_agg(t),'[]') from public.dc08e_pastor_metrics(p_country) t),
 'ambassadors',(select count(distinct a.user_id) from public.dc08_report_ambassadors a join public.account_access ac on ac.user_id=a.user_id where a.country_id=p_country and a.revoked_at is null and ac.role='ambassador' and edenlife_private.dc08d_recipient(a.user_id) is not null),
 'pending',(select count(*) from public.dc08e_appointments where accepted_at is null and revoked_at is null and expires_at>statement_timestamp()),
 'invites',(select count(*) from public.dc08_invites where used_at is null and revoked_at is null and expires_at>statement_timestamp()),
 'expiring',(select count(*) from public.dc08e_appointments where accepted_at is not null and revoked_at is null and starts_at<=statement_timestamp() and ends_at>statement_timestamp() and ends_at<=statement_timestamp()+interval '30 days'),
 'signatures',(select count(*) from edenlife_private.o_documents d where state='approved' and 'sign'=any(edenlife_private.o_rights(d))),
 'review',(select count(*) from edenlife_private.o_documents d where state='review' and 'approve'=any(edenlife_private.o_rights(d))),
 'alerts',(select count(*) from public.dc08d_notifications where recipient_id=me and read_at is null),
 'receipts',(select count(*) from edenlife_private.dc08m_events where subject_id=me and acknowledged_at is null),
 'lateTasks',(select count(*) from edenlife_private.p_decisions where state not in ('closed','cancelled') and due_on<today),
 'submitted',(select count(*) from edenlife_private.p_decisions where state='submitted'),
 'nextDue',(select min(due_at) from reports where submitted_at is null),
 'agenda',(select coalesce(jsonb_agg(c order by c.day,c.kind,c.title),'[]') from calendar c)
 ) into result;
 return result;
end $$;
revoke all on function public.dc08p_command(uuid,date),public.dc08p_tasks(int,boolean),public.dc08p_act(text,uuid,int,text,date) from public,anon,authenticated;
grant execute on function public.dc08p_command(uuid,date),public.dc08p_tasks(int,boolean),public.dc08p_act(text,uuid,int,text,date) to authenticated;
