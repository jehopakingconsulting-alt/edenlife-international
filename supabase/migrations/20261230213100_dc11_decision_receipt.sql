create or replace function public.dc11_review(p_id uuid default null,p_decision text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=edenlife_private.dc08_actor(); chosen uuid; result jsonb;
begin
 if actor is null then return null; end if;
 if p_id is not null then
  if p_decision is null or p_decision not in ('approved','declined') then return null; end if;
  select m.id into chosen from public.dc08_mandates m join public.dc08_slots s on s.id=m.slot_id
    join edenlife_private.dc11_applications a on a.unit_id=s.unit_id
   where a.id=p_id and a.status='pending' and m.user_id=actor and m.revoked_at is null
     and s.level=1 and s.position_code in ('CD','SDRH')
     and a.email<>lower((select email from auth.users where id=actor))
   limit 1 for update of m,a;
  if chosen is null then return null; end if;
  update edenlife_private.dc11_applications set status=p_decision,decided_by=actor,
    decided_at=now(),mandate_id=chosen where id=p_id and status='pending';
  if not found then return null; end if;
  return (select jsonb_build_object('saved',true,'email',email,'locale',locale) from edenlife_private.dc11_applications where id=p_id and decided_by=actor);
 end if;
 with units as (select distinct u.id,u.name from public.dc08_mandates m
 join public.dc08_slots s on s.id=m.slot_id join public.dc08_units u on u.id=s.unit_id
 where m.user_id=actor and m.revoked_at is null and s.level=1 and s.position_code in ('CD','SDRH'))
 select case when exists(select 1 from units) then jsonb_build_object(
 'units',(select jsonb_agg(name) from units),
 'requests',coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'name',a.full_name,'city',a.city,
 'department',u.name,'email',a.email,'date',a.submitted_at) order by a.submitted_at)
 from edenlife_private.dc11_applications a join units u on u.id=a.unit_id where a.status='pending'),'[]'::jsonb)) end into result;
 return result;
end $$;
