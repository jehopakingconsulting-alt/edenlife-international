"use client";
import Image from "next/image";
import {useEffect,useState,useMemo,useRef} from "react";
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
const additions=[
 {id:"network-zynoriq",name:"ZYNORIQ Intelligence"},
 {id:"network-travel",name:"JeHoPa KING Travel"},
 {id:"network-fundomnia",name:"FUNDOMNIA"},
 {id:"network-csmh",name:"CSMH · Club de Solidarité Mondiale Haïti"},
 {id:"network-hbc",name:"Haïti BIZ Connect"},
 {id:"network-media",name:"EDENLIFE Global Media"},
 {id:"network-cig",name:"CASPAG Invest Global"},
 {id:"network-egi",name:"E.G.I"},
 {id:"network-ready",name:"Ready2Resell"},
 {id:"network-fosape",name:"FOSAPE"},
 {id:"network-marathon",name:"Marathon de l’Avenir EDENLIFE 2026"},
 {id:"network-diaspora",name:"Diaspora Global Media"}
];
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
 const t=labels[locale],[running,run]=useState(true),strip=useRef<HTMLDivElement>(null),hover=useRef(false);
 const items=[...additions,...names.map((name,i)=>({name,id:logos[i]}))];
 function shift(distance:number){
  const el=strip.current;
  if(!el)return;
  const width=el.scrollWidth/2;
  if(width)el.scrollLeft=(el.scrollLeft+distance+width)%width;
 }
 useEffect(()=>{
  const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
  const sync=()=>run(!motion.matches);
  sync();motion.addEventListener("change",sync);
  return ()=>motion.removeEventListener("change",sync);
 },[]);
 useEffect(()=>{
  if(!running)return;
  const timer=window.setInterval(()=>{if(!hover.current)shift(1)},25);
  return ()=>window.clearInterval(timer);
 },[running]);
 return <section id="ecosystem" className="scroll-mt-24 bg-[#06254a] py-12 text-white">
 <header className="mx-auto max-w-5xl px-6 text-center"><p className="text-sm font-bold uppercase tracking-widest text-amber-300">{t[2]}</p><h2 className="my-4 text-3xl font-bold sm:text-4xl">{title}</h2><p className="mx-auto max-w-3xl leading-7 text-blue-100">{intro}</p></header>
 <div className={styles.strip} ref={strip} onPointerDown={()=>run(false)} onFocus={()=>run(false)} onMouseEnter={()=>hover.current=true} onMouseLeave={()=>hover.current=false}>
 {[0,1].map(rep=><div className={styles.row} aria-hidden={rep!==0} key={rep}>{items.map(({name,id})=>{
 const logo=<Image src={"/eden/"+id+(id==="network-hbc"?".svg":".webp")} width={176} height={96} loading="lazy" alt={name} className="h-auto w-full max-h-24 object-contain"/>;
 return id==="network-hbc"?<a key={id} className={styles.tile} href="https://haitibizconnect.com/" tabIndex={rep?-1:0}>{logo}</a>:<div className={styles.tile} key={id}>{logo}</div>
 })}</div>)}</div>
 <div className="flex justify-center gap-3">{[-1,0,1].map(i=><button key={i} type="button" aria-label={i<0?t[12]:i>0?t[13]:running?t[1]:t[0]} className="rounded-full border border-white/40 p-3 hover:bg-white/20" onClick={()=>{if(i){run(false);shift(i*214)}else run(!running)}}>{i<0?<ChevronLeft/>:i>0?<ChevronRight/>:running?<Pause/>:<Play/>}</button>)}</div>
 <MobilePass locale={locale}/></section>
}
const campaigns={
 fr:[
 ["Unissons nos Églises pour Haïti.","Dans votre département, réunissez des pasteurs autour d’un projet qui répond aux besoins des familles."],
 ["De la Bible au terrain.","Canada 2027 avec Mission AGAPE. Découvrez comment la formation biblique holistique prépare les pasteurs à accompagner les familles.","Découvrir la formation"],
 ["Qui veille sur ceux qui nous guident ?","EDENLIFE prépare une assurance pastorale en Haïti. Lancement prévu en juin 2027.","Lire l’annonce"]],
 en:[
 ["Let’s unite our churches for Haiti.","Bring pastors together in your area to build a project that meets the needs of local families."],
 ["From Scripture to service.","Canada 2027 with Mission AGAPE. Discover how holistic Bible training prepares pastors to support families.","Explore the training"],
 ["Who cares for those who guide us?","EDENLIFE is preparing a pastoral insurance program in Haiti. Launch planned for June 2027.","Read the announcement"]],
 es:[
 ["Unamos nuestras iglesias por Haití.","Reúna a los pastores de su zona para crear un proyecto que responda a las necesidades de las familias."],
 ["De la Biblia a la acción.","Canadá 2027 con Mission AGAPE. Descubra cómo la formación bíblica holística prepara a los pastores para acompañar a las familias.","Conocer la formación"],
 ["¿Quién cuida a quienes nos guían?","EDENLIFE prepara un seguro pastoral en Haití. Lanzamiento previsto para junio de 2027.","Leer el anuncio"]]
};
const covers=["pasteurs","canada","assurance"];
const targets=["collabo-pasteurs","blog/canada-2027","blog/assurance-pastorale"];
export function PastorBanner({locale}:{locale:Locale}){
 const t=labels[locale],slides=campaigns[locale],count=slides.length;
 const root=useRef<HTMLElement>(null),touch=useRef<number|null>(null);
 const [state,set]=useState({index:0,last:-1,back:false});
 const [playing,play]=useState(true),[visible,show]=useState(false),[hover,hold]=useState(false);
 useEffect(()=>{
  const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
  const sync=()=>{if(motion.matches)play(false)};
  sync();motion.addEventListener("change",sync);
  const observer=new IntersectionObserver(([entry])=>show(entry.isIntersecting),{threshold:0.2});
  if(root.current)observer.observe(root.current);
  return ()=>{observer.disconnect();motion.removeEventListener("change",sync)};
 },[]);
 useEffect(()=>{
  if(!playing||!visible||hover)return;
  const timer=setInterval(()=>{
   if(!document.hidden)set(s=>({last:s.index,index:(s.index+1)%count,back:false}));
  },5000);
  return ()=>clearInterval(timer);
 },[playing,visible,hover,count]);
 function move(delta:number){
  play(false);
  set(s=>({last:s.index,index:(s.index+delta+count)%count,back:delta<0}));
 }
 return <section id="collabo" ref={root} aria-label={t[8]} className={styles.pastors}
 onMouseEnter={()=>hold(true)} onMouseLeave={()=>hold(false)}
 onFocus={e=>{if(e.target.matches(":focus-visible")||e.target.tagName==="A")play(false)}}
 onKeyDown={e=>{if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();move(e.key==="ArrowRight"?1:-1)}}}
 onTouchStart={e=>{touch.current=e.touches[0].clientX}}
 onTouchEnd={e=>{if(touch.current!==null){const dx=e.changedTouches[0].clientX-touch.current;if(Math.abs(dx)>60)move(dx<0?1:-1)}touch.current=null}}>
 <div className={styles.stage} data-back={state.back} aria-live={playing?"off":"polite"}>
 {slides.map(([headline,body,cta],i)=><div key={i} inert={i!==state.index} className={styles.scene}
 data-state={state.index===i?(state.last===-1?"initial":"in"):state.last===i?"out":"hidden"}>
 <div className={styles.art}><Image src={"/eden/"+covers[i]+".webp"} alt="" unoptimized fill className="object-cover"/></div>
 <div className={styles.story}>
 <p className="text-sm font-extrabold uppercase tracking-[.16em] text-amber-300">{t[8]} · {["Haïti","Haiti","Haití"][locale==="fr"?0:locale==="en"?1:2]}</p>
 <h2>{headline}</h2>
 <p className="max-w-lg leading-relaxed text-blue-50 sm:text-lg">{body}</p>
 <a className="mt-6 inline-flex items-center gap-3 rounded-full bg-amber-300 px-5 py-3 font-bold text-blue-950 hover:bg-amber-200" href={"/"+locale+"/"+targets[i]}>{cta||t[11]} <ArrowRight size={18}/></a>
 </div></div>)}
 </div>
 <div className={styles.controls}>
 <button type="button" aria-label={t[12]} onClick={()=>move(-1)}><ChevronLeft/></button>
 <button type="button" aria-label={playing?t[1]:t[0]} onClick={()=>{hold(false);play(!playing)}}>{playing?<Pause size={18}/>:<Play size={18}/>}</button>
 <button type="button" aria-label={t[13]} onClick={()=>move(1)}><ChevronRight/></button>
 {slides.map(([title],i)=><span aria-hidden key={title} className={"h-1 rounded-full "+(i===state.index?"w-8 bg-amber-300":"w-3 bg-white/40")}/>)}
 </div></section>
}
