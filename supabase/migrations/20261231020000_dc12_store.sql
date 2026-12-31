-- Price enquiries only. No order, payment or inventory movement.
create table edenlife_private.dc12_store_requests(
 id uuid primary key default gen_random_uuid(),
 client_ref uuid not null unique,
 member_id uuid default auth.uid() references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 name text not null check(length(name) between 2 and 120),
 email text not null check(length(email)<=254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'),
 locale text not null check(locale in ('fr','en','es')),
 items jsonb not null,
 handled_at timestamptz, handled_by uuid
);
alter table edenlife_private.dc12_store_requests enable row level security;
revoke all on edenlife_private.dc12_store_requests from public,anon,authenticated;
create index dc12_pending on edenlife_private.dc12_store_requests(created_at) where handled_at is null;
create function public.dc12_price_request(p_ref uuid,p_name text,p_email text,p_locale text,p_items jsonb,p_consent boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare item record;
begin
 if p_consent is not true or p_ref is null or p_items is null or jsonb_typeof(p_items)<>'object' or p_items='{}'::jsonb then return false; end if;
 for item in select * from jsonb_each(p_items) loop
  if item.key not in ('tote','notebook','mug') or jsonb_typeof(item.value)<>'number'
    or item.value::text !~ '^([1-9]|1[0-9]|20)$' then return false; end if;
 end loop;
 insert into edenlife_private.dc12_store_requests(client_ref,name,email,locale,items)
 values(p_ref,trim(p_name),lower(trim(p_email)),p_locale,p_items)
 on conflict (client_ref) do nothing;
 return true;
end $$;
create function public.dc12_store_desk(p_complete uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=edenlife_private.dc08_actor();
begin
 if actor is null or edenlife_private.dc08e_dg() is not true or not exists(
   select 1 from public.account_access where user_id=actor and role='executive_management'
 ) then return null; end if;
 if p_complete is not null then
   update edenlife_private.dc12_store_requests set handled_at=now(),handled_by=actor where id=p_complete and handled_at is null;
   return jsonb_build_object('saved',found);
 end if;
 return (select coalesce(jsonb_agg(to_jsonb(r) order by r.created_at),'[]'::jsonb)
   from (select id,created_at,name,email,locale,items from edenlife_private.dc12_store_requests
    where handled_at is null order by created_at limit 100) r);
end $$;
revoke all on function public.dc12_price_request(uuid,text,text,text,jsonb,boolean),public.dc12_store_desk(uuid) from public,anon,authenticated;
grant execute on function public.dc12_price_request(uuid,text,text,text,jsonb,boolean) to anon,authenticated;
grant execute on function public.dc12_store_desk(uuid) to authenticated;
