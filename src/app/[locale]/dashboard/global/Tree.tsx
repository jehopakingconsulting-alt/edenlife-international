"use client";
import {useState} from "react";
import Link from "next/link";
import type {Seat} from "./page";
import {fold,paths,type Unit} from "../territories/model";
import type {Locale} from "@/lib/portal/access";
export default function Tree({locale,country,seats,units}:{locale:Locale;country:string;seats:Seat[];units:Unit[]}){
 const t={
 fr:["Organigramme territorial","Territoire ou poste","Tous les postes","Occupé","Invitation","Vacant","Inviter ou révoquer","Aucun résultat"],
 en:["Territorial chart","Unit or position","All positions","Filled","Invitation","Vacant","Invite or revoke","No results"],
 es:["Organigrama territorial","Territorio o puesto","Todos los puestos","Ocupado","Invitación","Vacante","Invitar o revocar","Sin resultados"]
 }[locale];
 const [state,set]=useState(""),[q,search]=useState("");
 const words={active:t[3],pending:t[4],vacant:t[5],planned:"—"};
 const grouped=new Map<string,Seat[]>();
 for(const s of seats)if(s.unit_id){const row=grouped.get(s.unit_id)??[];row.push(s);grouped.set(s.unit_id,row)}
 const list=paths(units).sort((a,b)=>a.path.localeCompare(b.path,locale));
 const visible=list.map(u=>({...u,matches:(grouped.get(u.id)??[]).filter(s=>(!state||s.state===state)&&fold(u.path+" "+u.code+" "+s.code).includes(fold(q)))})).filter(u=>u.matches.length);
 return <section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="text-xl font-bold">{t[0]}</h2>
 <div className="my-4 grid gap-3 sm:grid-cols-2"><input className="min-w-0 rounded-xl border p-3" type="search" aria-label={t[1]} placeholder={t[1]} value={q} onChange={e=>search(e.target.value)}/>
 <select className="rounded-xl border p-3" aria-label={t[2]} value={state} onChange={e=>set(e.target.value)}>{["","active","pending","vacant"].map((k,i)=><option key={i} value={k}>{t[2+i]} · {seats.filter(s=>!k||s.state===k).length}</option>)}</select></div>
 {!visible.length&&<p role="status">{t[7]}</p>}
 {visible.map(u=><details className={"my-2 rounded-lg border-l-4 bg-slate-50 p-3 "+["","border-blue-900","ml-3 border-sky-500","ml-6 border-teal-500"][u.level]} key={u.id}>
 <summary className="cursor-pointer font-semibold text-blue-950">{u.path} · {u.matches.length}/{u.slots}</summary>
 <ul className="my-3 flex flex-wrap gap-2">{u.matches.map(s=><li key={s.code} className={"rounded-lg px-3 py-2 text-sm "+(s.state==="active"?"bg-emerald-100":s.state==="pending"?"bg-amber-100":"bg-slate-200")}><b>{s.code}</b> · {words[s.state]} {s.deadline&&new Date(s.deadline).toLocaleDateString(locale,{timeZone:"UTC"})}</li>)}</ul>
 <Link className="font-bold text-blue-800 underline" href={"/"+locale+"/dashboard/pilotage?country="+country+"&unit="+u.id+"#seats"}>{t[6]} →</Link></details>)}
 </section>
}
