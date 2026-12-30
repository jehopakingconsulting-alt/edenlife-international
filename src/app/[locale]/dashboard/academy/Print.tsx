"use client";
export default function Print({label}:{label:string}){
 return <button className="rounded-lg bg-[#083664] px-5 py-3 font-bold text-white print:hidden" onClick={()=>window.print()}>{label}</button>
}
