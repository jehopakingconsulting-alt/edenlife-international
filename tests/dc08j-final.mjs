// Run with @electric-sql/pglite installed in a disposable test workspace
import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite()
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
const exec=s=>db.exec(s)
const run=async(s,params=[])=> (await db.query(s,params)).rows[0]?.v
const rpc=(a='list',d=null,v=null,msg='')=>run('select public.dc08j($1,$2,$3,$4) v',[a,d,v,msg])
const as=(i,aal='aal2')=>exec("set role authenticated; set test.id='"+id(i)+"'; set test.aal='"+aal+"'")
const deny=async(fn)=>{await assert.rejects(fn);rejections++}
let rejections=0
try{
await exec(`create role anon; create role authenticated; create schema storage;create schema auth; create schema edenlife_private;
create table public.profiles(id uuid primary key,status text);
create table public.account_access(user_id uuid primary key,role text);
create function auth.uid() returns uuid language sql as $$select current_setting('test.id')::uuid$$;
create function edenlife_private.active_role() returns text language sql security definer as $$
 select role from public.account_access join public.profiles on id=user_id where id=auth.uid() and status='active' and (role='member' or current_setting('test.aal')='aal2')$$;
create table storage.objects(bucket_id text,name text,metadata jsonb,unique(bucket_id,name));
alter table storage.objects enable row level security;
grant usage on schema storage,edenlife_private to authenticated;
grant select,insert,update,delete on storage.objects to authenticated;`)
for(let i=1;i<=12;i++)await exec("insert into profiles values('"+id(i)+"','active');insert into account_access values('"+id(i)+"','"+(['','member','ambassador','administrator','executive_management','coordinator'][i]||'member')+"')")
await exec(readFileSync('supabase/candidates/dc08j.sql','utf8'))
await exec(readFileSync('supabase/candidates/dc08j-final.sql','utf8'))
await exec("set role anon")
await deny(()=>rpc())
await as(1,'aal1')
const d=(await rpc('open')).items[0].id
const put=(f,size=400000,type='image/webp')=>run("insert into storage.objects values('edenlife-media-pilot',$1,$2)",[d+'/'+f,JSON.stringify({size,mimetype:type})])
await deny(()=>rpc('submit',d,0,'Test approved'))
await exec("begin;insert into storage.objects values('edenlife-media-pilot','"+d+"/image1',null);rollback;")
await deny(()=>exec("insert into storage.objects values('edenlife-media-pilot','"+d+"/image1',null)"))
await deny(()=>exec("insert into storage.objects values('edenlife-media-pilot','"+d+"/video1','{}')"))
await deny(()=>put('image1',400001))
await deny(()=>put('video1',4000001,'video/mp4'))
await deny(()=>put('image1',500,'video/mp4'))
await deny(()=>put('image11'))
await deny(()=>put('video5'))
await deny(()=>put('image1/nested'))
await as(2)
await deny(()=>put('image1'))
await as(1)
for(let i=1;i<=10;i++)await put('image'+i)
for(let i=1;i<=4;i++)await put('video'+i,4000000,'video/mp4')
await deny(()=>put('image1'))
await exec("delete from storage.objects; update storage.objects set name='changed'")
assert.equal((await rpc()).items[0].files.length,14)
await as(3,'aal1');await deny(()=>rpc())
await as(3);assert.equal((await rpc()).items.length,0)
assert.equal((await rpc()).used,20000000)
await as(1);await rpc('submit',d,0,'Présentation')
for(let i of [2,5]){
 await as(i);assert.equal((await rpc()).items.length,0)
 assert.equal(await run('select count(*)::int v from storage.objects'),0)
 await deny(()=>rpc('approve',d,1))
}
await as(3)
assert.equal(await run('select count(*)::int v from storage.objects'),14)
await deny(()=>rpc('reject',d,1,' '))
await rpc('reject',d,1,'Corriger la légende')
await as(1);await rpc('submit',d,2,'Légende corrigée')
await as(4);await deny(()=>rpc('approve',d,1))
await rpc('approve',d,3)
await rpc('unlist',d,4,'Accord retiré')
await as(1);await rpc('submit',d,5,'Autre légende');await rpc('withdraw',d,6)
await as(3);assert.equal((await rpc()).items.length,0)
await exec("reset role;update account_access set role='administrator' where user_id='"+id(1)+"'")
await as(1);await rpc('submit',d,7,'Nouvelle version');await deny(()=>rpc('approve',d,8))
await deny(()=>rpc('issue'))
await as(2,'aal1');await deny(()=>rpc('issue'))
await as(2);let c=(await rpc('issue')).code
await deny(()=>rpc('accept',c))
await rpc('revoke')
await as(6);await deny(()=>rpc('accept',c))
await as(2);c=(await rpc('issue')).code
await as(6);assert.equal((await rpc('accept',c)).linked,true)
await deny(()=>rpc('accept',c))
for(let i=2;i<=10;i++){await as(i);await rpc('open')}
await as(11);await deny(()=>rpc('open'))
await exec("reset role;update profiles set status='blocked' where id='"+id(1)+"'")
await as(1);await deny(()=>rpc())
assert.equal(await run('select count(*)::int v from storage.objects'),0)
console.log('PASS isolated SQL, 14 files / 20 MB, 10 slots, lifecycle, MFA claims, roles, referral rotation, '+rejections+' refusals')
}finally{await db.close()}
