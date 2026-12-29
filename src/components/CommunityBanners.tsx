"use client";
import Image from "next/image";
import {useEffect,useState,useMemo} from "react";
import {ArrowRight,Pause,Play,ChevronLeft,ChevronRight} from "lucide-react";
import type {Locale} from "@/lib/portal/access";
import styles from "./CommunityBanners.module.css";
type QR=typeof import("@/lib/vendor/QRCode");
const labels={
 fr:["Faire défiler","Pause","Les initiatives EDENLIFE","Votre espace sur mobile","Scannez le code ou choisissez votre parcours.","Connexion","Membre","Ambassadeur","Collabo Pasteurs","Des Églises engagées pour leurs communautés","En Haïti, rejoignez les pasteurs de votre département pour vous former, échanger et mener des projets ensemble.","Découvrir les 11 coordinations","Précédent","Suivant","Formation biblique","Concertation","Entraide","Ouvrir"],
 en:["Play","Pause","EDENLIFE initiatives","Your mobile workspace","Scan the code or choose a path.","Sign in","Member","Ambassador","Collabo Pastors","Churches serving their communities","Join pastors in your department in Haiti to learn, share ideas and work on local projects.","Explore all 11 areas","Previous","Next","Bible training","Dialogue","Mutual support","Open"],
 es:["Reproducir","Pausa","Iniciativas EDENLIFE","Tu espacio en el móvil","Escanea el código o elige una opción.","Iniciar sesión","Miembro","Embajador","Pastores Colaboradores","Iglesias comprometidas con sus comunidades","Únete a los pastores de tu departamento en Haití para formarte, dialogar y desarrollar proyectos locales.","Ver las 11 coordinaciones","Anterior","Siguiente","Formación bíblica","Diálogo","Apoyo mutuo","Abrir"]
};
const logos=["club","ecc","consulting","radio","promelyxa","axiomeryx","ampliorix","corpus","nordvia"];
const paths=["login","register","ambassadors","collabo-pasteurs"];
function matrix(Q:QR,url:string){
 const qr=new Q(0,0);qr.addData(url);qr.make();
 const n=qr.getModuleCount();let d="";
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))d+="M"+(x+4)+" "+(y+4)+"h1v1h-1z";
 return {d,size:n+8};
}
export function MobilePass({locale,referral}:{locale:Locale;referral?:string}){
 const t=labels[locale], [idx,set]=useState(referral?1:0);
 const [origin,host]=useState(""),[engine,load]=useState<QR|null>(null);
 const suffix=referral&&/^[A-Za-z0-9_-]{8,64}$/.test(referral)&&(idx===1||idx===2)?"?ref="+referral:"";
 const href="/"+locale+"/"+paths[idx]+suffix;
 useEffect(()=>{let live=true;import("@/lib/vendor/QRCode").then(mod=>{if(live){load(()=>mod.default);host(window.location.origin)}}).catch(()=>{});return()=>{live=false}},[]);
 const code=useMemo(()=>engine&&origin?matrix(engine,origin+href):null,[engine,origin,href]);
 return <div className="mx-auto grid max-w-6xl items-center gap-6 px-6 py-10 md:grid-cols-[1fr_auto]">
 <div><h3 className="text-3xl font-bold text-white">{t[3]}</h3><p className="my-3 text-blue-100">{t[4]}</p>
 <div className="flex flex-wrap gap-2">{paths.map((p,i)=><button type="button" key={p} onClick={()=>set(i)} aria-pressed={idx===i} className={"min-h-11 rounded-full border px-4 text-sm font-semibold "+(idx===i?"border-amber-300 bg-amber-300 text-slate-950":"border-white/50 text-white")}>{t[i+5]}</button>)}</div>
 <a href={href} className="mt-5 inline-flex items-center gap-2 font-semibold text-white underline underline-offset-4">{t[17]} · {t[idx+5]} <ArrowRight size={18}/></a></div>
 <a href={href} aria-label={"QR · "+t[idx+5]} className="mx-auto block w-48 rounded-2xl bg-white p-2 text-center font-bold text-slate-950">{code&&<svg className="aspect-square w-full" shapeRendering="crispEdges" viewBox={"0 0 "+code.size+" "+code.size}><path fill="#071f38" d={code.d}/></svg>}{t[idx+5]}</a></div>
}
export function Ecosystem({locale,names,title,intro}:{locale:Locale;names:readonly string[];title:string;intro:string}){
 const t=labels[locale],[running,run]=useState(true),[step,move]=useState(0);
 return <section id="ecosystem" className="scroll-mt-24 bg-[#06254a] py-12 text-white">
 <header className="mx-auto max-w-5xl px-6 text-center"><p className="text-sm font-bold uppercase tracking-widest text-amber-300">{t[2]}</p><h2 className="my-4 text-3xl font-bold sm:text-4xl">{title}</h2><p className="mx-auto max-w-3xl leading-7 text-blue-100">{intro}</p></header>
 <div className={styles.strip}><div className={styles.rail} style={{animationPlayState:running?"running":"paused",translate:-step*214+"px 0"}}>
 {[0,1,2,3].map(rep=><div className={styles.row} aria-hidden={rep!==0} key={rep}>{names.map((name,i)=><div className={styles.tile} key={name}>
 {logos[i]?<Image src={"/eden/"+logos[i]+".webp"} width={166} height={75} loading="lazy" alt="" className="h-[74px] w-full object-contain"/>:<span className="text-lg font-black tracking-widest text-blue-900">{name}</span>}
 {logos[i]&&<span className="text-xs font-bold text-slate-800">{name}</span>}</div>)}</div>)}</div></div>
 <div className="flex justify-center gap-3">{[-1,0,1].map(i=><button key={i} type="button" aria-label={i<0?t[12]:i>0?t[13]:running?t[1]:t[0]} className="rounded-full border border-white/40 p-3 hover:bg-white/20" onClick={()=>{if(i){run(false);move((step+i+names.length)%names.length)}else run(!running)}}>{i<0?<ChevronLeft/>:i>0?<ChevronRight/>:running?<Pause/>:<Play/>}</button>)}</div>
 <MobilePass locale={locale}/></section>
}
export function PastorBanner({locale}:{locale:Locale}){
 const t=labels[locale];
 return <section className="bg-[#f3f8fd] px-4 pb-14"><div className="mx-auto grid max-w-6xl overflow-hidden rounded-3xl bg-[#082e5b] text-white shadow-xl md:grid-cols-[1.1fr_1fr]">
 <div className="p-6 sm:p-10"><p className="font-bold uppercase tracking-widest text-amber-300">{t[8]} · Haïti</p>
 <h2 className="my-5 text-3xl font-bold leading-tight sm:text-4xl">{t[9]}</h2><p className="leading-7 text-blue-100">{t[10]}</p>
 <ul className="my-5 flex flex-wrap gap-2">{t.slice(14,17).map(x=><li key={x} className="rounded-full border border-white/30 px-3 py-2 text-xs">{x}</li>)}</ul>
 <a className="inline-flex items-center gap-2 rounded-xl bg-amber-300 px-5 py-3 font-bold text-slate-950" href={"/"+locale+"/collabo-pasteurs"}>{t[11]} <ArrowRight size={18}/></a></div>
 <div className="relative min-h-72"><Image src="/eden/pasteurs.webp" alt="" fill sizes="(min-width:768px) 540px,100vw" className="object-cover object-[65%_55%]"/></div>
 </div></section>
}
