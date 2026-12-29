"use client";
import {useState} from "react";
import {words,total,rates,selectRows,type Row} from "../lib/portal/dc08l";
import type {Locale} from "../lib/portal/access";
// Schematic anchors, not administrative boundaries.
const points:Record<string,number[]>={
 "Nord-Ouest":[265,44],Nord:[430,55],"Nord-Est":[580,62],Artibonite:[325,124],
 Centre:[514,137],"Ouest 1":[406,218],"Ouest 2":[575,222],
 "Grand’Anse":[82,202],Nippes:[235,224],Sud:[125,289],"Sud-Est":[420,302]
};
export default function ExecutiveMap({locale,month,country,list}:{locale:Locale;month:string;country:string;list:Row[]}){
 const t=words[locale], [filter,apply]=useState(0),[key,set]=useState("");
 const visible=selectRows(list,filter),selected=visible.find(x=>x.id===key);
 const current=selected??total(visible,t[23]);
 const fmt=(n:number|null)=>n===null?"—":n.toLocaleString(locale);
 const pct=(n:number|null)=>n===null?"—":n.toLocaleString(locale,{style:"percent",maximumFractionDigits:1});
 const params=new URLSearchParams({month,country});
 const target="/"+locale+"/dashboard/governance?"+params+(selected?"&unit="+selected.id:"");
 const showMap=list.some(x=>points[x.name]);
 const button="min-h-11 rounded-xl border px-3 py-2 text-sm font-semibold focus-visible:outline-2 ";
 const color=(x:Row)=>x.late?"#ae3922":x.missing?"#88500c":x.queue?"#14569c":"#08645b";
 return <section id="dc08l-map" className="scroll-mt-24 space-y-5 rounded-3xl border border-slate-200 bg-white p-4 sm:p-6">
 <header className="flex flex-wrap items-start justify-between gap-4">
 <div><h2 className="text-2xl font-bold text-[#07366d]">{t[0]}</h2><p className="text-sm text-slate-600">{t[35]} · {month}</p></div>
 <div><p className="mb-2 text-xs font-semibold">{t[36]}</p>{["pdf","xlsx"].map(ext=><a key={ext} className={button+"mr-2 inline-flex items-center border-blue-900 text-blue-900"} href={"/api/coordination?"+params+"&locale="+locale+"&format="+ext}>{ext.toUpperCase()}</a>)}</div>
 </header>
 <div className="flex flex-wrap gap-2">{[0,1,2,3].map(i=><button type="button" key={i} className={button+(filter===i?"bg-[#07366d] text-white":"text-blue-900")} aria-pressed={filter===i} onClick={()=>{apply(i);set("")}}>{t[i+11]} · {selectRows(list,i).length}</button>)}</div>
 {visible.length===0?<p role="status">{t[21]}</p>:<>
 <div className="grid gap-4 lg:grid-cols-[1.45fr_1fr]">
 <div className="min-w-0 rounded-2xl bg-sky-50 p-3">
 {showMap&&<><p className="text-xs font-semibold text-blue-900">{t[15]}</p>
 <svg className="hidden w-full sm:block" viewBox="0 0 680 355" role="group" aria-label={t[15]}>
 <path d="M195 33L306 12 401 29 492 13 626 40 613 108 635 178 610 260 570 319 443 341 303 310 220 269 74 330 13 300 24 184 140 176 271 208 359 191 285 167 273 104 200 80Z" fill="#d5e9ef" stroke="#98c7d5" strokeWidth="2"/>
 {visible.map(x=>{const pt=points[x.name];if(!pt)return null;return <g key={x.id} transform={"translate("+pt.join(" ")+")"} role="button" aria-pressed={key===x.id} aria-label={x.name} tabIndex={0} className="cursor-pointer" onClick={()=>set(x.id)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();set(x.id)}}}>
 <rect x="-68" y="-24" width="136" height="48" rx="12" fill={color(x)} stroke={key===x.id?"#ffc637":"white"} strokeWidth={key===x.id?5:2}/>
 <text fill="white" fontSize="16" textAnchor="middle" y="5" fontWeight="bold">{x.name}</text></g>})}</svg></>}
 <label className="block text-sm">{t[16]}<select className="mt-2 min-h-11 w-full rounded-xl border bg-white p-2" value={selected?.id??""} onChange={e=>set(e.target.value)}><option value="">{t[23]}</option>{visible.map(x=><option value={x.id} key={x.id}>{x.name}</option>)}</select></label>
 </div>
 <div aria-live="polite" className="min-w-0 rounded-2xl bg-[#072f5e] p-5 text-white">
 <h3 className="mb-3 text-xl font-bold text-amber-200">{current.name}</h3>
 <dl className="grid grid-cols-2 gap-3">{[fmt(current.expected),fmt(current.received),fmt(current.missing),fmt(current.late),...rates(current).map(pct)].map((value,i)=><div key={i}><dt className="text-sm text-sky-100">{t[i+2]}</dt><dd className="text-xl font-semibold">{value}</dd></div>)}</dl>
 {current.goal!==null&&<div className="my-4 border-t border-white/20 pt-3"><p className="text-sm">{t[20]}</p><strong>{fmt(current.approved)} / {fmt(current.goal)}</strong><progress className="block w-full accent-amber-300" aria-label={t[9]} value={current.approved??0} max={current.goal||1}/><p>{t[10]} · {fmt(current.queue)}</p></div>}
 <a className="mt-3 inline-block py-2 font-bold underline" href={target+(current.queue?"#pastors":"#reports")}>{t[17]} →</a>
 </div></div>
 <p className="text-sm text-slate-600">{t[22]}</p>
 <h3 className="text-lg font-bold">{t[32]}</h3>
 <ul className="divide-y">{visible.map(x=><li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
 <button type="button" className="min-h-11 font-bold underline" style={{color:color(x)}} onClick={()=>{set(x.id);document.getElementById("dc08l-map")?.scrollIntoView()}}>{x.name}</button>
 <span className="text-sm">{t[6]} · {pct(rates(x)[0])}　{t[4]} · {fmt(x.missing)}　{t[5]} · {fmt(x.late)}　{t[10]} · {fmt(x.queue)}</span>
 </li>)}</ul></>}
 </section>
}
