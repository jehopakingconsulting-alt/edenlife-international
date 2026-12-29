-- Run in Preview only. Synthetic users are banned and the entire fixture is rolled back.
do $qa$
declare
 d uuid:=gen_random_uuid(); a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); n uuid:=gen_random_uuid();
 c uuid; s uuid; x uuid; y uuid; eid uuid; tok text; other text; test_id uuid;
begin
 begin
  select id,country_id into strict s,c from public.dc08_slots where position_code='CD' and not exists(select from public.dc08_mandates where slot_id=dc08_slots.id) and not exists(select from public.dc08_invites where slot_id=dc08_slots.id) limit 1;
  foreach test_id in array array[d,a,b,n] loop
   insert into auth.users(id,email,email_confirmed_at,banned_until,raw_user_meta_data) values(test_id,test_id::text||'@example.invalid',now(),now()+interval '1 year','{}');
   update public.profiles set status='active' where id=test_id;
  end loop;
  update public.account_access set role='executive_management' where user_id=d;
  update public.account_access set role='coordinator' where user_id=n;
  insert into public.dc08_authorities(user_id,kind) values(d,'dg');
  perform set_config('request.jwt.claims',json_build_object('sub',d,'aal','aal2')::text,true);
  perform public.dc08_delegate_national(n,c);
  select access_code into strict tok from public.dc08_issue_invite(s,a);
  select access_code into strict other from public.dc08e_nominate('national','DN',c,null,a,now(),now()+interval '30 days');
  select id into strict eid from public.dc08m_feed(true,1) where subject_id=a and scope='territorial';
  if public.dc08m_ack(eid) then raise exception 'cross ack'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',a,'aal','aal1')::text,true);
  if exists(select from public.dc08m_feed(false,1)) or public.dc08m_ack(eid) then raise exception 'AAL1'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',a,'aal','aal2')::text,true);
  if not public.dc08m_ack(eid) then raise exception 'receipt'; end if;
  if public.dc08m_ack(eid) then raise exception 'duplicate receipt'; end if;
  x:=public.dc08_activate_invite(tok); y:=public.dc08e_accept(other);
  if (select count(*) from public.dc08m_feed(false,1))<>4 then raise exception 'history'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',b,'aal','aal2')::text,true);
  if exists(select from public.dc08m_feed(false,1)) or exists(select from public.dc08m_feed(true,1)) then raise exception 'isolation'; end if;
  begin perform public.dc08m_replace(x,false,b,'test',null); raise exception 'member'; exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',json_build_object('sub',n,'aal','aal2')::text,true);
  if (select count(*) from public.dc08m_feed(true,1) where subject_id=a)<>2 then raise exception 'national scope'; end if;
  begin perform public.dc08m_replace(y,true,b,'test',now()+interval '60 days'); raise exception 'national privilege'; exception when insufficient_privilege then null; end;
  begin perform public.dc08m_replace(x,false,gen_random_uuid(),'test',null); raise exception 'unknown'; exception when insufficient_privilege then null; end;
  if not exists(select from public.dc08_mandates where id=x and revoked_at is null) then raise exception 'atomicity'; end if;
  select access_code into strict tok from public.dc08m_replace(x,false,b,'test',null);
  begin perform public.dc08m_replace(x,false,a,'test',null); raise exception 'stale'; exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',json_build_object('sub',d,'aal','aal2')::text,true);
  select access_code into strict other from public.dc08m_replace(y,true,b,'test',now()+interval '60 days');
  if (select count(*) from public.dc08m_feed(true,1) where subject_id=a and event_kind='ended')<>2 then raise exception 'termination'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',b,'aal','aal2')::text,true);
  perform public.dc08_activate_invite(tok); perform public.dc08e_accept(other);
  if (select count(*) from public.dc08m_feed(false,1))<>4 then raise exception 'successor'; end if;
  raise exception using errcode='Z0801',message='rollback fixtures';
 exception when sqlstate 'Z0801' then null;
 end;
 if exists(select from auth.users where id in(d,a,b,n)) or exists(select from edenlife_private.dc08m_events where subject_id in(a,b)) then raise exception 'cleanup'; end if;
end $qa$;
