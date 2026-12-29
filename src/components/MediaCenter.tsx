"use client";
import {useState,useEffect} from "react";
import type {Locale,Role} from "@/lib/portal/access";
import {createClient} from "@/lib/supabase/client";
import {mediaBucket,matches} from "@/lib/portal/media";
import {MobilePass} from "./CommunityBanners";
import PrivateFiles from "./PrivateFiles";

type Dossier={id:string;version:number;mine:boolean;caption:string;reason:string;state:"draft"|"pending"|"approved"|"rejected"|"withdrawn";files:{name:string;bytes:number}[]};
type Data={items:Dossier[];code:string|null;linked:boolean;slots:number|null;used:number|null};
const copy={
 fr:["Centre de médias","Vos propositions restent privées, même après validation. Ne joignez aucun rapport confidentiel.","Stockage désactivé. La sélection reste sur cet appareil.","Ouvrir mon dossier","Mon dossier","Modération","Légende et confirmation des droits de diffusion","Motif de la décision","Soumettre pour validation","Retirer","Autoriser la diffusion","Refuser","Révoquer l’autorisation","Mes invitations","Générer un lien","Révoquer le lien","Confirmer le parrainage","Parrainage enregistré","Action impossible. Actualisez et vérifiez les droits, le quota et les champs.","Actualiser","Dossiers","Code de référence","Brouillon","En attente","Autorisé","À corriger","Retiré","Prévisualiser","Fermer","Aucun dossier à examiner","Modifications enregistrées","J’ai le droit de proposer ces médias à la diffusion."],
 en:["Media center","Proposals stay private after approval. Do not attach confidential reports.","Storage disabled. Selection stays on this device.","Open my folder","My folder","Review","Caption and distribution rights","Reason for decision","Submit for review","Withdraw","Authorize release","Reject","Revoke approval","My invitations","Generate link","Revoke link","Confirm referral","Referral saved","Action failed. Refresh and check access, quota and fields.","Refresh","Folders","Referral code","Draft","Pending","Approved","Needs correction","Withdrawn","Preview","Close","No files to review","Changes saved","I have the right to propose these media for distribution."],
 es:["Centro de medios","Las propuestas siguen privadas tras la aprobación. No adjunte informes confidenciales.","Almacenamiento desactivado. La selección queda en este dispositivo.","Abrir mi carpeta","Mi carpeta","Revisión","Descripción y derechos de difusión","Motivo de la decisión","Enviar a revisión","Retirar","Autorizar difusión","Rechazar","Revocar autorización","Mis invitaciones","Generar enlace","Revocar enlace","Confirmar referencia","Referencia registrada","Error. Actualice y verifique permisos, cuota y campos.","Actualizar","Carpetas","Código de referencia","Borrador","Pendiente","Autorizado","Corregir","Retirado","Vista previa","Cerrar","Sin carpetas para revisar","Cambios guardados","Tengo derecho a proponer estos medios para su difusión."]
};
const btn="my-2 mr-2 min-h-11 rounded-lg bg-[#07366d] px-4 py-2 font-semibold text-white disabled:opacity-50";
const card="my-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm";
function View({path,t}:{path:string;t:string[]}){
 const [src,set]=useState(""),[error,fail]=useState(false);
 const video=path.includes("/video");
 useEffect(()=>()=>{if(src)URL.revokeObjectURL(src)},[src]);
 async function open(){
  fail(false);
  try{
   const {data}=await createClient().storage.from(mediaBucket).download(path);
   if(!data||!(video?["video/mp4","video/webm"]:["image/webp"]).includes(data.type)||!matches(new Uint8Array(await data.slice(0,16).arrayBuffer()),data.type))throw Error();
   set(URL.createObjectURL(data));
  }catch{fail(true)}
 }
 return <div><button className="py-2 text-blue-800 underline" onClick={()=>src?set(""):void open()}>{src?t[28]:t[27]}</button>
 {error&&<p role="alert">{t[18]}</p>}
 {src&&(video?<video className="max-h-80 max-w-full" src={src} controls preload="none"/>:
 // eslint-disable-next-line @next/next/no-img-element
 <img className="max-h-80 max-w-full" src={src} alt={t[27]}/>)}</div>
}

