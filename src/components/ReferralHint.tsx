"use client";
import {useEffect,useState} from "react";
export default function ReferralHint({locale}:{locale:string}){
 const [code,set]=useState("");
 useEffect(()=>{
  const value=new URLSearchParams(window.location.search).get("ref");
  if(value&&/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(value)){
   try{sessionStorage.setItem("eden-ref",value)}catch{}
   queueMicrotask(()=>set(value));
  }
 },[]);
 if(!code)return null;
 return <p className="my-4 break-all rounded-xl bg-sky-50 p-4 text-sm text-slate-900">
 {locale==="fr"?"Code proposé à confirmer dans votre centre de médias après connexion":locale==="es"?"Confirme el código en su centro de medios al iniciar sesión":"Confirm this code in your media center after signing in"} · <code>{code}</code></p>
}
