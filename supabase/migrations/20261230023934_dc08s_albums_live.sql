alter table edenlife_private.r_posts
 add column photos int not null default 0 check(photos between 0 and 10),
 add column on_air timestamptz,add column ended timestamptz,
 add column country text, add column department text,add column occasion text,
 drop constraint r_posts_check1,
 add constraint s_assets check(case when section='photos' then
 ((asset ~ '^[0-9]{13}-[0-9a-f]{12}$' and photos=0) or (asset='' and photos>0)) and length(album)>0
 else photos=0 and (asset ~ '^[A-Za-z0-9_-]{11}$' or (asset='' and section in ('news','academy','library'))) end);
create table edenlife_private.s_photos(
 parent uuid references edenlife_private.r_posts(id),seq int check(seq between 1 and 10),
 content bytea not null check(octet_length(content) between 24 and 90000 and substring(content,1,4)=decode('52494646','hex') and substring(content,9,4)=decode('57454250','hex')),
 primary key(parent,seq));
alter table edenlife_private.s_photos enable row level security;
revoke all on edenlife_private.s_photos from public,anon,authenticated;
create or replace function public.dc08r_write(op text,post uuid,rev int,payload jsonb) returns uuid language plpgsql security definer set search_path='' as $$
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
  p.country:=nullif(trim(payload->>'country'),'');p.department:=nullif(trim(payload->>'department'),'');p.occasion:=nullif(trim(payload->>'occasion'),'');
  if greatest(length(p.country),length(p.department),length(p.occasion))>80 then raise insufficient_privilege;end if;
  if payload ? 'images' then
   p.photos:=jsonb_array_length(payload->'images');
  elsif post is null or p.section<>'photos' or p.asset<>'' then p.photos:=0;
  end if;
  if p.photos>0 then
   if p.country is null or p.department is null or p.occasion is null then raise insufficient_privilege;end if;
   p.album:=concat_ws(' · ',p.country,p.department,p.occasion);
  end if;
 elsif not dg then raise insufficient_privilege;
 elsif op in ('start','end') and p.live and p.state='released' and p.release_at<=clock_timestamp() and p.author<>me and p.ended is null then
  if op='start' and p.on_air is null then p.on_air:=clock_timestamp();
  elsif op='end' and p.on_air is not null then p.ended:=clock_timestamp();
  else raise insufficient_privilege;end if;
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
 else update edenlife_private.r_posts set country=p.country,department=p.department,occasion=p.occasion,photos=p.photos,on_air=p.on_air,ended=p.ended,section=p.section,lang=p.lang,title=p.title,body=p.body,asset=p.asset,album=p.album,live=p.live,state=p.state,release_at=p.release_at,reason=p.reason,version=p.version,updated_at=p.updated_at where id=post;
 end if;
 if op='submit' and (payload ? 'images' or p.photos=0) then
  delete from edenlife_private.s_photos where parent=p.id;
  if p.photos>0 then
   if (select count(*) from edenlife_private.s_photos)+p.photos>100 then raise insufficient_privilege;end if;
   insert into edenlife_private.s_photos select p.id,idx,decode(v,'base64') from jsonb_array_elements_text(payload->'images') with ordinality as t(v,idx);
  end if;
 end if;
 insert into edenlife_private.r_log(post,rev,actor,action,snapshot) values(p.id,p.version,me,op,to_jsonb(p));
 return p.id;
end $$;

create or replace function public.dc08r_feed(category text,pg int) returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(r) order by r.release_at desc,r.id),'[]'::jsonb) from
 (select id,section,lang,title,body,asset,album,live,release_at,photos,country,department,occasion,on_air,ended from edenlife_private.r_posts
 where state='released' and release_at<=clock_timestamp() and (category is null or section=category) and pg between 1 and 1000
 order by release_at desc,id limit 13 offset (greatest(1,least(pg,1000))-1)*12) r
$$;

create function public.dc08s_photo(ident uuid,idx int) returns text language plpgsql stable security definer set search_path='' as $$
declare r edenlife_private.r_posts;
begin
 select * into r from edenlife_private.r_posts where id=ident and section='photos' and state<>'withdrawn';
 if not found then return null;end if;
 if not (r.state='released' and r.release_at<=clock_timestamp()) then
  if not edenlife_private.r_editor() and r.author is distinct from auth.uid() then return null;end if;
 end if;
 return (select encode(content,'base64') from edenlife_private.s_photos where parent=ident and seq=idx);
end $$;
revoke all on function public.dc08s_photo(uuid,int) from public,anon,authenticated;
grant execute on function public.dc08s_photo(uuid,int) to anon,authenticated;
