-- Private international register. Internal review never confers legal status.
create table edenlife_private.d_register(
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.profiles(id),
 reviewer uuid references public.profiles(id) check(reviewer<>owner_id),
 category text not null check(category in ('articles','bylaws','minutes','resolution','safeguarding','conflict','filing','accreditation')),
 title text not null check(length(trim(title)) between 4 and 160),
 body text not null check(length(trim(body)) between 20 and 18000),
 evidence text not null default '' check(length(evidence)<=240),
 due date check(due between date '2000-01-01' and date '2100-12-31'),
 state text not null default 'draft' check(state in ('draft','review','returned','approved')),
 revision integer not null default 1, changed timestamptz not null default now(),
 check(category not in ('filing','accreditation') or due is not null));
create table edenlife_private.d_history(
 record_id uuid references edenlife_private.d_register(id), revision int,
 actor uuid not null references public.profiles(id), operation text not null,
 reason text not null check(length(reason)<=800), snapshot jsonb not null,
 primary key(record_id,revision));
alter table edenlife_private.d_register enable row level security;
alter table edenlife_private.d_history enable row level security;
revoke all on edenlife_private.d_register,edenlife_private.d_history from public,anon,authenticated;
create index d_due on edenlife_private.d_register(due);
create function edenlife_private.d_team() returns table(person uuid,label text)
language sql stable security definer set search_path='' as $$
 select distinct p.id,concat_ws(' ',p.first_name,p.last_name) from public.profiles p
 join auth.users u on u.id=p.id join public.account_access ac on ac.user_id=p.id
 where p.status='active' and u.email_confirmed_at is not null and
 (exists(select 1 from public.dc08_authorities a where a.user_id=p.id and a.kind='dg' and edenlife_private.dc08_authority_valid(a.id))
 or exists(select 1 from public.dc08e_appointments m where m.user_id=p.id and m.scope='international' and m.code in ('PDG','CI','SDRH')
 and m.accepted_at is not null and m.revoked_at is null and m.starts_at<=now() and now()<m.ends_at))
$$;
revoke all on function edenlife_private.d_team() from public,anon,authenticated;
create function public.dc09d_register(op text default 'list',p jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid; r edenlife_private.d_register; k uuid:=(p->>'id')::uuid;
 note text:=trim(coalesce(p->>'note','')); reviewer_id uuid;
begin
 if op not in ('list','read','access') then perform edenlife_private.dc08_lock();end if;
 me:=edenlife_private.dc08_actor();
 if me is null or not exists(select 1 from edenlife_private.d_team() where person=me) then
 if op='access' then return 'false';end if; raise exception 'denied';end if;
 if op='access' then return 'true';end if;
 if op='list' then
 return jsonb_build_object('reviewers',coalesce((select jsonb_agg(jsonb_build_object('id',person,'name',label) order by label) from edenlife_private.d_team() where person<>me),'[]'),
 'records',coalesce((select jsonb_agg(jsonb_build_object('id',d.id,'title',d.title,'category',d.category,'state',d.state,'due',d.due,
 'revision',d.revision,'own',d.owner_id=me,'assigned',coalesce(d.reviewer=me,false)) order by d.due nulls last,d.changed desc)
 from edenlife_private.d_register d where d.owner_id=me or d.reviewer=me or (d.category<>'conflict' and d.state='approved')),'[]'));
 end if;
 if op='create' then
 insert into edenlife_private.d_register(owner_id,category,title,body,evidence,due)
 values(me,p->>'category',trim(p->>'title'),trim(p->>'body'),trim(coalesce(p->>'evidence','')),nullif(p->>'due','')::date) returning * into r;
 else
 select * into r from edenlife_private.d_register where id=k;
 if not found or not (r.owner_id=me or coalesce(r.reviewer=me,false) or (r.category<>'conflict' and r.state='approved')) then raise exception 'denied';end if;
 if op='read' then
 return to_jsonb(r)||jsonb_build_object('own',r.owner_id=me,'assigned',coalesce(r.reviewer=me,false),
 'history',(select jsonb_agg(jsonb_build_object('rev',h.revision,'op',h.operation,'note',h.reason,'at',h.snapshot->>'changed',
 'author',coalesce(pr.first_name||' '||pr.last_name,left(h.actor::text,8)),
 'body',h.snapshot->>'body','title',h.snapshot->>'title','due',h.snapshot->>'due','evidence',h.snapshot->>'evidence') order by h.revision desc)
 from edenlife_private.d_history h left join public.profiles pr on pr.id=h.actor where h.record_id=k));
 end if;
 if r.revision is distinct from (p->>'revision')::integer then raise exception 'stale';end if;
 if me=r.owner_id and op='save' and r.state in ('draft','returned') then
 r.title:=trim(p->>'title'); r.body:=trim(p->>'body');r.evidence:=trim(coalesce(p->>'evidence',''));r.due:=nullif(p->>'due','')::date;r.state:='draft';r.reviewer:=null;
 elsif me=r.owner_id and op='submit' and r.state='draft' then
 reviewer_id:=(p->>'reviewer')::uuid;
 if not exists(select 1 from edenlife_private.d_team() where person=reviewer_id and person<>me) then raise exception 'reviewer';end if;
 r.reviewer:=reviewer_id;r.state:='review';
 elsif me=r.reviewer and me<>r.owner_id and op in ('approve','return','recuse') and r.state='review' and length(note)>=10 then
 if op='approve' and (p->>'impartial' is distinct from 'yes' or length(trim(r.evidence))<3) then raise exception 'evidence';end if;
 r.state:=case when op='approve' then 'approved' else 'returned' end;
 if op='recuse' then r.reviewer:=null;end if;
 elsif me=r.owner_id and op='recall' and r.state='review' and length(note)>=10 then r.state:='draft';r.reviewer:=null;
 elsif me=r.owner_id and op='revise' and r.state='approved' and length(note)>=10 then r.state:='draft';r.reviewer:=null;
 else raise exception 'denied';end if;
 update edenlife_private.d_register set title=r.title,body=r.body,evidence=r.evidence,due=r.due,state=r.state,
 reviewer=r.reviewer,revision=revision+1,changed=clock_timestamp() where id=k and revision=r.revision returning * into r;
 if not found then raise exception 'stale';end if;
 end if;
 insert into edenlife_private.d_history values(r.id,r.revision,me,op,note,to_jsonb(r));
 return to_jsonb(r.id);
end $$;
revoke all on function public.dc09d_register(text,jsonb) from public,anon,authenticated;
grant execute on function public.dc09d_register(text,jsonb) to authenticated;
