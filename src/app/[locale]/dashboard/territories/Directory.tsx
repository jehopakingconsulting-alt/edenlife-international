"use client";
import {useState,useMemo} from "react";
import Link from "next/link";
import {countries} from "@/lib/portal/countries";
import type {Locale} from "@/lib/portal/access";
import {paths,allowed,fold,type Unit} from "./model";
import {createArea} from "./actions";
const kinds:Record<string,string[]>={
 department:["Département","Department","Departamento"],province:["Province","Province","Provincia"],state:["État","State","Estado"],territory:["Territoire","Territory","Territorio"],region:["Région","Region","Región"],district:["District","District","Distrito"],county:["Comté","County","Condado"],municipality:["Commune ou municipalité","Municipality","Municipio"],sector:["Secteur","Sector","Sector"],locality:["Localité","Locality","Localidad"]
};
const field="mt-1 block w-full min-w-0 min-h-11 rounded-lg border border-slate-300 bg-white p-2 text-base font-normal";
export default function Directory({locale,country,units,manage,result,focusId}:{locale:Locale;country:{id:string;iso_code:string};units:Unit[];manage:boolean;result?:string;focusId?:string}){
 const lang=["fr","en","es"].indexOf(locale),iso=country.iso_code;
 const t=(fr:string,en:string,es:string)=>[fr,en,es][lang];
 const name=countries.find(c=>c[0]===iso)?.[lang+2]??iso;
 const list=useMemo(()=>paths(units).sort((a,b)=>a.path.localeCompare(b.path,locale)),[units,locale]);
 const [search,find]=useState(""),[level,filter]=useState(""),[limit,more]=useState(25);
 const [parent,set]=useState(iso==="HT"?"":"root");
 const target=list.find(u=>u.id===parent),next=(target?.level??0)+1;
 const options=allowed(iso,next),needle=fold(search);
 const rows=list.filter(u=>(!level||u.level===Number(level))&&fold(u.path+" "+u.code).includes(needle));
 const created=list.find(u=>u.id===focusId),pilot="/"+locale+"/dashboard/pilotage?country="+country.id;
 const searchLabel=t("Rechercher un nom ou un code","Search by name or code","Buscar nombre o código"),lv=t("Niveau","Level","Nivel"),jobs=t("postes","positions","puestos");
 return <div className="grid items-start gap-5 [overflow-wrap:anywhere] lg:grid-cols-3">
 <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-2">
 <div className="flex flex-wrap justify-between gap-2"><h2 className="text-2xl font-bold text-blue-950">{name} · {units.length}</h2><Link className="font-semibold text-blue-800 underline" href={pilot}>{t("Pilotage","Management","Gestión")} →</Link></div>
 <div className="my-4 grid gap-2 sm:grid-cols-2"><input type="search" className={field} aria-label={searchLabel} placeholder={searchLabel} value={search} onChange={e=>{find(e.target.value);more(25)}}/>
 <select className={field} aria-label={lv} value={level} onChange={e=>{filter(e.target.value);more(25)}}><option value="">{t("Tous les niveaux","All levels","Todos los niveles")}</option>{[1,2,3].map(n=><option key={n} value={n}>{lv} {n} ({list.filter(x=>x.level===n).length})</option>)}</select></div>
 {!rows.length&&<p role="status" className="py-6">{t("Aucun territoire à afficher","No units to display","No hay territorios para mostrar")}</p>}
 <ul className="divide-y divide-slate-200">{rows.slice(0,limit).map(u=><li key={u.id} className="py-4">
 <span className="text-sm text-slate-600">{lv} {u.level} · {kinds[u.kind]?.[lang]} · {u.code} · {u.slots} {jobs}</span>
 <Link href={pilot+"&unit="+u.id} className="block font-semibold text-blue-900 hover:underline">{u.path} →</Link>
 {manage&&u.level<3&&<button className="mt-2 text-sm text-blue-800 underline" onClick={()=>{set(u.id);document.getElementById("area")?.focus()}}>+ {t("Ajouter un territoire","Add a unit","Añadir territorio")}</button>}</li>)}</ul>
 {rows.length>limit&&<button className="p-3 underline" onClick={()=>more(limit+25)}>{t("Voir plus","Show more","Ver más")} ({rows.length-limit})</button>}
 </section>
 {manage&&<section className="min-w-0 rounded-2xl border border-blue-100 bg-blue-50 p-5">
 <h2 id="area" tabIndex={-1} className="scroll-mt-28 text-xl font-bold text-blue-950">{t("Nouvelle coordination","New coordination unit","Nueva coordinación")}</h2>
 {result&&<p role="status" className="mt-3 rounded-lg bg-white p-3 font-semibold">{result==="ok"&&created?t("Coordination créée","Unit created","Coordinación creada")+" · "+created.path:result==="duplicate"?t("Nom ou code déjà utilisé à cet emplacement.","Name or code already in use here.","Nombre o código en uso aquí."):t("Création refusée. Vérifiez les champs et vos droits.","Creation denied. Check fields and permissions.","Creación denegada. Revise los campos y permisos.")}</p>}
 {iso==="HT"&&<p className="mt-2 text-sm">{t("Les 11 coordinations d’Haïti sont préservées. Choisissez une coordination pour y ajouter un territoire.","Haiti’s 11 units are preserved. Choose a parent unit.","Se conservan las 11 coordinaciones de Haití. Elija una dependencia.")}</p>}
 <label className="mt-4 block font-semibold">{t("Rattachement","Parent","Dependencia")}<select className={field} value={parent} onChange={e=>set(e.target.value)}>
 {iso==="HT"?<option value="">—</option>:<option value="root">{name}</option>}
 {list.filter(u=>u.level<3).map(u=><option key={u.id} value={u.id}>{u.path} · {u.code}</option>)}</select></label>
 {parent&&options.length>0&&<form key={parent} action={createArea.bind(null,locale)} className="mt-4 space-y-4 text-sm font-semibold">
 <input type="hidden" name="country" value={country.id}/><input type="hidden" name="parent" value={target?.id??""}/>
 <p className="text-blue-900">{name}{target?" › "+target.path:""} · {lv} {next} · {[9,5,3][next-1]} {jobs}</p>
 <label className="block">{t("Type de territoire","Area type","Tipo de territorio")}<select className={field} name="kind" required defaultValue=""><option value="">—</option>{options.map(k=><option key={k} value={k}>{kinds[k][lang]}</option>)}</select></label>
 <label className="block">{t("Nom","Name","Nombre")}<input className={field} required name="name" maxLength={120}/></label>
 <label className="block">{t("Code local","Local code","Código local")}<input className={field+" uppercase"} required name="code" maxLength={32} pattern={"[A-Za-z0-9_\\-]+"}/><span className="text-xs font-normal">A–Z · 0–9 · – · _</span></label>
 <label className="flex gap-2 font-normal"><input className="size-5 shrink-0" type="checkbox" name="confirmed" required value="yes"/>{t("Je confirme ce rattachement et la création des postes vacants. Aucun mandat ne sera attribué.","I confirm the parent and creation of vacant positions. No mandate will be assigned.","Confirmo la dependencia y la creación de puestos vacantes. No se asignará ningún mandato.")}</label>
 <button className="w-full rounded-xl bg-[#07366d] px-4 py-3 font-bold text-white">{t("Créer le territoire","Create unit","Crear territorio")}</button></form>}
 </section>}</div>
}

