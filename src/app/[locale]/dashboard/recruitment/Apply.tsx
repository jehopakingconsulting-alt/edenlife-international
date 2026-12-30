"use client";
import {useState} from "react";
import CountryPicker from "@/components/CountryPicker";
import {roles} from "@/lib/portal/dc09a";
import type {Locale} from "@/lib/portal/access";
import {processCase} from "./actions";
const labels={
 fr:["Déposer une candidature","Poste","Territoire","Motivation (30 caractères minimum)","Justificatif facultatif","PDF uniquement, 350 ko maximum par fichier. Ne joignez aucune pièce d’identité.","Envoyer","Aucun territoire disponible pour ce poste dans ce pays."],
 en:["Apply","Position","Area","Motivation (at least 30 characters)","Optional supporting document","PDF only, 350 kB per file. Do not upload identity documents.","Submit","No area available for this position in this country."],
 es:["Presentar candidatura","Puesto","Territorio","Motivación (mínimo 30 caracteres)","Justificante opcional","Solo PDF, máximo 350 kB por archivo. No adjunte documentos de identidad.","Enviar","No hay territorios disponibles para este puesto en este país."]
};
export default function Apply({locale,countries,units}:{locale:Locale;countries:{id:string;name:string;iso_code:string}[];units:{id:string;country:string;name:string;level:number}[]}){
 const [area,choose]=useState(""),[country,pick]=useState(""),t=labels[locale];
 const level=area==="commission"?1:Number(area.slice(5));
 const options=units.filter(u=>u.country===country&&u.level===level);
 return <details className="border-y py-5"><summary className="cursor-pointer font-bold text-sky-800">{t[0]}</summary>
 <form action={processCase.bind(null,locale)} className="mt-4 grid gap-4" onChange={e=>{
 const f=e.target;if(f instanceof HTMLInputElement&&f.type==="file")f.setCustomValidity((f.files?.[0]?.size??0)>350000?t[5]:"");
 }}>
 <label>{t[1]}<select required name="position" defaultValue="" onChange={e=>{choose(e.target.value.split(":")[0]);pick("")}}>
 <option value="" disabled>—</option>{roles.map(r=><option key={r.scope+r.code} value={r.scope+":"+r.code}>{r.scope} · {r.code} — {r.title_fr}</option>)}</select></label>
 {area&&area!=="international"&&<CountryPicker key={area} required locale={locale} areas={countries} onPick={pick}/>}
 {!!level&&<label>{t[2]}<select key={country+area} name="unit" required><option value="">—</option>{options.map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select>{country&&!options.length&&t[7]}</label>}
 <label>{t[3]}<textarea name="motivation" required minLength={30} maxLength={1800}/></label>
 <p>{t[5]}</p><label>CV<input type="file" accept="application/pdf" required name="cv"/></label>
 <label>{t[4]}<input type="file" accept="application/pdf" name="proof"/></label>
 <button name="op" value="submit">{t[6]}</button></form></details>
}
