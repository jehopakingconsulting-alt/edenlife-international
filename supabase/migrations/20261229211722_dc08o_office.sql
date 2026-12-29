-- DC-08O • private Preview register, without backfill.
create table edenlife_private.o_documents(
 id uuid primary key default gen_random_uuid(),
 badge uuid not null references edenlife_private.n_cards(badge), author uuid not null,
 country_id uuid, territorial boolean not null,
 kind text not null check(kind in ('NOM','CER','ATT','MIS','CON','INV','PV')),
 lang text not null check(lang in ('fr','en','es')),
 holder text not null, serial text not null, post text not null, area text not null, since_date date not null,
 subject text not null check(length(subject) between 3 and 160),
 body text not null check(length(body) between 10 and 6000),
 event_at timestamptz, place text not null check(length(place)<=150),
 state text not null default 'draft' check(state in ('draft','review','correction','approved','signed','withdrawn')),
 version integer not null default 1, reviewer uuid, signer uuid, signed_at timestamptz, signer_name text,
 reference text unique, reason text, created_at timestamptz not null default clock_timestamp(),
 updated_at timestamptz not null default clock_timestamp(),
 check ((state in ('signed','withdrawn'))=(reference is not null)),
 check (reviewer is null or reviewer<>author),
 check(kind not in ('MIS','CON','INV','PV') or (event_at is not null and length(place)>0))
);
create index o_badge on edenlife_private.o_documents(badge);
create index o_queue on edenlife_private.o_documents(state,updated_at desc);
create table edenlife_private.o_history(
 document_id uuid references edenlife_private.o_documents(id), version integer, actor uuid not null, action text not null,
 recorded_at timestamptz not null default clock_timestamp(), note text, snapshot jsonb not null, primary key(document_id,version)
);
create table edenlife_private.o_numbers(yr integer primary key, counter integer not null);
alter table edenlife_private.o_documents enable row level security;
alter table edenlife_private.o_history enable row level security;
alter table edenlife_private.o_numbers enable row level security;
revoke all on edenlife_private.o_documents,edenlife_private.o_history,edenlife_private.o_numbers from public,anon,authenticated;

-- Empty permissions mean no visibility, including on direct QR lookups.
create function edenlife_private.o_rights(d edenlife_private.o_documents)
returns text[] language plpgsql security definer set search_path='' as $$
declare me uuid:=edenlife_private.dc08_actor(); dg boolean:=edenlife_private.dc08e_dg();
 national boolean; owner_id uuid; live boolean; rights text[]:='{}';
begin
 if me is null then return rights; end if;
 select person into strict owner_id from edenlife_private.n_cards where badge=d.badge;
 national:=d.territorial and edenlife_private.dc08_authority(d.country_id) is not null;
 if not (dg or national or me=owner_id) then return rights; end if;
 live:=exists(select from public.dc08n_directory(d.badge));
 if not dg and not live then return rights; end if;
 if not (dg or national) and d.author<>me and d.state not in ('signed','withdrawn') then return rights;end if;
 rights:=array['read'];
 if live then rights:=rights||array['active']; end if;
 if dg or national or d.author=me then rights:=rights||array['log'];end if;
 if d.state='signed' and dg then rights:=rights||array['withdraw'];end if;
 if not live then return rights;end if;
 if me=d.author and d.state in ('draft','correction') then rights:=rights||array['edit'];if d.state='draft' then rights:=rights||array['submit'];end if;end if;
 if me<>d.author and me<>owner_id and (dg or national) and d.state='review' then rights:=rights||array['approve','return'];end if;
 if dg and me<>owner_id and d.state='approved' then
  rights:=rights||array['return'];
  if exists(select from public.profiles p join public.account_access ac on ac.user_id=p.id
   join public.dc08_authorities au on au.user_id=p.id where p.id=d.reviewer and edenlife_private.dc08_authority_valid(au.id)
   and (au.kind='dg' or (d.territorial and au.kind='national_issuer' and au.country_id=d.country_id))) then
    rights:=rights||array['sign'];
  end if;
 end if;
 return rights;
end $$;
revoke all on function edenlife_private.o_rights(edenlife_private.o_documents) from public,anon,authenticated;

create function public.dc08o_write(p_action text,p_doc uuid default null,p_version integer default null,p_input jsonb default '{}')
returns uuid language plpgsql security definer set search_path='' as $$
declare me uuid; d edenlife_private.o_documents; r record; c uuid; seat boolean;
 note text:=trim(coalesce(p_input->>'reason','')); yr_now int; seq int; changed_at timestamptz;
