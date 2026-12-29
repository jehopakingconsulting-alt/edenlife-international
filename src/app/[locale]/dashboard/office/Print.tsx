"use client";
export default function Print({label}:{label:string}){
 return <button type="button" className="min-h-11 rounded-xl bg-[#07366d] px-4 font-semibold text-white print:hidden" onClick={()=>window.print()}>{label}</button>
}
