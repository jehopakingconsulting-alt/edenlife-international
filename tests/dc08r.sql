do $test$
declare
 a uuid:=gen_random_uuid(); d uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); u uuid; x uuid; y uuid; z uuid;
 item jsonb:='{"lang":"fr","title":"Titre de recette","body":"Texte de recette","rights":true,"section":"tv","asset":"YT-cZWstS9w"}';
begin
 begin
  if has_function_privilege('anon','public.dc08r_write(text,uuid,int,jsonb)','execute') or has_function_privilege('anon','public.dc08r_desk(int)','execute') or has_table_privilege('authenticated','edenlife_private.r_posts','select') then raise exception 'permissions'; end if;
  foreach u in array array[a,d,b] loop
   insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values(u,u::text||'@example.invalid',now(),'{}');
   update public.profiles set status='active' where id=u;
  end loop;
  update public.account_access set role='administrator' where user_id=a;
  update public.account_access set role='executive_management' where user_id=d;
  insert into public.dc08_authorities(user_id,kind) values(d,'dg');
  perform set_config('request.jwt.claims',json_build_object('sub',b,'aal','aal2')::text,true);
  begin perform public.dc08r_desk(1);raise exception 'member';exception when insufficient_privilege then null;end;
  perform set_config('request.jwt.claims',json_build_object('sub',a,'aal','aal1')::text,true);
  begin perform public.dc08r_write('submit',null,0,item);raise exception 'aal1';exception when insufficient_privilege then null;end;
  perform set_config('request.jwt.claims',json_build_object('sub',a,'aal','aal2')::text,true);
  begin perform public.dc08r_write('submit',null,0,item-'rights');raise exception 'consent';exception when insufficient_privilege then null;end;
  x:=public.dc08r_write('submit',null,0,item);
  y:=public.dc08r_write('submit',null,0,item||'{"section":"photos","asset":"1524178232363-1fb2b075b655","album":"Test"}');
  begin perform public.dc08r_write('publish',x,1,'{}');raise exception 'admin';exception when insufficient_privilege then null;end;
  perform set_config('request.jwt.claims',json_build_object('sub',d,'aal','aal2')::text,true);
  z:=public.dc08r_write('submit',null,0,item);
  begin perform public.dc08r_write('publish',z,1,'{}');raise exception 'self';exception when insufficient_privilege then null;end;
  perform public.dc08r_write('return',x,1,'{"reason":"Revoir le titre"}');
  perform public.dc08r_write('schedule',y,1,jsonb_build_object('due',now()+interval '1 day'));
  if public.dc08r_feed(null,1)<>'[]' then raise exception 'premature';end if;
  perform set_config('request.jwt.claims',json_build_object('sub',a,'aal','aal2')::text,true);
  if jsonb_array_length(public.dc08r_desk(1)->'items')<>2 then raise exception 'cross';end if;
  perform public.dc08r_write('submit',x,2,item||'{"title":"Nouveau titre"}');
  perform set_config('request.jwt.claims',json_build_object('sub',d,'aal','aal2')::text,true);
  begin perform public.dc08r_write('publish',x,1,'{}');raise exception 'version';exception when insufficient_privilege then null;end;
  perform public.dc08r_write('publish',x,3,'{}');
  if public.dc08r_feed('tv',1)->0->>'title' is distinct from 'Nouveau titre' or (public.dc08r_feed(null,1)->0) ?| array['author','reason','version'] then raise exception 'public';end if;
  update edenlife_private.r_posts set release_at=now()-interval '1 second' where id=y;
  if jsonb_array_length(public.dc08r_feed('photos',1))<>1 then raise exception 'scheduled';end if;
  perform public.dc08r_write('withdraw',x,4,'{"reason":"Fin du test"}');
  if public.dc08r_feed('tv',1)<>'[]' or (select count(*) from edenlife_private.r_log where post=x)<>5 then raise exception 'history';end if;
  raise exception using errcode='Z0801',message='rollback';
 exception when sqlstate 'Z0801' then null;
 end;
 if exists(select from auth.users where id in (a,b,d)) or exists(select from edenlife_private.r_posts where author in(a,d)) then raise exception 'cleanup';end if;
end $test$;
