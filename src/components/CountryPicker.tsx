"use client";
import {useId,useMemo,useState,useRef,useEffect} from "react";
import {countries} from "@/lib/portal/countries";
import type {Locale} from "@/lib/portal/access";
import {ChevronDown} from "lucide-react";

type Area={id:string;name:string;iso_code?:string};
type Props={locale:Locale;areas?:Area[];initial?:string;required?:boolean;all?:string;code?:boolean;label?:string;name?:string;onPick?:(v:string)=>void};
const copy={
 fr:["Pays ou territoire","Rechercher un pays…","Aucun résultat","Choisissez un pays dans la liste."],
 en:["Country or territory","Search countries…","No results","Choose a country from the list."],
 es:["País o territorio","Buscar un país…","Sin resultados","Elija un país de la lista."]
};
const fold=(s:string)=>s.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/œ/g,"oe").replace(/[^a-z0-9]/g,"");
const names=new Map(countries.flatMap(row=>row.map(n=>[fold(n),row] as const)));
const aliases:Record<string,string>={US:"USA États-Unis d’Amérique America",GB:"UK Angleterre",CD:"RDC Congo Kinshasa",CG:"Congo Brazzaville",AE:"EAU UAE",CI:"Ivory Coast",DO:"Rep Dom",KR:"South Korea"};
function choices(locale:Locale,areas?:Area[],code?:boolean){
 const col={fr:2,en:3,es:4}[locale];
 return (areas??countries.map(r=>({id:code?r[0]:r[2],name:r[2],iso_code:r[0]}))).map(a=>{
  const r=names.get(fold(a.iso_code||a.name));
  return {value:a.id,title:r?.[col]??a.name,iso:r?.[0]??"",terms:[...(r??[]),a.name,aliases[r?.[0]??""]??""].map(fold)};
 }).sort((a,b)=>a.title.localeCompare(b.title,locale));
}
export default function CountryPicker({locale,areas,initial="",required=false,all,code=false,label,name="country",onPick}:Props){
 const t=copy[locale],id=useId(),input=useRef<HTMLInputElement>(null);
 const options=useMemo(()=>choices(locale,areas,code),[areas,code,locale]);
 const original=options.find(x=>x.value===initial)||(!areas&&initial?options.find(x=>x.terms.includes(fold(initial))):undefined);
 const [value,setValue]=useState(original?.value??initial),[query,search]=useState(""),[open,show]=useState(false),[pos,mark]=useState(0);
 const selected=options.find(o=>o.value===value);
 const needle=fold(query);
 const matches=options.filter(o=>!query||(needle&&o.terms.some(term=>term.includes(needle))));
 if(needle)matches.sort((a,b)=>Number(b.terms.includes(needle))-Number(a.terms.includes(needle))||Number(fold(b.title).startsWith(needle))-Number(fold(a.title).startsWith(needle)));
 if(!query&&!required&&all)matches.unshift({title:all,value:"",iso:"",terms:[]});
 function pick(v:string){setValue(v);onPick?.(v);search("");show(false);mark(0);input.current?.setCustomValidity("")}
 useEffect(()=>{
  const form=input.current?.form;
  const reset=()=>{setValue(original?.value??initial);search("");show(false);mark(0);input.current?.setCustomValidity("")};
  form?.addEventListener("reset",reset);return ()=>form?.removeEventListener("reset",reset);
 },[initial,original?.value]);
 useEffect(()=>{if(open)document.getElementById(id+"-"+pos)?.scrollIntoView({block:"nearest"})},[id,open,pos]);
 return <span className="relative mt-1 block w-full min-w-0 text-left text-sm font-normal text-slate-900">
 <input type="hidden" name={name} value={query?"":value}/>
 <input ref={input} role="combobox" aria-label={label||t[0]} aria-autocomplete="list" aria-expanded={open} aria-controls={id}
 aria-activedescendant={open&&matches[pos]?id+"-"+pos:undefined} autoComplete="off" required={required}
 className="block min-h-11 w-full rounded-lg border border-slate-300 bg-white py-2 pl-3 pr-8 text-base text-slate-900 focus:outline-2 focus:outline-blue-700"
 placeholder={all&&!open?all+" · "+t[1]:t[1]} value={query||selected?.title||value||""}
 onFocus={e=>{e.target.select();show(true);mark(Math.max(0,matches.findIndex(m=>m.value===value)))}} onClick={e=>{if(!query)e.currentTarget.select();show(true)}}
 onChange={e=>{const q=e.target.value;search(q);setValue("");onPick?.("");show(true);mark(0);e.target.setCustomValidity(q?t[3]:"")}}
 onBlur={()=>{show(false);if(query&&(matches.length===1||matches[0]?.terms.includes(needle)))pick(matches[0].value)}}
 onKeyDown={e=>{
  if(e.key==="Escape"){show(false);return}
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();show(true);mark(!open?0:Math.max(0,Math.min(matches.length-1,pos+(e.key==="ArrowDown"?1:-1))));return}
  if(open&&e.key==="Enter"){e.preventDefault();if(matches[pos])pick(matches[pos].value)}
 }}/>
 <ChevronDown size={17} aria-hidden className="pointer-events-none absolute right-3 top-3.5 text-blue-800"/>
 {open&&<span role="listbox" id={id} className="absolute left-0 top-full z-50 mt-1 block max-h-60 w-full overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white p-1 shadow-xl">
 {matches.length===0&&<span role="status" className="block p-3">{t[2]}</span>}
 {matches.map((o,i)=><span role="option" aria-selected={o.value===value} id={id+"-"+i} key={o.value}
 onPointerDown={e=>e.preventDefault()} onMouseDown={e=>e.preventDefault()} onClick={e=>{e.preventDefault();pick(o.value)}}
 className={"flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 hover:bg-blue-100 "+(pos===i?"bg-sky-100 font-bold":"")}>{o.title}<small className="text-blue-800">{o.iso}</small></span>)}
 </span>}</span>
}
export function CountryUnits({locale,areas,units,initial="",unit="",all,labels,required=false,styleName}:{locale:Locale;areas:Area[];units:{id:string;name:string;country_id:string}[];initial?:string;unit?:string;all:string;labels:string[];required?:boolean;styleName:string}){
 const [country,set]=useState(initial);
 return <><label className={styleName}>{labels[0]}<CountryPicker locale={locale} areas={areas} initial={initial} required={required} all={required?undefined:all} onPick={set}/></label>
 <label className={styleName}>{labels[1]}<select key={country} name="unit" className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 bg-white p-2 text-slate-900" defaultValue={country===initial?unit:""}>
 <option value="">{all}</option>{units.filter(u=>!country||u.country_id===country).map(u=><option key={u.id} value={u.id}>{!country?areas.find(c=>c.id===u.country_id)?.name+" · ":""}{u.name}</option>)}</select></label></>
}
