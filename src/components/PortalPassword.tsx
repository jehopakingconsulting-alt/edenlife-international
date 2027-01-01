"use client";
import {useId,useState} from "react";
import {Eye,EyeOff} from "lucide-react";
import {useLocale} from "next-intl";
import {localeOf} from "@/lib/portal/access";

type Props={label:string;value:string;onChange:(value:string)=>void;disabled:boolean;newPassword?:boolean};
export default function PortalPassword({label,value,onChange,disabled,newPassword=false}:Props){
  const id=useId(), locale=localeOf(useLocale());
  const [visible,setVisible]=useState(false);
  const action={fr:["Afficher","Masquer"],en:["Show","Hide"],es:["Mostrar","Ocultar"]}[locale][visible?1:0];
  return <div>
    <label htmlFor={id} className="block text-sm font-semibold">{label}</label>
    <div className="relative mt-1">
      <input id={id} disabled={disabled} type={visible?"text":"password"} required
        autoComplete={newPassword?"new-password":"current-password"} minLength={newPassword?12:undefined}
        value={value} onChange={e=>onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-300 py-3 pl-3 pr-12"/>
      <button type="button" disabled={disabled} aria-label={action+" · "+label} aria-controls={id}
        onClick={()=>setVisible(v=>!v)}
        className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-lg text-[#1267b1] hover:bg-sky-50">
        {visible?<EyeOff size={19} aria-hidden/>:<Eye size={19} aria-hidden/>}
      </button>
    </div>
  </div>
}
