import {wishes,wishesPath} from "./NewYear2027";
import {cache} from "react";
import {CommunityActivity,Spotlight} from "./NewsSpotlight";
import {topicIndex,topics} from "./CommunityTopics";
import {art,pastoral,slugs} from "./Pastoral";
import Image from "next/image";
import {ArrowRight,Newspaper} from "lucide-react";
import {createClient} from "@/lib/supabase/server";
import {identityPreview} from "@/lib/portal/dc08m";
import {marathon} from "./Marathon";
import {type Post} from "@/lib/portal/dc08r";
import type {Locale} from "@/lib/portal/access";
import {notFound} from "next/navigation";
const words={
 fr:["Actualités et actions d’ELI","D’ici et d’ailleurs","Toutes les actualités","À revoir en vidéo","Le fil est momentanément indisponible.","Aucune nouvelle publication pour le moment.","Lire la suite","Page précédente","Page suivante","Voir la vidéo","Proposer une actualité"],
 en:["ELI news and initiatives","At home and abroad","All news","Watch again","The feed is temporarily unavailable.","No new posts yet.","Read more","Previous page","Next page","Watch video","Suggest a story"],
 es:["Noticias y acciones de ELI","Aquí y en el mundo","Todas las noticias","Volver a ver","El servicio no está disponible temporalmente.","Aún no hay publicaciones nuevas.","Leer más","Página anterior","Página siguiente","Ver vídeo","Proponer una noticia"]
};
const focus={fr:"À la une",en:"In focus",es:"En portada"};
const thumb=(id:string)=>"https://i.ytimg.com/vi/"+id+"/hqdefault.jpg";
const published=cache(async(page:number)=>{
 let rows:Post[]=[],failed=false;
 if(identityPreview()){
  try{
   const db=await createClient();
   const r=await db.rpc("dc08r_feed",{category:"news",pg:page});
   if(r.error||!Array.isArray(r.data))failed=true;
   else rows=r.data;
  }catch{failed=true}
 }
 return {rows,failed};
});
export async function CommunityButton({locale:l}:{locale:Locale}){
 const {rows,failed}=await published(1);
 const latest=rows.slice(0,12);
 const events=latest.map(p=>({id:p.id,date:p.release_at,kind:topicIndex(p.occasion)})).filter(e=>e.kind>=0&&e.kind<3);
 return <CommunityActivity locale={l} events={events} failed={failed}/>;
}
export default async function NewsFeed({locale:l,page=1,full=false}:{locale:Locale;page?:number;full?:boolean}){
 if(!Number.isInteger(page)||page<1||page>1000)notFound();
 const t=words[l],base="/"+l+"/actualites",Heading=full?"h1":"h2";
 const {rows,failed}=await published(page);
 const visible=full?rows.slice(0,12):rows.slice(0,12).filter(p=>topicIndex(p.occasion)!==3).slice(0,2);
 const cards=visible.map(p=>({
  key:"news-"+p.id,lang:p.lang,date:p.release_at,title:p.title,body:p.body,
  tag:[p.country,p.department,p.occasion,p.lang.toUpperCase()].filter(Boolean).join(" · "),
  image:p.asset?thumb(p.asset):"",action:full?t[9]:t[6],
  url:full?(p.asset?"https://www.youtube.com/watch?v="+p.asset:""):base+"#news-"+p.id,
 }));
 if(page===1){
  const paths=slugs.map(s=>"/actualites/"+s);
  const images=art;
  for(const [i,[tag,title,body,action]] of pastoral[l].map(a=>[...a.slice(0,3),t[6]]).entries()){
   if(cards.length>=2)break;
   if(!cards.some(c=>c.title===title))cards.push({key:"focus-"+i,lang:l,date:"",tag,title,body,action,image:images[i],url:"/"+l+paths[i]});
  }
  const [tag,title,body,action]=marathon[l];
  cards.splice(2,0,{key:"marathon",lang:l,date:"",tag,title,body,action,image:"/eli/marathon.webp",url:base+"/marathon-avenir-2026"});
 }
 const greeting=wishes[l];
 const feature={key:"voeux-2027",lang:l,date:"2027-01-01T05:00:00Z",tag:greeting.tag,title:greeting.title,body:greeting.intro,action:greeting.action,image:"/eli/2027-"+l+".webp",url:"/"+l+"/"+wishesPath};
 if(full&&page===1)cards.unshift(feature);
 const info={
 fr:["Découverte","Énergie verte","Apprendre les métiers du solaire","Comment relier formation professionnelle et développement durable ? Découvrez les domaines d’action d’EDENLIFE.","Explorer nos domaines","Partenariat","EDENLIFE et Mission AGAPE réunissent les pasteurs d’Haïti","Pour Canada 2027, les deux partenaires associent formation biblique et accompagnement des familles.","Découvrir la formation"],
 en:["Discover","Clean energy","Learning solar energy skills","How can job training support sustainable development? Explore EDENLIFE’s areas of work.","Explore our work","Partnership","EDENLIFE and Mission AGAPE bring Haitian pastors together","For Canada 2027, the partners connect biblical education with practical support for families.","Explore the programme"],
 es:["Descubrimiento","Energía limpia","Aprender los oficios de la energía solar","¿Cómo contribuye la formación profesional al desarrollo sostenible? Conozca las áreas de acción de EDENLIFE.","Explorar nuestras áreas","Alianza","EDENLIFE y Mission AGAPE reúnen a pastores de Haití","Para Canadá 2027, las dos organizaciones combinan la formación bíblica con el apoyo a las familias.","Conocer la formación"]
 }[l];
 const latest=rows.slice(0,12);

 const partner=latest.find(p=>topicIndex(p.occasion)===3);
 const carousel=!full&&page===1&&cards.length>0;
 const stories=carousel?[
 {...feature,badge:focus[l]},
 {...cards[0],badge:focus[l],image:cards[0].image||"/eden/pasteurs.webp",body:cards[0].body.slice(0,420)},
 {key:"solar",lang:l,badge:info[0],tag:info[1],title:info[2],body:info[3],action:info[4],image:"/images/formation-solaire.webp",url:"#domains",date:""},
 partner?{key:"partner",lang:partner.lang,badge:topics[l][3],tag:"",title:partner.title,body:partner.body.slice(0,420),action:t[6],image:partner.asset?thumb(partner.asset):"/images/formation-solaire.webp",url:base+"#news-"+partner.id,date:partner.release_at}:
 {key:"agape",lang:l,badge:info[5],tag:"Canada 2027",title:info[6],body:info[7],action:info[8],image:"/eden/pasteurs.webp",url:base+"/"+slugs[0],date:""}
 ]:[];
 return <section id="news" aria-labelledby="news-title" className="scroll-mt-24 bg-[#f1f7fc] text-[#062e58]">
 <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:py-16">
 <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
 <div><p className="mb-2 flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.16em] text-[#1267a9]"><Newspaper size={18}/>{t[1]}</p>
 <Heading id="news-title" className="text-3xl font-extrabold tracking-tight md:text-4xl">{t[0]}</Heading></div>
 <a className="inline-flex items-center gap-2 rounded-full bg-[#0963a8] px-5 py-3 text-sm font-bold text-white hover:bg-blue-900" href={full?"/"+l+"/contact":base}>{full?t[10]:t[2]} <ArrowRight size={16}/></a>
 </div>
 {failed&&<p role="status" className="mb-4">{t[4]}</p>}
 <div data-edition className={page===1?"grid gap-5 lg:grid-cols-[1.27fr_1fr] lg:grid-rows-[auto_auto]":"grid gap-5 lg:grid-cols-2"}>
 {carousel&&<Spotlight stories={stories} locale={l}/>}
 {cards.map((c,i)=>{
  if(i===0&&carousel)return null;
  const lead=i===0&&page===1;
  return <article key={c.key} id={c.key} className={"min-w-0 scroll-mt-28 overflow-hidden rounded-2xl border border-slate-200 shadow-sm "+(lead?"bg-[#062b55] text-white lg:row-span-2":"bg-white")}>
  <div className={lead?"relative h-full flex flex-col justify-between":"flex h-full flex-col sm:flex-row"}>
  {c.image&&<a href={c.url||c.image} aria-label={c.title} className={lead&&c.key===feature.key&&l==="fr"?"relative w-full shrink-0 aspect-[2/1]":lead?"relative aspect-[16/9] min-h-44 flex-1":"relative aspect-video shrink-0 sm:aspect-auto sm:w-[37%] sm:min-h-44"}>
   <Image fill unoptimized alt="" src={c.image} className={c.key===feature.key?"object-contain":"object-cover"} referrerPolicy="no-referrer"/>
   {lead&&c.key!==feature.key&&<div className="absolute inset-0 bg-gradient-to-t from-[#062b55] via-transparent to-transparent"/>}
  </a>}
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
 </div>

 </section>
}
