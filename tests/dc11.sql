begin;
do $$begin
if public.dc11_submit('membership','example@example.org','fr',true,'Test Test','Test','NORD') is not true then raise exception 'submit'; end if;
perform public.dc11_submit('membership','example@example.org','fr',true,'Test Test','Test','NORD');
if (select count(*) from edenlife_private.dc11_applications where email='example@example.org')<>1 then raise exception 'duplicate'; end if;
if public.dc11_submit('membership','test@example.org','fr',true,'Test Test','Test','UNKNOWN') then raise exception 'invalid unit'; end if;
if public.dc11_submit('newsletter','test@example.org','fr',false) then raise exception 'consent'; end if;
if not public.dc11_submit('newsletter','test@example.org','fr',true) then raise exception 'newsletter'; end if;
if public.dc11_review() is not null then raise exception 'scope'; end if;
end $$;
rollback;
