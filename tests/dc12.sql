begin;
do $$
declare ref uuid:=gen_random_uuid();
begin
 if not public.dc12_price_request(ref,'Demo test','demo@example.org','fr','{"tote":2,"notebook":1}',true) then raise exception 'submit'; end if;
 perform public.dc12_price_request(ref,'Demo test','demo@example.org','fr','{"tote":2,"notebook":1}',true);
 if (select count(*) from edenlife_private.dc12_store_requests where client_ref=ref)<>1 then raise exception 'duplicate';end if;
 if public.dc12_price_request(gen_random_uuid(),'Demo test','demo@example.org','fr','{"tote":0}',true)
 or public.dc12_price_request(gen_random_uuid(),'Demo test','demo@example.org','fr','{"mug":1}',false)
 or public.dc12_price_request(gen_random_uuid(),'Demo test','demo@example.org','fr','{"unknown":1}',true)
 then raise exception 'invalid request';end if;
 if public.dc12_store_desk() is not null then raise exception 'desk';end if;
end $$;
rollback;
