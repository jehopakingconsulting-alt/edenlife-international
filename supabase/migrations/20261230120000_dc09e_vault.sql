-- Preview only. Immutable PDF attachments. No public object URLs.
create table edenlife_private.e_originals(
 id uuid primary key default gen_random_uuid(),
 record_id uuid not null references edenlife_private.d_register(id),
 revision integer not null,
 uploader uuid not null,
 created timestamptz not null default clock_timestamp(),
 payload bytea not null check(octet_length(payload) between 12 and 2097152),
 fingerprint text generated always as (encode(sha256(payload),'hex')) stored,
 unique(record_id,revision),unique(record_id,fingerprint)
);
alter table edenlife_private.e_originals enable row level security;
revoke all on edenlife_private.e_originals from public,anon,authenticated;
create function public.dc09e_vault(op text,p_id uuid,p_revision integer default null,p_file uuid default null,p_content text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r jsonb; b bytea; h text; result jsonb;
begin
 if op='deposit' then perform edenlife_private.dc08_lock();end if;
 r:=public.dc09d_register('read',jsonb_build_object('id',p_id));
 if r->>'own' is distinct from 'true' and r->>'assigned' is distinct from 'true' then raise exception 'denied';end if;
 if op='list' then
 select coalesce(jsonb_agg(jsonb_build_object('id',id,'revision',revision,'bytes',octet_length(payload),'created',created,'sha256',fingerprint) order by revision desc),'[]')
 into result from edenlife_private.e_originals where record_id=p_id;
 elsif op='download' then
 select jsonb_build_object('content',encode(payload,'base64'),'sha256',fingerprint) into result
 from edenlife_private.e_originals where record_id=p_id and id=p_file;
 elsif op='deposit' then
 if r->>'own' is distinct from 'true' or r->>'state' not in ('draft','returned') or p_revision is distinct from (r->>'revision')::integer
 or p_content is null or length(p_content)>2796204 then raise exception 'denied';end if;
 b:=decode(p_content,'base64');
 if octet_length(b) not between 12 and 2097152 or substring(b from 1 for 5)<>convert_to('%PDF-','UTF8')
 or encode(substring(b from greatest(1,octet_length(b)-31)),'escape') !~ '%%EOF[[:space:]]*$' then raise exception 'pdf';end if;
 if (select count(*) from edenlife_private.e_originals where record_id=p_id)>=4 or
 (select coalesce(sum(octet_length(payload)),0) from edenlife_private.e_originals)+octet_length(b)>33554432 then raise exception 'capacity';end if;
 h:=encode(sha256(b),'hex');
 perform public.dc09d_register('save',r||jsonb_build_object('note','PDF · SHA-256 '||h));
 insert into edenlife_private.e_originals(record_id,revision,uploader,payload)
 values(p_id,p_revision+1,(r->>'owner_id')::uuid,b) returning to_jsonb(id) into result;
 end if;
 if result is null then raise exception 'denied';end if;
 return result;
end $$;
revoke all on function public.dc09e_vault(text,uuid,integer,uuid,text) from public,anon,authenticated;
grant execute on function public.dc09e_vault(text,uuid,integer,uuid,text) to authenticated;
