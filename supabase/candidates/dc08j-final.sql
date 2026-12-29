begin;
-- Only the private application schema is changed. Recheck the persisted
-- metadata before commit, even when the initial Storage check has none.
create table edenlife_private.j_pending_checks(
 id uuid primary key default gen_random_uuid(), object_name text not null
);
alter table edenlife_private.j_pending_checks enable row level security;
revoke all on edenlife_private.j_pending_checks from public,anon,authenticated;
create function edenlife_private.j_verify_commit() returns trigger
language plpgsql security definer set search_path='' as $$
declare details jsonb;
begin
 select metadata into details from storage.objects
 where bucket_id='edenlife-media-pilot' and name=new.object_name;
 if not found or edenlife_private.j_file(new.object_name,details,true) is not true then
  raise exception 'Invalid final media metadata' using errcode='23514';
 end if;
 delete from edenlife_private.j_pending_checks where id=new.id;
 return null;
end$$;
revoke all on function edenlife_private.j_verify_commit() from public,anon,authenticated;
create constraint trigger dc08j_verify_at_commit after insert on edenlife_private.j_pending_checks
deferrable initially deferred for each row execute function edenlife_private.j_verify_commit();
create function edenlife_private.j_stage(path text, details jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if path is null or path !~ '^[a-f0-9-]{36}/(image([1-9]|10)|video[1-4])$'
  or edenlife_private.active_role() is null then return false; end if;
 perform 1 from edenlife_private.j_dossiers where id::text=split_part(path,'/',1)
  and author=auth.uid() and state='draft' for update;
 if not found then return false; end if;
 if details->>'size' is not null and details->>'mimetype' is not null
   and edenlife_private.j_file(path,details,true) is not true then return false; end if;
 insert into edenlife_private.j_pending_checks(object_name) values(path);
 return true;
end$$;
revoke all on function edenlife_private.j_stage(text,jsonb) from public,anon;
grant execute on function edenlife_private.j_stage(text,jsonb) to authenticated;
alter policy dc08j_insert on storage.objects with check
 (bucket_id='edenlife-media-pilot' and edenlife_private.j_stage(name,metadata));
commit;
