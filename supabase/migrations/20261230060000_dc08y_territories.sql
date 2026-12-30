-- EDENLIFE V2 Preview. No automatic geographical imports or appointments.
create table edenlife_private.dc08y_registry (
 unit_id uuid primary key references public.dc08_units(id),
 kind text not null check(kind in ('department','province','state','territory','region','district','county','municipality','sector','locality')),
 authority_id uuid not null references public.dc08_authorities(id),
 created_at timestamptz not null default now()
);
alter table edenlife_private.dc08y_registry enable row level security;
revoke all on edenlife_private.dc08y_registry from public,anon,authenticated;

create function public.dc08y_countries() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'name',c.name,'iso_code',c.iso_code,'total',coalesce(t.n,0)) order by c.name),'[]'::jsonb)
 from public.dc08_countries c left join (select country_id,count(*) n from public.dc08_units group by country_id) t on t.country_id=c.id
 where edenlife_private.dc08_actor() is not null and
 (edenlife_private.dc08_authority(c.id,false) is not null or edenlife_private.dc08e_country_supervision(c.id))
$$;
create function public.dc08y_tree(p_country uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare manager boolean:=edenlife_private.dc08_authority(p_country,false) is not null;
begin
 if edenlife_private.dc08_actor() is null or not (manager or coalesce(edenlife_private.dc08e_country_supervision(p_country),false))
 or not exists(select 1 from public.dc08_countries where id=p_country) then raise insufficient_privilege; end if;
 return jsonb_build_object('manage',manager,'units',coalesce((
 select jsonb_agg(jsonb_build_object('id',u.id,'name',u.name,'code',u.code,'parent_id',u.parent_id,'level',u.level,
 'kind',coalesce(r.kind,case u.level when 1 then 'department' when 2 then 'region' else 'sector' end),
 'slots',(select count(*) from public.dc08_slots s where s.unit_id=u.id)) order by u.level,u.name)
 from public.dc08_units u left join edenlife_private.dc08y_registry r on r.unit_id=u.id where u.country_id=p_country
 ),'[]'::jsonb));
end $$;

-- Owner-only implementation. The caller verifies the mandate and records attribution.
create function edenlife_private.dc08y_provision(p_country uuid,p_parent uuid,p_kind text,p_code text,p_name text) returns uuid
language plpgsql security invoker set search_path='' as $$
declare iso text; lvl smallint:=1; target uuid; n int;
begin
 select iso_code into iso from public.dc08_countries where id=p_country for update;
 if iso is null then raise invalid_parameter_value; end if;
 if p_parent is not null then
  select level+1 into lvl from public.dc08_units where id=p_parent and country_id=p_country;
 end if;
 if lvl is null or lvl>3 or (iso='HT' and lvl=1) or p_kind is null or not (
  (lvl=1 and p_kind in ('department','province','state','territory','region')) or
  (lvl=2 and p_kind in ('region','district','county','municipality')) or
  (lvl=3 and p_kind in ('sector','municipality','district','locality'))
 ) then raise invalid_parameter_value; end if;
 p_code:=upper(trim(p_code));
 p_name:=trim(regexp_replace(p_name,'[[:space:]]+',' ','g'));
 if p_code is null or p_code !~ '^[A-Z0-9_-]{1,32}$' or p_name is null or length(p_name) not between 1 and 120 or p_name ~ '[[:cntrl:]]'
 then raise invalid_parameter_value; end if;
 if exists(select 1 from public.dc08_units where country_id=p_country and parent_id is not distinct from p_parent and lower(name)=lower(p_name))
 then raise unique_violation; end if;
 insert into public.dc08_units(country_id,parent_id,parent_level,level,code,name)
 values(p_country,p_parent,case when lvl>1 then lvl-1 end,lvl,p_code,p_name) returning id into target;
 insert into public.dc08_slots(country_id,unit_id,level,position_code)
 select p_country,target,lvl,code from public.dc08_positions where level=lvl;
 get diagnostics n=row_count;
 if n<>(array[9,5,3])[lvl] then raise exception 'Incomplete position catalogue'; end if;
 return target;
end $$;
revoke all on function edenlife_private.dc08y_provision(uuid,uuid,text,text,text) from public,anon,authenticated;

create function public.dc08y_create(p_country uuid,p_parent uuid,p_kind text,p_code text,p_name text) returns uuid
language plpgsql security definer set search_path='' as $$
declare issuer uuid:=edenlife_private.dc08_authority(p_country,false); target uuid;
begin
 if issuer is null then raise insufficient_privilege; end if;
 perform 1 from public.dc08_authorities where id=issuer and revoked_at is null for update;
 if not found or edenlife_private.dc08_authority(p_country,false) is distinct from issuer then raise insufficient_privilege; end if;
 target:=edenlife_private.dc08y_provision(p_country,p_parent,p_kind,p_code,p_name);
 insert into edenlife_private.dc08y_registry(unit_id,kind,authority_id) values(target,p_kind,issuer);
 return target;
end $$;
revoke all on function public.dc08y_countries(),public.dc08y_tree(uuid),public.dc08y_create(uuid,uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.dc08y_countries(),public.dc08y_tree(uuid),public.dc08y_create(uuid,uuid,text,text,text) to authenticated;
