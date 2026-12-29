-- Run in Preview only. Synthetic users are banned and the entire fixture is rolled back.
do $qa$
declare
 d uuid:=gen_random_uuid(); a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); n uuid:=gen_random_uuid();
 doc uuid; ref text; opt jsonb; k text; item jsonb; c uuid; s uuid; x uuid; y uuid; eid uuid; tok text; other text; test_id uuid; office uuid; territorial uuid; term timestamptz; photo text:='UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA';
begin
 begin
  select id,country_id into strict s,c from public.dc08_slots where position_code='CD' and not exists(select from public.dc08_mandates where slot_id=dc08_slots.id) and not exists(select from public.dc08_invites where slot_id=dc08_slots.id) limit 1;
  foreach test_id in array array[d,a,b,n] loop
   insert into auth.users(id,email,email_confirmed_at,banned_until,raw_user_meta_data) values(test_id,test_id::text||'@example.invalid',now(),now()+interval '1 year','{}');
   update public.profiles set status='active',first_name='Test',last_name='Preview' where id=test_id;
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
  select badge,ends into strict office,term from public.dc08n_directory() where area='national';
  select badge into strict territorial from public.dc08n_directory() where area='level1';
  opt:=jsonb_build_object('badge',territorial,'lang','fr','kind','NOM','subject','Mandat fictif','body','Exercice strictement fictif','event_at','2027-01-03T15:00Z','place','Test');
  foreach k in array array['NOM','ATT','CER','CON','INV','MIS','PV'] loop
   doc:=public.dc08o_write('create',null,null,opt||jsonb_build_object('kind',k));
  end loop;
  if public.dc08o_read()->'counts'->>'draft' is distinct from '7' then raise exception 'templates';end if;
  if public.dc08o_read()->'items'->0 ? 'body' then raise exception 'summary';end if;
  perform public.dc08o_write('submit',doc,1);
  begin perform public.dc08o_write('approve',doc,2);raise exception 'self review';exception when insufficient_privilege then null;end;
  perform set_config('request.jwt.claims',json_build_object('sub',b,'aal','aal2')::text,true);
  if public.dc08o_read(doc)->'items'<>'[]'::jsonb then raise exception 'third party';end if;
  perform set_config('request.jwt.claims',json_build_object('sub',n,'aal','aal1')::text,true);
  if public.dc08o_read(doc)->'items'<>'[]'::jsonb then raise exception 'MFA';end if;
  begin perform public.dc08o_write('approve',doc,2);raise exception 'low aal';exception when insufficient_privilege then null;end;
  perform set_config('request.jwt.claims',json_build_object('sub',n,'aal','aal2')::text,true);
  begin perform public.dc08o_write('return',doc,2);raise exception 'reason';exception when insufficient_privilege then null;end;
  perform public.dc08o_write('return',doc,2,'{"reason":"Objet à préciser"}');
  perform set_config('request.jwt.claims',json_build_object('sub',a,'aal','aal2')::text,true);
  begin perform public.dc08o_write('submit',doc,3);raise exception 'must edit';exception when insufficient_privilege then null;end;
  perform public.dc08o_write('edit',doc,3,opt||'{"subject":"Nouvel objet"}'::jsonb);
  perform public.dc08o_write('submit',doc,4);
  perform set_config('request.jwt.claims',json_build_object('sub',n,'aal','aal2')::text,true);
  begin perform public.dc08o_write('approve',doc,2);raise exception 'stale';exception when insufficient_privilege then null;end;
  perform public.dc08o_write('approve',doc,5);
  begin perform public.dc08o_write('sign',doc,6,'{"confirm":"yes"}');raise exception 'issuer';exception when insufficient_privilege then null;end;
  perform set_config('request.jwt.claims',json_build_object('sub',d,'aal','aal2')::text,true);
  begin perform public.dc08o_write('sign',doc,6);raise exception 'confirmation';exception when insufficient_privilege then null;end;
  perform public.dc08o_write('sign',doc,6,'{"confirm":"yes"}');
  item:=public.dc08o_read(doc)->'items'->0;ref:=item->>'reference';
  if ref is null or ref!~'^ELI-PRE-[0-9]{4}-PV-[0-9]{6,}$' or item->>'state'<>'signed' or item->>'subject'<>'Nouvel objet'
    or jsonb_array_length(item->'history')<>7 then raise exception 'record';end if;
  begin perform public.dc08o_write('edit',doc,7,opt);raise exception 'immutability';exception when insufficient_privilege then null;end;
  perform public.dc08o_write('withdraw',doc,7,'{"reason":"Fin de test"}');
  item:=public.dc08o_read(doc)->'items'->0;
  if item->>'reference' is distinct from ref or item->>'state' is distinct from 'withdrawn' then raise exception 'archive';end if;
  perform public.dc08_revoke_mandate(x,'fin test');
  perform set_config('request.jwt.claims',json_build_object('sub',a,'aal','aal2')::text,true);
  if public.dc08o_read(doc)->'items'<>'[]'::jsonb then raise exception 'revoked';end if;
  raise exception using errcode='Z0801',message='rollback fixtures';
 exception when sqlstate 'Z0801' then null;
 end;
 if exists(select from auth.users where id in(d,a,b,n)) or exists(select from edenlife_private.o_documents where author=a) then raise exception 'cleanup';end if;
end $qa$;
