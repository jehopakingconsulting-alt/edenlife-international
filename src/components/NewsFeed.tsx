import Image from "next/image";
import {ArrowRight,Newspaper} from "lucide-react";
import {createClient} from "@/lib/supabase/server";
import {identityPreview} from "@/lib/portal/dc08m";
import {clips,type Post} from "@/lib/portal/dc08r";
import type {Locale} from "@/lib/portal/access";
import {notFound} from "next/navigation";
const words={
 fr:["Actualités et actions d’ELI","D’ici et d’ailleurs","Toutes les actualités","À revoir en vidéo","Le fil est momentanément indisponible.","Aucune nouvelle publication pour le moment.","Lire la suite","Page précédente","Page suivante","Voir la vidéo","Proposer une actualité"],
 en:["ELI news and initiatives","At home and abroad","All news","Watch again","The feed is temporarily unavailable.","No new posts yet.","Read more","Previous page","Next page","Watch video","Suggest a story"],
 es:["Noticias y acciones de ELI","Aquí y en el mundo","Todas las noticias","Volver a ver","El servicio no está disponible temporalmente.","Aún no hay publicaciones nuevas.","Leer más","Página anterior","Página siguiente","Ver vídeo","Proponer una noticia"]
};
const focus={fr:"À la une",en:"In focus",es:"En portada"};
const highlights={
 fr:[
 ["Haïti · Collabo Pasteurs","Les pasteurs d’Haïti invités à se réunir par département","Le programme Collabo Pasteurs propose aux Églises de se former, de partager leurs expériences et de mener des projets communs au sein des 11 coordinations d’EDENLIFE.","Découvrir les coordinations"],
 ["Engagement · International","Comment les ambassadeurs mobilisent les talents locaux","Relayer les besoins du terrain, réunir des compétences et soutenir des projets de proximité. Découvrez le rôle des ambassadeurs d’EDENLIFE.","Explorer le réseau"],
 ["Médias · Haïti","La voix d’EDENLIFE, d’Haïti au monde","Trois vidéos présentent la mission d’EDENLIFE, ses ambassadeurs et sa vision pour l’avenir d’Haïti.","Voir les vidéos"]
 ],
 en:[
 ["Haiti · Collabo Pastors","Haitian pastors invited to connect across departments","Collabo Pastors invites churches to train together, exchange experiences and develop joint projects through EDENLIFE’s 11 local coordination teams.","Explore the teams"],
 ["International · Community","How ambassadors bring local talent together","Discover how EDENLIFE ambassadors identify local needs, bring skills together and support community projects.","Explore the network"],
 ["Media · Haiti","EDENLIFE’s voice from Haiti to the world","Three videos introduce EDENLIFE’s mission, its ambassadors and its vision for Haiti’s future.","Watch the videos"]
 ],
 es:[
 ["Haití · Pastores Colaboradores","Una invitación a los pastores de Haití a reunirse por departamento","Pastores Colaboradores invita a las iglesias a formarse, compartir experiencias y desarrollar proyectos conjuntos con las 11 coordinaciones de EDENLIFE.","Conocer las coordinaciones"],
 ["Participación · Internacional","Cómo los embajadores reúnen el talento local","Los embajadores de EDENLIFE identifican necesidades, reúnen capacidades y apoyan proyectos comunitarios.","Explorar la red"],
 ["Medios · Haití","La voz de EDENLIFE, de Haití al mundo","Tres vídeos presentan la misión de EDENLIFE, sus embajadores y su visión para el futuro de Haití.","Ver los vídeos"]
 ]
};
const thumb=(id:string)=>"https://i.ytimg.com/vi/"+id+"/hqdefault.jpg";
export default async function NewsFeed({locale:l,page=1,full=false}:{locale:Locale;page?:number;full?:boolean}){
 if(!Number.isInteger(page)||page<1||page>1000)notFound();
 const t=words[l],base="/"+l+"/blog",Heading=full?"h1":"h2";
 let rows:Post[]=[],failed=false;
 if(identityPreview()){
  try{
   const db=await createClient();
   const r=await db.rpc("dc08r_feed",{category:"news",pg:page});
   if(r.error||!Array.isArray(r.data))failed=true;
   else rows=r.data;
  }catch{failed=true}
 }
 const visible=rows.slice(0,full?12:3);
 const cards=visible.map(p=>({
  key:"news-"+p.id,lang:p.lang,date:p.release_at,title:p.title,body:p.body,
  tag:[p.country,p.department,p.occasion,p.lang.toUpperCase()].filter(Boolean).join(" · "),
  image:p.asset?thumb(p.asset):"",action:full?t[9]:t[6],
  url:full?(p.asset?"https://www.youtube.com/watch?v="+p.asset:""):base+"#news-"+p.id,
 }));
 if(page===1&&cards.length<3){
  const paths=["/collabo-pasteurs","/ambassadors","/media?section=tv"];
  const images=["/eden/pasteurs.webp",thumb(clips[1][0]),thumb(clips[0][0])];
  for(const [i,[tag,title,body,action]] of highlights[l].entries()){
   if(cards.length>=3)break;
   if(!cards.some(c=>c.title===title))cards.push({key:"focus-"+i,lang:l,date:"",tag,title,body,action,image:images[i],url:"/"+l+paths[i]});
  }
 }
 return <section id="news" aria-labelledby="news-title" className="scroll-mt-24 bg-[#f1f7fc] text-[#062e58]">
 <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:py-16">
 <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
 <div><p className="mb-2 flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.16em] text-[#1267a9]"><Newspaper size={18}/>{t[1]}</p>
 <Heading id="news-title" className="text-3xl font-extrabold tracking-tight md:text-4xl">{t[0]}</Heading></div>
 <a className="inline-flex items-center gap-2 rounded-full bg-[#0963a8] px-5 py-3 text-sm font-bold text-white hover:bg-blue-900" href={full?"/"+l+"/contact":base}>{full?t[10]:t[2]} <ArrowRight size={16}/></a>
 </div>
 {failed&&<p role="status" className="mb-4">{t[4]}</p>}
 <div data-edition className={page===1?"grid gap-5 lg:grid-cols-[1.27fr_1fr] lg:grid-rows-[auto_auto]":"grid gap-5 lg:grid-cols-2"}>
 {cards.map((c,i)=>{
  const lead=i===0&&page===1;
  return <article key={c.key} id={c.key} className={"min-w-0 scroll-mt-28 overflow-hidden rounded-2xl border border-slate-200 shadow-sm "+(lead?"bg-[#062b55] text-white lg:row-span-2":"bg-white")}>
  <div className={lead?"relative h-full flex flex-col justify-end":"flex h-full flex-col sm:flex-row"}>
  {c.image&&<div className={lead?"relative aspect-[16/9] min-h-44 flex-1":"relative aspect-video shrink-0 sm:aspect-auto sm:w-[37%] sm:min-h-44"}>
   <Image fill unoptimized alt="" src={c.image} className="object-cover" referrerPolicy="no-referrer"/>
   {lead&&<div className="absolute inset-0 bg-gradient-to-t from-[#062b55] via-transparent to-transparent"/>}
  </div>}
  <div className={"relative min-w-0 break-words "+(lead?"p-6 sm:px-8 sm:pb-8":"p-5 sm:self-center")}>
  <p className={"mb-3 flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wide "+(lead?"text-sky-200":"text-blue-800")}>
  {lead&&<span className="rounded-md bg-amber-300 px-2 py-1 text-blue-950">{focus[l]}</span>}
  {c.date&&<time dateTime={c.date}>{new Date(c.date).toLocaleDateString(l,{year:"numeric",month:"short",day:"numeric",timeZone:"America/Toronto"})}</time>}{c.tag}</p>
  <h3 className={lead?"text-2xl font-extrabold leading-tight md:text-3xl":"text-xl font-extrabold leading-tight"} lang={c.lang}>{c.title}</h3>
  <p lang={c.lang} className={"mt-3 whitespace-pre-wrap text-sm leading-6 "+(lead?"text-blue-50 ":"text-slate-700 ")+(full?"":"line-clamp-3")}>{c.body}</p>
  {c.url&&<a className={"mt-4 inline-flex items-center gap-2 text-sm font-bold underline underline-offset-4 "+(lead?"text-sky-200":"text-[#075b9c]")} href={c.url}>{c.action}<ArrowRight size={16}/></a>}
  </div></div></article>
 })}
 </div>
 {!failed&&cards.length===0&&<p>{t[5]}</p>}
 <div className="mt-5 flex flex-wrap gap-6 font-bold underline">{full&&page>1&&<a href={base+"?page="+(page-1)}>{t[7]}</a>}{full&&rows.length>12&&page<1000&&<a href={base+"?page="+(page+1)}>{t[8]}</a>}</div>
 </div></section>
}
