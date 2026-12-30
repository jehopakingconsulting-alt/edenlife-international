-- Run as migration owner on the dedicated Preview only. All sample rows are rolled back.
begin;
do $$
declare ca uuid:=(select id from public.dc08_countries where iso_code='CA'); ht uuid:=(select id from public.dc08_countries where iso_code='HT'); a uuid;b uuid;c uuid;
begin
 if has_function_privilege('anon','public.dc08y_tree(uuid)','execute') or has_function_privilege('anon','public.dc08y_create(uuid,uuid,text,text,text)','execute') or has_function_privilege('authenticated','edenlife_private.dc08y_provision(uuid,uuid,text,text,text)','execute') then raise exception 'Unexpected access'; end if;
 begin perform public.dc08y_create(ca,null,'province','TEST','Test');raise exception 'Unexpected authority';exception when insufficient_privilege then null;end;
 a:=edenlife_private.dc08y_provision(ca,null,'province','TEST1','Test province');
 b:=edenlife_private.dc08y_provision(ca,a,'region','TEST2','Test region');
 c:=edenlife_private.dc08y_provision(ca,b,'municipality','TEST3','Test municipalité');
 if (select count(*) from public.dc08_slots where unit_id in (a,b,c))<>17 then raise exception 'Wrong seats';end if;
 begin perform edenlife_private.dc08y_provision(ht,null,'department','TEST','Test');raise exception 'HT root';exception when invalid_parameter_value then null;end;
 begin perform edenlife_private.dc08y_provision(ht,a,'region','TEST','Test');raise exception 'Cross-country';exception when invalid_parameter_value then null;end;
 begin perform edenlife_private.dc08y_provision(ca,c,'sector','TEST','Test');raise exception 'Fourth level';exception when invalid_parameter_value then null;end;
 begin perform edenlife_private.dc08y_provision(ca,a,'region','TEST4',' test   region ');raise exception 'Duplicate';exception when unique_violation then null;end;
 begin perform edenlife_private.dc08y_provision(ca,a,'region','test2','Different');raise exception 'Duplicate code';exception when unique_violation then null;end;
end $$;
select count(*) as temporary_units from public.dc08_units;
rollback;