export default function MediaCenter({locale,role,initial}:{locale:Locale;role:Role;initial:Data|null}){
 const t=copy[locale], [data,set]=useState(initial),[busy,wait]=useState(false),[msg,say]=useState("");
 const [code,change]=useState("");
 useEffect(()=>{try{const value=sessionStorage.getItem("eden-ref");if(value)queueMicrotask(()=>change(value))}catch{}},[]);
 async function act(action:string,d?:Dossier,note=""){
  if(!data||busy)return;
  wait(true);say("");
  try{
   const res=await createClient().rpc("dc08j",{p_action:action,p_id:action==="accept"?code.trim():d?.id??null,p_version:d?.version??null,p_note:note.trim()});
   if(res.error||!res.data)throw Error();
   set(res.data);say(action==="list"?"":t[30]);
   if(action==="accept"){change("");try{sessionStorage.removeItem("eden-ref")}catch{}}
  }catch{say(t[18])}finally{wait(false)}
 }
 const mod=role==="administrator"||role==="executive_management";
 return <div className="my-6 min-w-0 text-slate-900 [overflow-wrap:anywhere]">
 <header className="rounded-2xl bg-[#06254a] p-6 text-white"><p className="text-xs tracking-widest text-amber-300">EDENLIFE · PREVIEW</p><h1 className="my-3 text-3xl font-bold">{t[0]}</h1><p>{t[1]}</p></header>
 {!data?<div className={card}><p>{t[2]}</p><PrivateFiles locale={locale} folder="local"/></div>:<>
 <p role="status" className="my-3 font-semibold">{busy?"…":msg}</p>
 <fieldset disabled={busy} className="min-w-0">
 <button className={btn} onClick={()=>act("list")}>{t[19]}</button>
 {!data.items.some(d=>d.mine)&&<button className={btn} onClick={()=>act("open")}>{t[3]}</button>}
 {mod&&<div className={card}><h2 className="text-xl font-bold">{t[5]}</h2>
 <p>{t[20]} · {data.slots}/10 · {((data.used??0)/1000000).toFixed(2)} / 200 MB</p>
 <progress aria-label={t[20]} className="my-2 w-full" max={200000000} value={data.used??0}/>
 {!data.items.some(d=>!d.mine)&&<p>{t[29]}</p>}</div>}
 {data.items.map(d=>{
 const edit=d.mine&&["draft","withdrawn","rejected"].includes(d.state);
 return <article className={card} key={d.id+"-"+d.version}>
 <h2 className="text-xl font-bold">{d.mine?t[4]:t[5]+" · "+d.id.slice(0,8)} · {t[{draft:22,pending:23,approved:24,rejected:25,withdrawn:26}[d.state]]}</h2>
 <p>{d.files.length}/14 · {(d.files.reduce((n,f)=>n+f.bytes,0)/1000000).toFixed(2)} / 20 MB</p>
 <p className="my-3">{d.caption}</p>{d.reason&&<p className="rounded bg-amber-50 p-3">{d.reason}</p>}
 {d.files.map(f=><div className="flex flex-wrap items-center justify-between border-t" key={f.name}><span>{f.name} · {Math.ceil(f.bytes/1000)} kB</span><View t={t} path={d.id+"/"+f.name}/></div>)}
 {d.mine&&d.state==="draft"&&<PrivateFiles locale={locale} folder={d.id} refresh={()=>act("list")}/>}
 {(edit||(!d.mine&&mod))&&<form onSubmit={e=>{
 e.preventDefault();const form=new FormData(e.currentTarget);
 void act(edit?"submit":d.state==="pending"?"reject":"unlist",d,String(form.get("note")||""));
 }}>
 <label>{edit?t[6]:t[7]}<textarea name="note" required minLength={5} maxLength={500} defaultValue={edit?d.caption:""} className="my-2 block w-full rounded-lg border p-3"/></label>
 {edit&&<label className="block"><input type="checkbox" required/> {t[31]}</label>}
 <button disabled={!d.files.length} className={btn}>{edit?t[8]:d.state==="pending"?t[11]:t[12]}</button>
 {!d.mine&&d.state==="pending"&&<button type="button" className={btn} onClick={()=>act("approve",d)}>{t[10]}</button>}
 </form>}
 {d.mine&&!edit&&<button className={btn} onClick={()=>act("withdraw",d)}>{t[9]}</button>}
 </article>})}
 {(role==="member"||role==="ambassador")&&<section className={card}><h2 className="text-xl font-bold">{t[13]}</h2>
 {data.code&&<><div className="my-3 rounded-xl bg-blue-950"><MobilePass locale={locale} referral={data.code}/></div><code>{data.code}</code><br/></>}
 <button className={btn} onClick={()=>act(data.code?"revoke":"issue")}>{data.code?t[15]:t[14]}</button>
 {data.linked?<p>{t[17]}</p>:<form onSubmit={e=>{e.preventDefault();void act("accept")}}><label>{t[21]}<input className="my-2 block w-full rounded-lg border p-3" value={code} onChange={e=>change(e.target.value)} required maxLength={36} minLength={36}/></label><button className={btn}>{t[16]}</button></form>}
 </section>}
 </fieldset></>}
 </div>
}
