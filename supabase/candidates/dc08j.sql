-- Preview only. Private editorial proposals only. No rights on reports or public site.
begin;
create table edenlife_private.j_dossiers(
 slot int primary key check(slot between 1 and 10),
 id uuid unique not null default gen_random_uuid(),
 author uuid unique not null references public.profiles(id),
 state text not null default 'draft' check(state in ('draft','pending','approved','rejected','withdrawn')),
 caption text not null default '', reason text not null default '',
 version int not null default 0
);
create table edenlife_private.j_events(
 id bigint generated always as identity primary key, dossier uuid references edenlife_private.j_dossiers(id),
 actor uuid not null, at_time timestamptz not null default now(), state text not null, note text not null
);
create table edenlife_private.j_refs(
 author uuid primary key references public.profiles(id), code uuid unique not null default gen_random_uuid()
);
create table edenlife_private.j_links(
 recipient uuid primary key references public.profiles(id), sponsor uuid not null references public.profiles(id),
 accepted_at timestamptz not null default now(), check(recipient<>sponsor)
);
alter table edenlife_private.j_dossiers enable row level security;
alter table edenlife_private.j_events enable row level security;
alter table edenlife_private.j_refs enable row level security;
alter table edenlife_private.j_links enable row level security;
revoke all on edenlife_private.j_dossiers,edenlife_private.j_events,edenlife_private.j_refs,edenlife_private.j_links from public,anon,authenticated;

create function edenlife_private.j_file(path text, details jsonb, writing boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare r text:=edenlife_private.active_role(); d edenlife_private.j_dossiers; f text:=split_part(path,'/',2);
begin
 if r is null or auth.uid() is null or path !~ '^[a-f0-9-]{36}/(image([1-9]|10)|video[1-4])$' then return false; end if;
 if writing then
  select * into d from edenlife_private.j_dossiers where id::text=split_part(path,'/',1) and author=auth.uid() for update;
  return coalesce(d.state='draft' and case when f like 'image%' then
    details->>'mimetype'='image/webp' and (details->>'size')::bigint between 1 and 400000
   else details->>'mimetype' in ('video/mp4','video/webm') and (details->>'size')::bigint between 1 and 4000000 end,false);
 end if;
 select * into d from edenlife_private.j_dossiers where id::text=split_part(path,'/',1);
 return coalesce(d.author=auth.uid() or (r in ('administrator','executive_management') and d.state in ('pending','approved')),false);
end$$;
revoke all on function edenlife_private.j_file(text,jsonb,boolean) from public,anon;
grant execute on function edenlife_private.j_file(text,jsonb,boolean) to authenticated;
create policy dc08j_insert on storage.objects for insert to authenticated with check
 (bucket_id='edenlife-media-pilot' and edenlife_private.j_file(name,metadata,true));
create policy dc08j_read on storage.objects for select to authenticated using
 (bucket_id='edenlife-media-pilot' and edenlife_private.j_file(name,null,false));

create function public.dc08j(p_action text default 'list',p_id uuid default null,p_version int default null,p_note text default '')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); r text:=edenlife_private.active_role(); moderator boolean:=r in ('administrator','executive_management');
 d edenlife_private.j_dossiers; target text; note text:=btrim(coalesce(p_note,'')); sponsor_id uuid;
begin
 if u is null or r is null or length(note)>500 then raise exception 'Denied'; end if;
 if p_action='open' then
  lock table edenlife_private.j_dossiers in share row exclusive mode;
  insert into edenlife_private.j_dossiers(slot,author)
   select s,u from generate_series(1,10) s where not exists(select from edenlife_private.j_dossiers where slot=s) order by s limit 1;
  if not found then raise exception 'Full'; end if;
 elsif p_action in ('issue','revoke','accept') and r in ('member','ambassador') then
  if p_action='issue' then
   insert into edenlife_private.j_refs(author) values(u);
  elsif p_action='revoke' then
   delete from edenlife_private.j_refs where author=u;
  else
   select j.author into sponsor_id from edenlife_private.j_refs j join public.profiles p on p.id=j.author
    join public.account_access a on a.user_id=p.id where j.code=p_id and p.status='active'
    and a.role in ('member','ambassador') and j.author<>u for share of j;
   if not found then raise exception 'Invalid'; end if;
   insert into edenlife_private.j_links(recipient,sponsor) values(u,sponsor_id);
  end if;
 elsif p_action in ('submit','withdraw','approve','reject','unlist') then
  select * into strict d from edenlife_private.j_dossiers where id=p_id and version=p_version for update;
  if d.author=u and p_action='submit' and d.state in ('draft','rejected','withdrawn') and length(note)>=5 and
   exists(select from storage.objects where bucket_id='edenlife-media-pilot' and split_part(name,'/',1)=d.id::text)
   then target:='pending';
  elsif d.author=u and p_action='withdraw' and d.state in ('pending','approved') then target:='withdrawn';
  elsif moderator and d.author<>u and d.state='pending' and p_action='reject' and length(note)>=5 then target:='rejected';
  elsif moderator and d.author<>u and d.state='pending' and p_action='approve' then target:='approved';
  elsif moderator and d.author<>u and d.state='approved' and p_action='unlist' and length(note)>=5 then target:='rejected';
  else raise exception 'Denied'; end if;
  update edenlife_private.j_dossiers set state=target,version=version+1,
   caption=case when target='pending' then note else caption end,
   reason=case when target='rejected' then note else '' end where id=d.id;
  insert into edenlife_private.j_events(dossier,actor,state,note) values(d.id,u,target,note);
 elsif p_action is distinct from 'list' then raise exception 'Denied';
 end if;
 return jsonb_build_object(
  'code',(select code from edenlife_private.j_refs where author=u and r in ('member','ambassador')),
  'linked',exists(select from edenlife_private.j_links where recipient=u),
  'used',case when moderator then (select coalesce(sum((metadata->>'size')::bigint),0) from storage.objects where bucket_id='edenlife-media-pilot') end,
  'slots',case when moderator then (select count(*) from edenlife_private.j_dossiers) end,
  'items',coalesce((select jsonb_agg(jsonb_build_object('id',id,'mine',author=u,'state',state,'caption',caption,'reason',reason,'version',version,
   'files',coalesce((select jsonb_agg(jsonb_build_object('name',split_part(o.name,'/',2),'bytes',(metadata->>'size')::bigint) order by o.name)
    from storage.objects o where o.bucket_id='edenlife-media-pilot' and split_part(o.name,'/',1)=m.id::text),'[]'::jsonb)) order by slot)
   from edenlife_private.j_dossiers m where author=u or (moderator and state in ('pending','approved'))),'[]'::jsonb));
end$$;
revoke all on function public.dc08j(text,uuid,int,text) from public,anon;
grant execute on function public.dc08j(text,uuid,int,text) to authenticated;
commit;