begin
 perform edenlife_private.dc08_lock();
 me:=edenlife_private.dc08_actor(); changed_at:=clock_timestamp();
 if me is null or p_action is null or p_input is null or jsonb_typeof(p_input)<>'object' or octet_length(p_input::text)>36000 then raise insufficient_privilege;end if;
 if p_action='create' then
  if p_doc is not null or p_version is not null or p_input->>'badge' is null then raise insufficient_privilege;end if;
  select * into r from public.dc08n_directory((p_input->>'badge')::uuid);
  if not found or length(trim(r.full_name))=0 then raise insufficient_privilege;end if;
  select s.country_id,not b.office into strict c,seat from edenlife_private.n_cards b
   left join public.dc08_mandates m on m.id=b.assignment left join public.dc08_slots s on s.id=m.slot_id where b.badge=r.badge;
  if not (r.own or edenlife_private.dc08e_dg() or (seat and edenlife_private.dc08_authority(c) is not null)) then raise insufficient_privilege;end if;
  insert into edenlife_private.o_documents(badge,author,country_id,territorial,kind,lang,holder,serial,post,area,since_date,subject,body,event_at,place)
  values(r.badge,me,c,seat,p_input->>'kind',p_input->>'lang',r.full_name,r.serial,r.position_code||' · '||r.title_fr,
   concat_ws(' / ',r.country,nullif(r.territory,'')),(r.starts at time zone 'UTC')::date,trim(p_input->>'subject'),trim(p_input->>'body'),
   nullif(p_input->>'event_at','')::timestamptz,trim(coalesce(p_input->>'place',''))) returning * into d;
 else
  select * into d from edenlife_private.o_documents where id=p_doc and version=p_version for update;
  if not found or not (p_action=any(edenlife_private.o_rights(d))) or p_action not in ('edit','submit','return','approve','sign','withdraw') then raise insufficient_privilege;end if;
  if p_action in ('return','withdraw') and length(note) not between 5 and 500 then raise insufficient_privilege; end if;
  if p_action not in ('return','withdraw') then note:='';end if;
  case p_action
   when 'edit' then
    d.subject:=trim(p_input->>'subject');d.body:=trim(p_input->>'body');d.place:=trim(coalesce(p_input->>'place',''));
    d.event_at:=nullif(p_input->>'event_at','')::timestamptz;d.state:='draft';
   when 'submit' then
    if d.state='correction' then raise insufficient_privilege;end if;
    d.state:='review';
   when 'return' then d.state:='correction';d.reviewer:=null;
   when 'approve' then d.state:='approved';d.reviewer:=me;
   when 'sign' then
    if not exists(select from public.dc08n_directory(d.badge) t where t.full_name=d.holder and t.serial=d.serial and t.position_code||' · '||t.title_fr=d.post) then raise insufficient_privilege;end if;
    if p_input->>'confirm' is distinct from 'yes' then raise insufficient_privilege;end if;
    select trim(concat_ws(' ',first_name,last_name)) into d.signer_name from public.profiles where id=me;
    if coalesce(d.signer_name,'')='' then raise insufficient_privilege;end if;
    yr_now:=extract(year from changed_at at time zone 'UTC');
    insert into edenlife_private.o_numbers as nums(yr,counter) values(yr_now,1)
     on conflict(yr) do update set counter=nums.counter+1 returning counter into seq;
    d.reference:='ELI-PRE-'||yr_now||'-'||d.kind||'-'||lpad(seq::text,greatest(6,length(seq::text)),'0');
    d.signer:=me;d.signed_at:=changed_at;d.state:='signed';
   when 'withdraw' then d.state:='withdrawn';
  end case;
  update edenlife_private.o_documents set state=d.state,version=d.version+1,updated_at=changed_at,
   subject=d.subject,body=d.body,place=d.place,event_at=d.event_at,reviewer=d.reviewer,signer=d.signer,
   signer_name=d.signer_name,signed_at=d.signed_at,reference=d.reference,reason=nullif(note,'')
   where id=d.id returning * into d;
 end if;
 insert into edenlife_private.o_history(document_id,version,actor,action,note,snapshot)
 values(d.id,d.version,me,p_action,case when p_action in ('return','withdraw') then note end,to_jsonb(d));
 return d.id;
end $$;

create function public.dc08o_read(p_doc uuid default null,p_state text default 'all',p_page integer default 1)
returns jsonb language sql volatile security definer set search_path='' as $$
 with eligible as materialized (
  select d.*,edenlife_private.o_rights(d) rights from edenlife_private.o_documents d
  where (p_doc is null or d.id=p_doc) and edenlife_private.dc08_actor() is not null
 ), visible as materialized (select * from eligible where 'read'=any(rights)),
 items as (select * from visible where p_state='all' or state=p_state
  order by updated_at desc,id limit 26 offset (greatest(1,least(p_page,9999))-1)*25)
 select jsonb_build_object('counts',coalesce((select jsonb_object_agg(k,n) from (select state k,count(*) n from visible group by state) totals),'{}'),
 'items',coalesce((select jsonb_agg((to_jsonb(i)-array['author','reviewer','signer','country_id','territorial','badge','reason','body'])
 ||case when p_doc is null then '{}'::jsonb else jsonb_build_object('body',i.body,'reason',case when 'log'=any(i.rights) then i.reason end,
 'history',case when 'log'=any(i.rights) then (select jsonb_agg(jsonb_build_object('v',h.version,'op',h.action,'at',h.recorded_at,'note',h.note) order by h.version desc)
 from edenlife_private.o_history h where h.document_id=i.id) end) end order by i.updated_at desc,i.id) from items i),'[]'))
$$;
revoke all on function public.dc08o_write(text,uuid,integer,jsonb),public.dc08o_read(uuid,text,integer) from public,anon,authenticated;
grant execute on function public.dc08o_write(text,uuid,integer,jsonb),public.dc08o_read(uuid,text,integer) to authenticated;
