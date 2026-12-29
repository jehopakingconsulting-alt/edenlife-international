import {pathToFileURL} from 'node:url';
import path from 'node:path';
import fs from 'node:fs/promises';
const {PGlite}=await import(process.env.PGLITE_MODULE?pathToFileURL(path.resolve(process.env.PGLITE_MODULE)).href:'@electric-sql/pglite');
const db=new PGlite();
const dir=new URL('../supabase/migrations/',import.meta.url);
const files=(await fs.readdir(dir)).filter(n=>n.endsWith('.sql')).sort();
const [ab,migration,d,e,f]=files.slice(5).map(n=>new URL(n,dir));
let passed=0;
const q=async(s,p=[]) => (await db.query(s,p)).rows;
const one=async(s,p=[]) => (await q(s,p))[0];
function check(label,ok){if(!ok)throw Error('FAIL '+label);passed++;console.log('PASS '+label)}
async function deny(label,s,p=[],codes=['42501']){try{await q(s,p)}catch(e){check(label,codes.includes(e.code));return}throw Error('FAIL accepted '+label)}
const id=n=>'20000000-0000-4000-8000-'+String(n).padStart(12,'0');
const [DG,AUTHOR,SDRH,CD,OTHER,CR,SR,ALS,SS,AMB,NATIONAL,NAT2,CA,FOREIGN,NO_MANDATE,RAFA,REV2,AMB2]=Array.from({length:18},(_,i)=>id(i+1));
let period;
async function root(){await db.exec('RESET ROLE')}
async function actor(uid,aal='aal2'){await root();await q("SELECT set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claims',$2,false)",[uid,JSON.stringify({aal})]);await db.exec('SET ROLE authenticated')}
async function create(m,a,title='Synthèse fictive',classification='internal',parent=null,month=period){return (await one('SELECT public.dc08c_create_report($1,$2,$3,$4,$5,$6,$7) id',[m,a,month,title,'Contenu fictif',classification,parent])).id}
async function action(r,v,a,t=null,b=null,reason=null){return (await one('SELECT public.dc08c_report_action($1,$2,$3,$4,$5,$6) v',[r,v,a,t,b,reason])).v}
const actSQL='SELECT public.dc08c_report_action($1,$2,$3,$4,$5,$6)';
const createSQL='SELECT public.dc08c_create_report($1,$2,$3,$4,$5,$6,$7)';
async function age(r){await root();await q("UPDATE public.dc08_reports SET submitted_at=now()-interval '25 hours',edit_until=now()-interval '1 hour' WHERE id=$1",[r]);}
async function visible(r){return (await q('SELECT id FROM public.dc08_reports WHERE id=$1',[r])).length===1}
async function contents(r){return (await q('SELECT * FROM public.dc08_report_revisions WHERE report_id=$1',[r])).length}
try{
 await db.exec(`CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE SCHEMA auth;
 CREATE TABLE auth.users(id uuid PRIMARY KEY,email text,raw_user_meta_data jsonb DEFAULT '{}'::jsonb,email_confirmed_at timestamptz);
 CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql STABLE AS $$ SELECT coalesce(nullif(current_setting('request.jwt.claims',true),'')::jsonb,'{}'::jsonb) $$;
 GRANT USAGE ON SCHEMA auth TO anon,authenticated; GRANT EXECUTE ON FUNCTION auth.uid(),auth.jwt() TO anon,authenticated;`);
 for(const name of ['20261227000000_dc03_v2_baseline.sql','20261228_restrict_profile_reads.sql','20261229000000_dc05_staff_mfa.sql','20261229010000_dc07_workflows.sql','20261229020000_dc07d_report_corrections.sql']) await db.exec(await fs.readFile(new URL(name,dir),'utf8'));
 await db.exec(await fs.readFile(ab,'utf8'));
 for(const [i,u] of [DG,AUTHOR,SDRH,CD,OTHER,CR,SR,ALS,SS,AMB,NATIONAL,NAT2,CA,FOREIGN,NO_MANDATE,RAFA,REV2,AMB2].entries()){
 await q("INSERT INTO auth.users(id,email,email_confirmed_at) VALUES($1,$2,now())",[u,'synthetic-'+i+'@example.invalid']);
 const role=u===DG?'executive_management':(u===AMB||u===AMB2?'ambassador':([NATIONAL,NAT2,REV2].includes(u)?'coordinator':'member'));
 await q('UPDATE public.account_access SET role=$2 WHERE user_id=$1',[u,role]);
 }
 const project=id(99),legacy=id(100);
 await q("INSERT INTO public.projects(id,title,published) VALUES($1,'Legacy synthetic',false)",[project]);
 await q("INSERT INTO public.mission_reports(id,project_id,author_id,title,body) VALUES($1,$2,$3,'Legacy report','Keep unchanged')",[legacy,project,AMB]);
 const old=await one('SELECT to_jsonb(r) AS x FROM public.mission_reports r WHERE id=$1',[legacy]);

 await db.exec(await fs.readFile(migration,'utf8'));
 const ht=(await one("SELECT id FROM public.dc08_countries WHERE iso_code='HT'")).id;
 const ca=(await one("INSERT INTO public.dc08_countries(iso_code,name) VALUES('CA','Test Canada') RETURNING id")).id;
 const west=(await one("SELECT id FROM public.dc08_units WHERE code='OUEST1'")).id;
 const otherUnit=(await one("SELECT id FROM public.dc08_units WHERE code='OUEST2'")).id;
 const region=(await one("INSERT INTO public.dc08_units(country_id,parent_id,parent_level,level,code,name) VALUES($1,$2,1,2,'TEST_R','Région test') RETURNING id",[ht,west])).id;
 const sector=(await one("INSERT INTO public.dc08_units(country_id,parent_id,parent_level,level,code,name) VALUES($1,$2,2,3,'TEST_S','Secteur test') RETURNING id",[ht,region])).id;
 const foreign=(await one("INSERT INTO public.dc08_units(country_id,level,code,name) VALUES($1,1,'TEST','Test Canada') RETURNING id",[ca])).id;
 for(const u of [region,sector,foreign])await q("INSERT INTO public.dc08_slots(unit_id,country_id,level,position_code) SELECT u.id,u.country_id,u.level,p.code FROM public.dc08_units u JOIN public.dc08_positions p ON p.level=u.level WHERE u.id=$1",[u]);
 await q("INSERT INTO public.dc08_authorities(user_id,kind) VALUES($1,'dg')",[DG]); // synthetic bootstrap only
 async function mandate(uid,unit,code){await root();const s=(await one('SELECT id FROM public.dc08_slots WHERE unit_id=$1 AND position_code=$2',[unit,code])).id;await actor(DG);const i=await one('SELECT * FROM public.dc08_issue_invite($1,$2)',[s,uid]);await actor(uid);return (await one('SELECT public.dc08_activate_invite($1) id',[i.access_code])).id}
 const mAuthor=await mandate(AUTHOR,west,'RPP'),mSDRH=await mandate(SDRH,west,'SDRH'),mCD=await mandate(CD,west,'CD'),mOther=await mandate(OTHER,otherUnit,'CD'),mCR=await mandate(CR,region,'CR'),mSR=await mandate(SR,region,'SR'),mALS=await mandate(ALS,sector,'ALS'),mSS=await mandate(SS,sector,'SS'),mForeign=await mandate(FOREIGN,foreign,'CD'),mRAFA=await mandate(RAFA,west,'RAFA');
 await root();
 await actor(CD);await deny('CD ne crée pas rattachement ambassadeur','SELECT public.dc08c_assign_ambassador($1,$2)',[AMB,sector]);
 await actor(DG);const ambAssign=(await one('SELECT public.dc08c_assign_ambassador($1,$2) id',[AMB,sector])).id;
 check('DG attribue rattachement ambassadeur',!!ambAssign);
 await deny('double rattachement ambassadeur','SELECT public.dc08c_assign_ambassador($1,$2)',[AMB,sector],['23505']);
 await deny('membre non ambassadeur refusé','SELECT public.dc08c_assign_ambassador($1,$2)',[AUTHOR,sector]);
 await actor(AMB);check('ambassadeur voit son rattachement',(await q('SELECT id FROM public.dc08_report_ambassadors')).length===1);
 await actor(AMB2);check('autre ambassadeur ne voit pas rattachement',(await q('SELECT id FROM public.dc08_report_ambassadors')).length===0);
 await root();
 await q("INSERT INTO public.dc08_report_oversight(user_id,capability,country_id,can_read_restricted) VALUES($1,'national_reviewer',$2,true),($3,'national_reader',$4,false),($5,'international_reader',NULL,false),($6,'national_reviewer',$2,true)",[NATIONAL,ht,NAT2,ca,CA,REV2]);
 const before=await q("SELECT tablename,policyname,roles,cmd,qual,with_check FROM pg_policies WHERE schemaname='public' ORDER BY tablename,policyname");
 await db.exec(await fs.readFile(d,'utf8'));

 await db.exec(await fs.readFile(e,'utf8'));
 check('44 tables RLS cumulées',(await one("SELECT count(*)::int n FROM pg_tables WHERE schemaname='public' AND rowsecurity")).n===44);
 check('catalogue CA 9',(await one("SELECT count(*)::int n FROM public.dc08e_positions WHERE scope='international'")).n===9);
 check('catalogue CN 11',(await one("SELECT count(*)::int n FROM public.dc08e_positions WHERE scope='national'")).n===11);
 check('catalogue indépendants 2',(await one("SELECT count(*)::int n FROM public.dc08e_positions WHERE scope='independent'")).n===2);
 check('aucune nomination créée',(await one('SELECT count(*)::int n FROM public.dc08e_appointments')).n===0);
 check('aucune inscription créée',(await one('SELECT count(*)::int n FROM public.dc08e_pastor_applications')).n===0);
 const nom="SELECT * FROM public.dc08e_nominate($1,$2,$3,$4,$5,now(),now()+interval '1 year')";
 async function nominate(scope,code,c,u,user,issuer=DG){await actor(issuer);return one(nom,[scope,code,c,u,user]);}
 async function accept(user,i,aal='aal2'){await actor(user,aal);return one('SELECT public.dc08e_accept($1) id',[i.access_code]);}
 const revoke='SELECT public.dc08e_revoke($1,$2)';
 await actor(NO_MANDATE);await deny('membre ne nomme pas',nom,['national','DN',ht,null,AUTHOR]);
 await actor(DG,'aal1');await deny('MFA nomination obligatoire',nom,['national','DN',ht,null,AUTHOR]);
 await actor(DG);await deny('auto-nomination interdite',nom,['international','PDG',null,null,DG]);
 const dn=await nominate('national','DN',ht,null,NATIONAL);
 check('code nominatif 64 hex',/^[a-f0-9]{64}$/.test(dn.access_code));
 await actor(FOREIGN);await deny('code réservé au destinataire','SELECT public.dc08e_accept($1)',[dn.access_code]);
 await actor(NATIONAL,'aal1');await deny('acceptation AAL1 refusée','SELECT public.dc08e_accept($1)',[dn.access_code]);
 await accept(NATIONAL,dn);check('DN accepté',(await q('SELECT * FROM public.dc08e_my_appointments()')).length===1);
 await deny('rejeu du code refusé','SELECT public.dc08e_accept($1)',[dn.access_code]);
 await actor(DG);await deny('siège DN déjà pourvu',nom,['national','DN',ht,null,RAFA]);
 const caSeat=await nominate('international','CI',null,null,CA);await accept(CA,caSeat);
 const dosa=await nominate('independent','DOSA',ht,null,RAFA);await accept(RAFA,dosa);
 const sur=await nominate('independent','SSNCP',ht,null,REV2);await accept(REV2,sur);
 const foreignDn=await nominate('national','DN',ca,null,NAT2);await accept(NAT2,foreignDn);
 const committee1=await nominate('commission','COM',ht,west,AUTHOR,NATIONAL);await accept(AUTHOR,committee1);
 const committee2=await nominate('commission','COM',ht,west,SDRH,NATIONAL);await accept(SDRH,committee2);
 const committeeOther=await nominate('commission','COM',ht,otherUnit,OTHER);await accept(OTHER,committeeOther);
 await actor(NATIONAL);await deny('DN ne nomme pas CA',nom,['international','DDS',null,null,AMB]);
 await deny('DN ne nomme pas commission autre pays',nom,['commission','COM',ca,foreign,AMB]);
 await actor(RAFA);await deny('DOSA ne nomme pas',nom,['commission','COM',ht,west,AMB]);
 await actor(REV2);await deny('surintendant ne nomme pas',nom,['commission','COM',ht,west,AMB]);
 await db.exec('RESET ROLE; SET ROLE anon');
 check('annuaire public 11 unités HT',(await q('SELECT * FROM public.dc08e_pastor_directory()')).length===11);
 await deny('anonyme ne lit candidatures','SELECT * FROM public.dc08e_pastor_applications');
 await deny('anonyme ne dépose pas','SELECT public.dc08e_pastor_apply($1,$2,true)',[west,'Église fictive']);
 const apply='SELECT public.dc08e_pastor_apply($1,$2,$3) id';
 await actor(AMB,'aal1');await deny('consentement obligatoire',apply,[west,'Église fictive',false]);
 await deny('territoire étranger refusé',apply,[foreign,'Église fictive',true]);
 await deny('région non département refusée',apply,[region,'Église fictive',true]);
 const pastor=(await one(apply,[west,'Église fictive',true])).id;
 check('candidature vérifiée AAL1',!!pastor);
 await deny('double candidature bloquée',apply,[west,'Église fictive',true],['23505']);
 check('candidat voit sa propre demande',(await q('SELECT * FROM public.dc08e_my_pastor_application()')).length===1);
 const transition='SELECT public.dc08e_pastor_action($1,$2,$3,$4) version';
 await deny('candidat ne valide pas',transition,[pastor,0,'approve',null]);
 await actor(AMB2);check('autre candidat ne voit pas demande',(await q('SELECT * FROM public.dc08e_my_pastor_application()')).length===0);
 await deny('écriture directe refusée',"UPDATE public.dc08e_pastor_applications SET status='approved'");
 await actor(OTHER);check('commission autre département : aucune fiche',(await q('SELECT * FROM public.dc08e_commission_queue($1)',[west])).length===0);
 await deny('commission autre département : refus validation',transition,[pastor,0,'review',null]);
 await actor(AUTHOR,'aal1');check('commission MFA : file vide',(await q('SELECT * FROM public.dc08e_commission_queue($1)',[west])).length===0);
 await deny('commission MFA : contrôle refusé',transition,[pastor,0,'review',null]);
 await actor(AUTHOR);check('commission locale : fiche visible',(await q('SELECT * FROM public.dc08e_commission_queue($1)',[west])).length===1);
 await deny('pas de validation avant contrôle',transition,[pastor,0,'approve',null]);
 check('contrôle enregistré',(await one(transition,[pastor,0,'review',null])).version===1);
 await deny('même contrôleur ne valide pas',transition,[pastor,1,'approve',null]);
 await actor(SDRH);await deny('version périmée',transition,[pastor,0,'approve',null]);
 check('second membre valide',(await one(transition,[pastor,1,'approve',null])).version===2);
 await actor(REV2);check('surintendant voit file nationale',(await q('SELECT * FROM public.dc08e_commission_queue($1)',[west])).length===1);
 await deny('surintendant ne décide pas',transition,[pastor,2,'suspend','test']);
 await actor(RAFA);check('DOSA voit 11 agrégats',(await q('SELECT * FROM public.dc08e_pastor_metrics($1)',[ht])).length===11);
 check('DOSA ne voit pas fiches pastorales',(await q('SELECT * FROM public.dc08e_commission_queue($1)',[west])).length===0);
 check('DOSA ne voit pas autre pays',(await q('SELECT * FROM public.dc08e_report_overview($1,current_date)',[ca])).length===0);
 await actor(CD);check('CD tutelle : un département',(await q('SELECT * FROM public.dc08e_pastor_metrics($1)',[ht])).length===1);
 await actor(NAT2);check('DN autre pays ne voit pas HT',(await q('SELECT * FROM public.dc08e_pastor_metrics($1)',[ht])).length===0);
 await actor(CA);check('CA voit agrégats nationaux',(await q('SELECT * FROM public.dc08e_pastor_metrics($1)',[ht])).length===11);
 check('CA ne voit pas dossiers individuels',(await q('SELECT * FROM public.dc08e_commission_queue($1)',[west])).length===0);
 await deny('CA ne révoque pas',revoke,[dosa.appointment_id,'test']);

 await actor(DG);const ctxDg=(await one('SELECT public.dc08e_context() c')).c;check('DG contexte deux pays et 23 postes',ctxDg.dg&&ctxDg.countries.length===2&&ctxDg.positions.length===23);
 check('DG registre sans empreinte ni code',!(Object.keys((await q('SELECT * FROM public.dc08e_appointment_register()'))[0]).some(k=>k.includes('digest')||k.includes('token'))));
 await actor(NATIONAL);check('DN registre uniquement commissions HT',(await q('SELECT * FROM public.dc08e_appointment_register()')).every(r=>r.scope==='commission'&&r.country_id===ht));
 await actor(CA);check('CA registre nominations inaccessible',(await q('SELECT * FROM public.dc08e_appointment_register()')).length===0);
 await root();period=(await one("SELECT to_char(date_trunc('month',now()),'YYYY-MM-DD') p")).p;
 await actor(AUTHOR);const internal=await create(mAuthor,null,'Interne fictif','internal');await action(internal,0,'submit');
 await actor(SDRH);const restricted=await create(mSDRH,null,'Restreint fictif','restricted');await action(restricted,0,'submit');
 const reportList='SELECT * FROM public.dc08e_internal_reports($1,$2)';
 await actor(CA);const list=await q(reportList,[ht,period]);check('CA lit rapport interne soumis, jamais restreint',list.length===1&&list[0].id===internal);
 await actor(NAT2);check('DN étranger ne consulte pas rapports HT',(await q(reportList,[ht,period])).length===0);
 await actor(REV2);check('surintendant sans pouvoir rapport général',(await q(reportList,[ht,period])).length===0);
 await actor(CA,'aal1');check('MFA rapport général requis',(await q(reportList,[ht,period])).length===0);
 await actor(CA);await deny('lecture institutionnelle ne confère pas édition',actSQL,[internal,1,'review',null,null,null]);

 await root();
 const priorPolicies=await q("SELECT tablename,policyname,qual,with_check FROM pg_policies WHERE schemaname='public' ORDER BY tablename,policyname");
 await db.exec(await fs.readFile(f,'utf8'));
 check('F 47 tables RLS',(await one("SELECT count(*)::int n FROM pg_tables WHERE schemaname='public' AND rowsecurity")).n===47);
 check('F anciennes politiques intactes',JSON.stringify(priorPolicies)===JSON.stringify(await q("SELECT tablename,policyname,qual,with_check FROM pg_policies WHERE schemaname='public' ORDER BY tablename,policyname")));
 await actor(AUTHOR);check('F sources auteur limitées',(await q('SELECT * FROM public.dc08f_territorial_sources()')).length===1);
 await actor(CA);check('F contenu restreint non exposé',(await q('SELECT * FROM public.dc08f_territorial_feed($1)',[period])).some(x=>x.id===restricted&&x.body===null));
 await actor(FOREIGN);check('F flux territorial autre pays vide',(await q('SELECT * FROM public.dc08f_territorial_feed($1)',[period])).length===0);
 await root();
 check('F aucun rapport initial',(await one('SELECT count(*)::int n FROM public.dc08f_monthly_reports')).n===0);
 const dashF='SELECT * FROM public.dc08f_dashboard($1)';
 const createF='SELECT public.dc08f_create($1,$2,$3,$4) id';
 const readF='SELECT * FROM public.dc08f_report($1)';
 const actionF='SELECT public.dc08f_action($1,$2,$3,$4,$5,$6) v';
 const fAct=(r,v,a,title=null,body=null,reason=null)=>one(actionF,[r,v,a,title,body,reason]);
 await actor(RAFA,'aal1');check('F MFA requis dashboard',(await q(dashF,[period])).length===0);
 await deny('F MFA requis création',createF,[dosa.appointment_id,period,'Test','Test']);
 await actor(RAFA);check('F DOSA obligation attendue',(await q(dashF,[period])).some(x=>x.appointment_id===dosa.appointment_id&&x.status==='missing'));
 await deny('F DOSA ne rédige pas pour CI',createF,[caSeat.appointment_id,period,'Test','Test']);
 const liaison=(await one(createF,[dosa.appointment_id,period,'Liaison fictive','Besoins et décisions attendues fictifs'])).id;
 await deny('F unicité mensuelle',createF,[dosa.appointment_id,period,'Test','Test'],['23505']);
 await actor(CA);check('F CA ne lit pas brouillon',(await q(readF,[liaison])).length===0);
 check('F CA ne reçoit pas identifiant du brouillon',(await q(dashF,[period])).some(x=>x.appointment_id===dosa.appointment_id&&x.report_id===null&&x.status==='missing'));
 await actor(RAFA);check('F auteur soumet',(await fAct(liaison,0,'submit')).v===1);
 check('F auteur corrige dans 24h',(await fAct(liaison,1,'revise','Liaison modifiée','Contenu fictif')).v===2);
 await actor(NAT2);check('F autre pays isolé',(await q(readF,[liaison])).length===0);
 await actor(NATIONAL);check('F DN du pays lit liaison',(await q(readF,[liaison])).length===1);
 await actor(CA);await deny('F CI ne reçoit pas avant délai',actionF,[liaison,2,'receive',null,null,null]);
 await root();await q("UPDATE public.dc08f_monthly_reports SET submitted_at=now()-interval '25 hours', edit_until=now()-interval '1 hour' WHERE id=$1",[liaison]);
 await actor(RAFA);await deny('F auteur gelé après 24h',actionF,[liaison,2,'revise','Retouche','Test',null]);
 await actor(CA);check('F CI accuse réception',(await fAct(liaison,2,'receive')).v===3);
 await deny('F CI ne décide pas',actionF,[liaison,3,'approve',null,null,null]);
 await actor(DG);await deny('F retour motivé obligatoire',actionF,[liaison,3,'return',null,null,null],['22023']);
 check('F DG retourne en correction',(await fAct(liaison,3,'return',null,null,'Compléter les indicateurs')).v===4);
 await actor(RAFA);check('F auteur voit motif',(await q(readF,[liaison]))[0].reason==='Compléter les indicateurs');
 check('F auteur révise correction',(await fAct(liaison,4,'revise','Liaison finalisée','Détails fictifs')).v===5);
 check('F resoumission',(await fAct(liaison,5,'submit')).v===6);
 await root();await q("UPDATE public.dc08f_monthly_reports SET submitted_at=now()-interval '25 hours',edit_until=now()-interval '1 hour' WHERE id=$1",[liaison]);
 await actor(CA);check('F nouvelle réception',(await fAct(liaison,6,'receive')).v===7);
 await actor(DG);check('F DG approuve',(await fAct(liaison,7,'approve')).v===8);
 await actor(RAFA);await deny('F rapport approuvé immutable',actionF,[liaison,8,'revise','Test','Test',null]);
 await deny('F pas d’écriture directe','UPDATE public.dc08f_monthly_reports SET status=\'draft\'');
 await root();check('F révisions conservées',(await one('SELECT count(*)::int n FROM public.dc08f_revisions WHERE report_id=$1',[liaison])).n===3);
 check('F décisions historisées',(await one('SELECT count(*)::int n FROM public.dc08f_events WHERE report_id=$1',[liaison])).n===9);
 const finance=await nominate('national','TR',ht,null,AMB2);await accept(AMB2,finance);
 const fr=(await one(createF,[finance.appointment_id,period,'Finances fictives','Données fictives'])).id;await fAct(fr,0,'submit');
 await actor(CA);check('F CI ne voit pas rapport financier confidentiel',(await q(readF,[fr])).length===0);
 await actor(NATIONAL);check('F DN indicateurs seulement pour finance',(await q(readF,[fr])).length===0&&(await q(dashF,[period])).some(x=>x.appointment_id===finance.appointment_id&&x.report_id===null));
 await actor(DG);check('F DG lit rapport financier soumis',(await q(readF,[fr])).length===1);

 await actor(AMB,'aal1');check('adhérent se retire',(await one(transition,[pastor,2,'withdraw',null])).version===3);
 await actor(AUTHOR);check('retrait : dossier non visible commission',(await q('SELECT * FROM public.dc08e_commission_queue($1)',[west])).length===0);
 await root();
 await db.exec(`INSERT INTO auth.users(id,email,email_confirmed_at)
 SELECT ('90000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,'volume-'||n||'@example.invalid',now() FROM generate_series(1,11000) n;`);
 await q(`WITH units AS (SELECT id,row_number() OVER(ORDER BY code) AS idx FROM public.dc08_units WHERE level=1 AND country_id=$1)
 INSERT INTO public.dc08e_pastor_applications(user_id,country_id,unit_id,church_name,consent_version,consented_at,status)
 SELECT ('90000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,$1,u.id,'Eglise fictive '||n,'dc08e-v1',now(),'submitted' FROM generate_series(1,11000) n JOIN units u ON u.idx=((n-1)%11)+1`,[ht]);
 await actor(RAFA);
 const measures=await q('SELECT * FROM public.dc08e_pastor_metrics($1)',[ht]);
 check('G 11 unités et 1000 dossiers soumis par unité',measures.length===11&&measures.every(x=>Number(x.submitted)===1000));
 await actor(REV2);const pageSql='SELECT * FROM public.dc08e_commission_queue($1,100,$2)';
 const ids=new Set();for(let off=0;off<1000;off+=100){for(const row of await q(pageSql,[west,off]))ids.add(row.id)}
 check('G 1000 dossiers distincts Ouest 1 sur dix pages',ids.size===1000);
 await actor(OTHER);check('G commission Ouest 2 hors périmètre',!(await q(pageSql,[west,0])).length);
 await actor(CD);check('G indicateurs CD locaux uniquement',(await q('SELECT * FROM public.dc08e_pastor_metrics($1)',[ht])).length===1);
 await actor(NAT2);check('G pas de données haïtiennes pour autre pays',!(await q('SELECT * FROM public.dc08e_pastor_metrics($1)',[ht])).length);
 await actor(DG);await q(revoke,[dosa.appointment_id,'Fin de mandat fictive']);
 await actor(RAFA);check('F révocation retire accès propre',(await q(readF,[liaison])).length===0);check('DOSA révoquée : retrait accès',(await q('SELECT * FROM public.dc08e_pastor_metrics($1)',[ht])).length===0);
 await actor(NATIONAL);const pending=await one(nom,['commission','COM',ht,west,AMB2]); 
 await actor(DG);await q(revoke,[dn.appointment_id,'Fin de mandat fictive']);
 await actor(NATIONAL);await deny('DN révoqué ne nomme plus',nom,['commission','COM',ht,west,AMB2]);
 await actor(AMB2);await deny('code émis par DN révoqué refusé','SELECT public.dc08e_accept($1)',[pending.access_code]);
 await actor(DG);const futureSeat=await one("SELECT * FROM public.dc08e_nominate('independent','DOSA',$1,NULL,$2,now()+interval '1 month',now()+interval '1 year')",[ca,FOREIGN]);
 await accept(FOREIGN,futureSeat);check('mandat futur non actif',(await q('SELECT * FROM public.dc08e_my_appointments()'))[0].is_active===false);
 check('mandat futur ne supervise pas',(await q('SELECT * FROM public.dc08e_report_overview($1,current_date)',[ca])).length===0);
 await root();check('rapport historique intact',JSON.stringify(old)===JSON.stringify(await one('SELECT to_jsonb(r) AS x FROM public.mission_reports r WHERE id=$1',[legacy])));
 await actor(DG);
 const hSeat=(await one("select id from public.dc08_slots where unit_id=$1 and position_code='RDS'",[west])).id;
 const hOutside=(await one("select id from public.dc08_slots where unit_id=$1 and position_code='RDS'",[foreign])).id;
 const hIssue='select * from public.dc08_issue_invite($1,$2)';
 const hDelegate=(await one("select public.dc08_delegate_national($1,$2) id",[NATIONAL,ht])).id;
 await actor(NATIONAL,'aal1');await deny('H émission sans MFA refusée',hIssue,[hSeat,NO_MANDATE]);
 await actor(NATIONAL);
 check('H délégation active visible',!!await one("select id from public.dc08_audit where country_id=$1 and action='delegate'",[ht]));
 check('H tous les postes du département visibles',(await q("select id from public.dc08_slots where unit_id=$1",[west])).length===9);
 await deny('H autre pays refusé',hIssue,[hOutside,NO_MANDATE]);
 const hInvite=await one(hIssue,[hSeat,NO_MANDATE]);
 check('H invitation sans code dans le registre',(await q('select * from public.dc08_list_invites($1)',[ht])).some(x=>x.invite_id===hInvite.invite_id&&!x.access_code&&!x.code_digest));
 await q("select public.dc08_revoke_invite($1,'Annulation fictive')",[hInvite.invite_id]);
 await actor(NO_MANDATE);
 await deny('H invitation révoquée refusée','select public.dc08_activate_invite($1)',[hInvite.access_code]);
 await actor(NATIONAL);
 const hNew=await one(hIssue,[hSeat,NO_MANDATE]);
 await actor(NO_MANDATE);
 const hMandate=(await one('select public.dc08_activate_invite($1) id',[hNew.access_code])).id;
 await actor(NATIONAL);
 check('H mandat actif au registre',!!await one("select id from public.dc08_mandates where id=$1 and revoked_at is null",[hMandate]));
 await q("select public.dc08_revoke_mandate($1,'Clôture fictive')",[hMandate]);
 await actor(NO_MANDATE);
 check('H mandat révoqué retiré',!(await one("select id from public.dc08_mandates where id=$1",[hMandate])));
 await actor(DG);await q("select public.dc08_revoke_national($1,'Clôture fictive')",[hDelegate]);
 await actor(NATIONAL);
 check('H délégation retirée du périmètre',!(await one("select id from public.dc08_audit where country_id=$1 and action='delegate'",[ht])));
 await deny('H émetteur révoqué refusé',hIssue,[hSeat,NO_MANDATE]);
 console.log('TOTAL '+passed+' PASS 0 FAIL');
}catch(e){console.error(e);process.exitCode=1;}finally{await db.close();}
