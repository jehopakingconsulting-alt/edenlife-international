begin;
do $$ begin
 if has_function_privilege('anon','public.dc09a_verify(uuid)','execute') or has_table_privilege('authenticated','edenlife_private.a_cards','select')
 or public.dc09a_verify(gen_random_uuid()) is not null then raise exception 'Unexpected visibility';end if;
 begin perform public.dc09a_file(gen_random_uuid());raise exception 'Unexpected read';exception when insufficient_privilege then null;end;
 begin perform public.dc09a_card(gen_random_uuid(),'issue');raise exception 'Unexpected issue';exception when insufficient_privilege then null;end;
end $$;
rollback;
