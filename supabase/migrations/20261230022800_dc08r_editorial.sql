create table edenlife_private.r_posts(
 id uuid primary key default gen_random_uuid(),author uuid not null,
 section text not null check(section in ('tv','news','photos','academy','podcasts','library')),
 lang text not null check(lang in ('fr','en','es')),
 title text not null check(length(title) between 3 and 160),
 body text not null check(length(body) between 1 and 5000),
 asset text not null, album text not null check(length(album)<=150),live boolean not null,
 state text not null default 'pending' check(state in ('pending','released','returned','withdrawn')),
 release_at timestamptz, reason text check(length(reason)<=500),
 version integer not null default 1, updated_at timestamptz not null default clock_timestamp(),
 check(not live or section='tv'),
 check(case when section='photos' then asset ~ '^[0-9]{13}-[0-9a-f]{12}$' and length(album)>0
 else asset ~ '^[A-Za-z0-9_-]{11}$' or (asset='' and section in ('news','academy','library')) end),
 check((state='released')=(release_at is not null))
);
create index r_public on edenlife_private.r_posts(release_at desc,id) where state='released';
create index r_author on edenlife_private.r_posts(author,updated_at desc);
create table edenlife_private.r_log(post uuid references edenlife_private.r_posts,rev integer,actor uuid not null,
 action text not null,snapshot jsonb not null,created_at timestamptz default clock_timestamp(),primary key(post,rev));
alter table edenlife_private.r_posts enable row level security;
alter table edenlife_private.r_log enable row level security;
revoke all on edenlife_private.r_posts,edenlife_private.r_log from public,anon,authenticated;

create function edenlife_private.r_editor() returns boolean language plpgsql stable security definer set search_path='' as $$
declare r text;
begin
 select a.role::text into r from public.account_access a join auth.users u on u.id=a.user_id
 where a.user_id=edenlife_private.dc08_actor() and u.deleted_at is null and (u.banned_until is null or u.banned_until<=now());
 if r='administrator' then return false;end if;
 if r='executive_management' and edenlife_private.dc08e_dg() then return true;end if;
 raise insufficient_privilege;
end $$;
revoke all on function edenlife_private.r_editor() from public,anon,authenticated;

create function public.dc08r_write(op text,post uuid,rev int,payload jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare dg boolean;me uuid; p edenlife_private.r_posts; stamp timestamptz; msg text:=trim(coalesce(payload->>'reason',''));
begin
 perform edenlife_private.dc08_lock();
 dg:=edenlife_private.r_editor(); me:=auth.uid();
 if op is null or rev is null or payload is null or jsonb_typeof(payload)<>'object' then raise insufficient_privilege;end if;
 if post is not null then
  select * into p from edenlife_private.r_posts where id=post for update;
  if not found or p.version<>rev then raise insufficient_privilege;end if;
 elsif op<>'submit' or rev<>0 then raise insufficient_privilege;
 end if;
 if op='submit' then
  if (post is not null and (p.author<>me or p.state<>'returned')) or payload->'rights' is distinct from 'true'::jsonb then raise insufficient_privilege;end if;
  p.id:=coalesce(post,gen_random_uuid()); p.author:=me;p.section:=payload->>'section';p.lang:=payload->>'lang';
  p.title:=trim(payload->>'title');p.body:=trim(payload->>'body');p.asset:=trim(coalesce(payload->>'asset',''));
  p.album:=trim(coalesce(payload->>'album',''));p.live:=coalesce((payload->>'live')::boolean,false);
  p.reason:=null;p.state:='pending';
 elsif not dg then raise insufficient_privilege;
 elsif op='withdraw' and p.state in ('pending','released') and length(msg)>=3 then
  p.state:='withdrawn';p.reason:=msg;p.release_at:=null;
 elsif p.state='pending' and p.author<>me then
  if op='return' and length(msg)>=3 then p.state:='returned';p.reason:=msg;
  elsif op in ('schedule','publish') then
   stamp:=clock_timestamp();
   if op='schedule' then
    stamp:=(payload->>'due')::timestamptz;
    if stamp is null or stamp<=clock_timestamp() or stamp>clock_timestamp()+interval '2 years' then raise insufficient_privilege;end if;
   end if;
   p.state:='released';p.release_at:=stamp;
  else raise insufficient_privilege;end if;
 else raise insufficient_privilege;end if;
 p.version:=rev+1;p.updated_at:=clock_timestamp();
 if post is null then insert into edenlife_private.r_posts select p.*;
 else update edenlife_private.r_posts set section=p.section,lang=p.lang,title=p.title,body=p.body,asset=p.asset,album=p.album,live=p.live,state=p.state,release_at=p.release_at,reason=p.reason,version=p.version,updated_at=p.updated_at where id=post;
 end if;
 insert into edenlife_private.r_log(post,rev,actor,action,snapshot) values(p.id,p.version,me,op,to_jsonb(p));
 return p.id;
end $$;

create function public.dc08r_desk(pg int) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare dg boolean:=edenlife_private.r_editor();
begin
 if pg is null or pg not between 1 and 1000 then raise insufficient_privilege;end if;
 return jsonb_build_object('dg',dg,'items',coalesce((select jsonb_agg(to_jsonb(r)-'author'||jsonb_build_object('mine',r.author=auth.uid(),'state',
 case when r.state<>'released' then r.state when r.release_at>clock_timestamp() then 'scheduled' else 'published' end) order by r.updated_at desc,r.id)
 from (select * from edenlife_private.r_posts where dg or author=auth.uid() order by updated_at desc,id limit 16 offset (pg-1)*15) r),'[]'::jsonb));
end $$;

create function public.dc08r_feed(category text,pg int) returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(r) order by r.release_at desc,r.id),'[]'::jsonb) from
 (select id,section,lang,title,body,asset,album,live,release_at from edenlife_private.r_posts
 where state='released' and release_at<=clock_timestamp() and (category is null or section=category) and pg between 1 and 1000
 order by release_at desc,id limit 13 offset (greatest(1,least(pg,1000))-1)*12) r
$$;
revoke all on function public.dc08r_write(text,uuid,int,jsonb),public.dc08r_desk(int),public.dc08r_feed(text,int) from public,anon,authenticated;
grant execute on function public.dc08r_write(text,uuid,int,jsonb),public.dc08r_desk(int) to authenticated;
grant execute on function public.dc08r_feed(text,int) to anon,authenticated;
