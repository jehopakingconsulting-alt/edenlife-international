begin;
create temp table actors (id int,person uuid default gen_random_uuid(),label text,active boolean default true);
insert into actors(id,label) values (1,'Author'),(2,'Reviewer'),(3,'Peer'),(4,'Outside');
create temp table fakes as select person id,label first_name,label last_name from actors;
create function pg_temp.dc08_actor() returns uuid language sql as $$select person from pg_temp.actors where id=current_setting('test.actor')::int$$;
create function pg_temp.dc08_lock() returns void language plpgsql as $$begin return;end$$;
-- Private international register. Internal review never confers legal status.
create temp table pg_temp.d_register(
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null ,
 reviewer uuid  check(reviewer<>owner_id),
 category text not null check(category in ('articles','bylaws','minutes','resolution','safeguarding','conflict','filing','accreditation')),
 title text not null check(length(trim(title)) between 4 and 160),
 body text not null check(length(trim(body)) between 20 and 18000),
 evidence text not null default '' check(length(evidence)<=240),
 due date check(due between date '2000-01-01' and date '2100-12-31'),
 state text not null default 'draft' check(state in ('draft','review','returned','approved')),
 revision integer not null default 1, changed timestamptz not null default now(),
 check(category not in ('filing','accreditation') or due is not null));
create temp table pg_temp.d_history(
 record_id uuid references pg_temp.d_register(id), revision int,
 actor uuid not null , operation text not null,
 reason text not null check(length(reason)<=800), snapshot jsonb not null,
 primary key(record_id,revision));
alter table pg_temp.d_register enable row level security;
alter table pg_temp.d_history enable row level security;
revoke all on pg_temp.d_register,pg_temp.d_history from public,anon,authenticated;
create index d_due on pg_temp.d_register(due);
create function pg_temp.d_team() returns table(person uuid,label text)
language sql stable security definer set search_path='' as $$
 select person,label from pg_temp.actors where active and id<4
$$;
revoke all on function pg_temp.d_team() from public,anon,authenticated;
create function pg_temp.dc09d_register(op text default 'list',p jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid; r pg_temp.d_register; k uuid:=(p->>'id')::uuid;
 note text:=trim(coalesce(p->>'note','')); reviewer_id uuid;
begin
 if op not in ('list','read','access') then perform pg_temp.dc08_lock();end if;
 me:=pg_temp.dc08_actor();
 if me is null or not exists(select 1 from pg_temp.d_team() where person=me) then
 if op='access' then return 'false';end if; raise exception 'denied';end if;
 if op='access' then return 'true';end if;
 if op='list' then
 return jsonb_build_object('reviewers',coalesce((select jsonb_agg(jsonb_build_object('id',person,'name',label) order by label) from pg_temp.d_team() where person<>me),'[]'),
 'records',coalesce((select jsonb_agg(jsonb_build_object('id',d.id,'title',d.title,'category',d.category,'state',d.state,'due',d.due,
 'revision',d.revision,'own',d.owner_id=me,'assigned',coalesce(d.reviewer=me,false)) order by d.due nulls last,d.changed desc)
 from pg_temp.d_register d where d.owner_id=me or d.reviewer=me or (d.category<>'conflict' and d.state='approved')),'[]'));
 end if;
 if op='create' then
 insert into pg_temp.d_register(owner_id,category,title,body,evidence,due)
 values(me,p->>'category',trim(p->>'title'),trim(p->>'body'),trim(coalesce(p->>'evidence','')),nullif(p->>'due','')::date) returning * into r;
 else
 select * into r from pg_temp.d_register where id=k;
 if not found or not (r.owner_id=me or coalesce(r.reviewer=me,false) or (r.category<>'conflict' and r.state='approved')) then raise exception 'denied';end if;
 if op='read' then
 return to_jsonb(r)||jsonb_build_object('own',r.owner_id=me,'assigned',coalesce(r.reviewer=me,false),
 'history',(select jsonb_agg(jsonb_build_object('rev',h.revision,'op',h.operation,'note',h.reason,'at',h.snapshot->>'changed',
 'author',coalesce(pr.first_name||' '||pr.last_name,left(h.actor::text,8)),
 'body',h.snapshot->>'body','title',h.snapshot->>'title','due',h.snapshot->>'due','evidence',h.snapshot->>'evidence') order by h.revision desc)
 from pg_temp.d_history h left join pg_temp.fakes pr on pr.id=h.actor where h.record_id=k));
 end if;
 if r.revision is distinct from (p->>'revision')::integer then raise exception 'stale';end if;
 if me=r.owner_id and op='save' and r.state in ('draft','returned') then
 r.title:=trim(p->>'title'); r.body:=trim(p->>'body');r.evidence:=trim(coalesce(p->>'evidence',''));r.due:=nullif(p->>'due','')::date;r.state:='draft';r.reviewer:=null;
 elsif me=r.owner_id and op='submit' and r.state='draft' then
 reviewer_id:=(p->>'reviewer')::uuid;
 if not exists(select 1 from pg_temp.d_team() where person=reviewer_id and person<>me) then raise exception 'reviewer';end if;
 r.reviewer:=reviewer_id;r.state:='review';
 elsif me=r.reviewer and me<>r.owner_id and op in ('approve','return','recuse') and r.state='review' and length(note)>=10 then
 if op='approve' and (p->>'impartial' is distinct from 'yes' or length(trim(r.evidence))<3) then raise exception 'evidence';end if;
 r.state:=case when op='approve' then 'approved' else 'returned' end;
 if op='recuse' then r.reviewer:=null;end if;
 elsif me=r.owner_id and op='recall' and r.state='review' and length(note)>=10 then r.state:='draft';r.reviewer:=null;
 elsif me=r.owner_id and op='revise' and r.state='approved' and length(note)>=10 then r.state:='draft';r.reviewer:=null;
 else raise exception 'denied';end if;
 update pg_temp.d_register set title=r.title,body=r.body,evidence=r.evidence,due=r.due,state=r.state,
 reviewer=r.reviewer,revision=revision+1,changed=clock_timestamp() where id=k and revision=r.revision returning * into r;
 if not found then raise exception 'stale';end if;
 end if;
 insert into pg_temp.d_history values(r.id,r.revision,me,op,note,to_jsonb(r));
 return to_jsonb(r.id);
end $$;
revoke all on function pg_temp.dc09d_register(text,jsonb) from public,anon,authenticated;
grant execute on function pg_temp.dc09d_register(text,jsonb) to authenticated;
create function pg_temp.blocked(op text,p jsonb) returns boolean language plpgsql as $$
begin perform pg_temp.dc09d_register(op,p);return false;exception when raise_exception then return true;end $$;
set local plpgsql.check_asserts=on;
-- Preview only. Immutable PDF attachments. No public object URLs.
create temp table pg_temp.e_originals(
 id uuid primary key default gen_random_uuid(),
 record_id uuid not null references pg_temp.d_register(id),
 revision integer not null,
 uploader uuid not null,
 created timestamptz not null default clock_timestamp(),
 payload bytea not null check(octet_length(payload) between 12 and 2097152),
 fingerprint text generated always as (encode(sha256(payload),'hex')) stored,
 unique(record_id,revision),unique(record_id,fingerprint)
);
alter table pg_temp.e_originals enable row level security;
revoke all on pg_temp.e_originals from public,anon,authenticated;
create function pg_temp.dc09e_vault(op text,p_id uuid,p_revision integer default null,p_file uuid default null,p_content text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r jsonb; b bytea; h text; result jsonb;
begin
 if op='deposit' then perform pg_temp.dc08_lock();end if;
 r:=pg_temp.dc09d_register('read',jsonb_build_object('id',p_id));
 if r->>'own' is distinct from 'true' and r->>'assigned' is distinct from 'true' then raise exception 'denied';end if;
 if op='list' then
 select coalesce(jsonb_agg(jsonb_build_object('id',id,'revision',revision,'bytes',octet_length(payload),'created',created,'sha256',fingerprint) order by revision desc),'[]')
 into result from pg_temp.e_originals where record_id=p_id;
 elsif op='download' then
 select jsonb_build_object('content',encode(payload,'base64'),'sha256',fingerprint) into result
 from pg_temp.e_originals where record_id=p_id and id=p_file;
 elsif op='deposit' then
 if r->>'own' is distinct from 'true' or r->>'state' not in ('draft','returned') or p_revision is distinct from (r->>'revision')::integer
 or p_content is null or length(p_content)>2796204 then raise exception 'denied';end if;
 b:=decode(p_content,'base64');
 if octet_length(b) not between 12 and 2097152 or substring(b from 1 for 5)<>convert_to('%PDF-','UTF8')
 or encode(substring(b from greatest(1,octet_length(b)-31)),'escape') !~ '%%EOF[[:space:]]*$' then raise exception 'pdf';end if;
 if (select count(*) from pg_temp.e_originals where record_id=p_id)>=4 or
 (select coalesce(sum(octet_length(payload)),0) from pg_temp.e_originals)+octet_length(b)>33554432 then raise exception 'capacity';end if;
 h:=encode(sha256(b),'hex');
 perform pg_temp.dc09d_register('save',r||jsonb_build_object('note','PDF · SHA-256 '||h));
 insert into pg_temp.e_originals(record_id,revision,uploader,payload)
 values(p_id,p_revision+1,(r->>'owner_id')::uuid,b) returning to_jsonb(id) into result;
 end if;
 if result is null then raise exception 'denied';end if;
 return result;
end $$;
revoke all on function pg_temp.dc09e_vault(text,uuid,integer,uuid,text) from public,anon,authenticated;
grant execute on function pg_temp.dc09e_vault(text,uuid,integer,uuid,text) to authenticated;
create function pg_temp.refused(o text,k uuid,v int,f uuid,b text) returns boolean language plpgsql as $$
begin perform pg_temp.dc09e_vault(o,k,v,f,b);return false;exception when raise_exception or unique_violation then return true;end $$;
do $$
declare k uuid; other uuid; f uuid; x jsonb; b text:=encode(convert_to('%PDF-1.7 test %%EOF','UTF8'),'base64');
 p jsonb:='{"category":"conflict","title":"Declaration","body":"Declaration de simulation interne."}';
begin
 perform set_config('test.actor','1',true);
 k:=(pg_temp.dc09d_register('create',p)#>>'{}')::uuid;
 other:=(pg_temp.dc09d_register('create',p)#>>'{}')::uuid;
 assert pg_temp.refused('deposit',k,1,null,'YQ==');
 assert pg_temp.refused('deposit',k,1,null,repeat('a',2796205));
 f:=(pg_temp.dc09e_vault('deposit',k,1,null,b)#>>'{}')::uuid;
 assert pg_temp.refused('deposit',k,1,null,b);
 assert pg_temp.refused('deposit',k,2,null,b);
 x:=pg_temp.dc09e_vault('list',k);
 assert jsonb_array_length(x)=1 and not ((x->0)?'content') and x->0->>'revision'='2';
 assert pg_temp.refused('download',other,null,f,null);
 assert pg_temp.dc09e_vault('download',k,null,f)->>'content'=b;
 perform set_config('test.actor','2',true);
 assert pg_temp.refused('list',k,null,null,null);
 perform set_config('test.actor','1',true);
 perform pg_temp.dc09d_register('submit',jsonb_build_object('id',k,'revision',2,'reviewer',(select person from actors where id=2)));
 assert pg_temp.refused('deposit',k,3,null,b);
 perform set_config('test.actor','2',true);
 assert pg_temp.dc09e_vault('download',k,null,f)->>'content'=b;
 update actors set active=false where id=2;
 assert pg_temp.refused('download',k,null,f,null);
 perform set_config('test.actor','4',true);
 assert pg_temp.refused('list',k,null,null,null);
 perform set_config('test.actor','1',true);
 for i in 1..4 loop
 perform pg_temp.dc09e_vault('deposit',other,i,null,encode(convert_to('%PDF-1.7 '||i||' %%EOF','UTF8'),'base64'));
 end loop;
 assert pg_temp.refused('deposit',other,5,null,b);
end $$;
select 'OK' as dc09e;
rollback;
