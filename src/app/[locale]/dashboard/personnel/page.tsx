import {Catalog,Profile} from "./People";
import {title,type FileView} from "@/lib/portal/dc09a";
import Link from "next/link";
import Image from "next/image";
import {redirect,notFound} from "next/navigation";
import QRCode from "@/lib/vendor/QRCode";
import {getPortalContext} from "@/lib/portal/server";
import {identityPreview} from "@/lib/portal/dc08m";
import {localeOf} from "@/lib/portal/access";
import {uuid} from "@/lib/portal/dc08d-model";
import {pages} from "@/lib/portal/dc08h";
import {tree,status,cardURL,type Staff} from "@/lib/portal/dc08n";
import MfaPanel from "@/components/MfaPanel";
import {Print,Renewal,Evidence} from "./Controls";
import {attachment} from "./actions";
export const dynamic="force-dynamic";
export const metadata={robots:{index:false,follow:false},referrer:"no-referrer" as const};
const labels={
fr:["Annuaire du personnel","Gouvernance","Mandats actifs selon vos autorisations","Nom, matricule, pays ou territoire","Rechercher","Aucun mandat actif accessible.","Fiche indisponible ou accès non autorisé.","Mandat actif","Depuis le","Échéance","Sans échéance fixe","Échéance dans les 30 jours","Renouvellements","Vérifier en ligne avec MFA","Fiche interne","Toutes les fiches","Précédent","Suivant","CA international","Comité national","Fonctions indépendantes","Commission","Département","Région","Secteur","Organigramme des titulaires","Service indisponible"],
en:["Staff directory","Governance","Active appointments within your scope","Name, staff number, country or area","Search","No accessible active appointments.","Card unavailable or access denied.","Active appointment","Since","End date","No fixed end date","Expires within 30 days","Renewals","Verify online with MFA","Internal record","All records","Previous","Next","International board","National committee","Independent roles","Commission","Department","Region","Sector","Staff organization chart","Service unavailable"],
es:["Directorio del personal","Gobernanza","Mandatos activos según sus permisos","Nombre, matrícula, país o territorio","Buscar","No hay mandatos activos accesibles.","Ficha no disponible o acceso denegado.","Mandato activo","Desde","Vencimiento","Sin fecha de fin","Vence en 30 días o menos","Renovaciones","Verificar en línea con MFA","Ficha interna","Todas las fichas","Anterior","Siguiente","Consejo internacional","Comité nacional","Funciones independientes","Comisión","Departamento","Región","Sector","Organigrama de titulares","Servicio no disponible"]
};
function BadgeQR({url,label}:{url:string;label:string}){
 const qr=new QRCode(0,0);qr.addData(url);qr.make();
 const n=qr.getModuleCount();let path="";
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))path+="M"+(x+4)+" "+(y+4)+"h1v1h-1z";
 return <a href={url} className="block w-44 max-w-full text-center text-xs font-semibold">
 <svg aria-label={label} role="img" className="w-full" viewBox={"0 0 "+(n+8)+" "+(n+8)} shapeRendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path fill="black" d={path}/></svg>{label}</a>
}
export default async function Personnel({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<Record<string,string|undefined>>}){
 if(!identityPreview())notFound();
 const locale=localeOf((await params).locale),t=labels[locale],ctx=await getPortalContext(),q=await searchParams;
 if(ctx.state==="visitor")redirect("/"+locale+"/login");
 if(ctx.state==="mfa")return <MfaPanel locale={locale}/>;
 if(ctx.state!=="allowed")return <p role="alert">{t[6]}</p>;
 const claims=await ctx.supabase.auth.getClaims();
 if(claims.error||claims.data?.claims.sub!==ctx.userId)return <p role="alert">{t[6]}</p>;
 if(claims.data.claims.aal!=="aal2")return <MfaPanel locale={locale}/>;
 const now=new Date().getTime();
 const badge=q.badge,root="/"+locale+"/dashboard/personnel";
 if(q.verify!==undefined){
  const response=uuid(q.verify)&&badge===undefined?await ctx.supabase.rpc("dc09a_verify",{p_ticket:q.verify}):null;
  const v=response?.error?null:response?.data;
  const ok=v?.serial&&v.name&&status(v.ends,now)!=="expired";
  return <main className="mx-auto max-w-lg px-4 py-14"><article className="space-y-4 rounded-3xl border bg-white p-6 shadow-sm">
  <p className="font-bold text-blue-900">EDENLIFE PEOPLE</p>
  {ok?<><h1 className="text-2xl font-bold text-emerald-800">{{fr:"Carte valide",en:"Valid card",es:"Tarjeta válida"}[locale]}</h1>
  <p>{v.name} · {v.serial}</p><p>{v.title}</p><p>{v.area}</p><p>{v.ends?t[9]+" · "+new Date(v.ends).toLocaleDateString(locale,{timeZone:"UTC"}):t[10]}</p></>:<p role="alert">{t[6]}</p>}
  <Link className="block underline" href={root}>{t[0]}</Link></article></main>
 }
 if(badge!==undefined&&!uuid(badge))return <p role="alert">{t[6]}</p>;
 const query=!badge&&typeof q.q==="string"?q.q.trim().slice(0,80):"",page=badge?1:pages(q.page);
 const result=await ctx.supabase.rpc("dc08n_directory",{p_badge:badge??null,p_page:page,p_search:query});
 const rows=(result.data??[]) as Staff[];
 const visible=rows.slice(0,50).filter(x=>status(x.ends,now)!=="expired");
 const card=badge?visible.find(r=>r.badge===badge):undefined;
 const info=card?.can_open?await ctx.supabase.rpc("dc09a_file",{p_badge:card.badge}):null;
 const file=info&&!info.error&&Array.isArray(info.data?.reports)?info.data as FileView:null;
 const dg=!badge&&ctx.role==="executive_management"?(await ctx.supabase.rpc("dc08e_context")).data?.dg===true:false;
 const photo=card?.can_open?await attachment(card.badge,0,null):null;
 const area=(s:string)=>t[18+["international","national","independent","commission","level1","level2","level3"].indexOf(s)];
 const link=(num:number)=>root+"?"+new URLSearchParams({page:String(num),q:query});
 const date=(s:string)=>new Date(s).toLocaleDateString(locale,{timeZone:"UTC",dateStyle:"medium"});
 return <main className="min-h-screen bg-slate-50 px-3 py-8 text-slate-900 [overflow-wrap:anywhere] print:bg-white">
 <div className="mx-auto max-w-4xl space-y-5">
 <header className="rounded-3xl bg-[#07366d] p-6 text-white print:hidden">
 <p className="text-sm font-bold tracking-wide text-amber-200">{title(locale)}</p><h1 className="my-2 text-3xl font-bold">{t[0]}</h1>
 <nav className="flex flex-wrap gap-4 underline"><Link href={"/"+locale+"/dashboard/governance"}>← {t[1]}</Link><Link href={root}>{t[15]}</Link></nav></header>
 {result.error?<p role="alert">{t[26]}</p>:badge?card?<div key={card.badge} className="space-y-4">
 <article className="grid break-inside-avoid items-center justify-items-center gap-5 rounded-3xl border border-blue-200 border-t-8 border-t-[#07366d] bg-white p-5 sm:grid-cols-[minmax(0,1fr)_11rem] sm:p-8">
 <div className="w-full min-w-0"><p className="text-sm font-bold tracking-widest text-blue-900">EDENLIFE INTERNATIONAL</p>
 <div className="my-4 flex flex-wrap items-center gap-4">{photo&&<Image unoptimized width={100} height={120} src={photo} alt="" className="h-28 w-24 rounded-xl object-cover"/>}
 <div className="min-w-0"><h2 className="text-2xl font-bold">{card.full_name||card.position_code}</h2><p className="font-mono text-sm">{card.serial}</p></div></div>
 <p className="font-semibold">{area(card.area)} · {card.position_code}</p><p>{card.title_fr}</p><p>{[card.country,card.territory].filter(Boolean).join(" · ")}</p>
 <p className="mt-4 font-bold text-emerald-800">{t[7]}</p><p>{t[8]} {date(card.starts)}</p>
 <p>{card.ends?t[9]+" · "+date(card.ends):t[10]}</p>
 {status(card.ends,now)==="soon"&&<strong className="text-amber-900">{t[11]}</strong>}</div>
 {file?.ticket?<BadgeQR url={cardURL(locale,file.ticket)} label={t[13]}/>:<p className="rounded-xl bg-slate-100 p-3 text-sm">{{fr:"Fiche interne · aucune carte vérifiable affichée",en:"Internal record · no verifiable card displayed",es:"Ficha interna · sin tarjeta verificable visible"}[locale]}</p>}</article>
 <div className="space-y-4 print:hidden"><p>{t[12]} · {card.renewals}</p>
 {file?.ticket&&<Print locale={locale}/>}
 {file?<Profile locale={locale} card={card} file={file}/>:card.can_open&&<p role="alert">{t[26]}</p>}
 {card.can_open&&!card.own&&ctx.role==="executive_management"&&<Link className="block rounded-xl border bg-white p-4 font-semibold text-blue-900" href={"/"+locale+"/dashboard/decisions?badge="+card.badge}>{locale==="fr"?"Attribuer une décision":locale==="en"?"Assign a decision":"Asignar una decisión"} →</Link>}
 {(card.can_open||card.area.startsWith("level"))&&<Link className="block rounded-xl border bg-white p-4 font-semibold text-blue-900" href={"/"+locale+"/dashboard/office?badge="+card.badge}>{locale==="fr"?"Préparer un document":locale==="en"?"Prepare a document":"Preparar un documento"} →</Link>}
 {card.can_renew&&card.ends&&<Renewal locale={locale} badge={card.badge} current={card.ends}/>}
 {card.can_open&&<Evidence locale={locale} badge={card.badge} own={card.own}/>}</div></div>:<p role="alert">{t[6]}</p>:
 <>
 {dg&&<Catalog locale={locale} names={t.slice(18,25)}/>}
 <form className="flex flex-wrap items-end gap-3"><label className="min-w-0 flex-1 basis-60">{t[3]}<input className="block min-h-11 w-full rounded-xl border bg-white px-3" name="q" maxLength={80} defaultValue={query}/></label><button className="min-h-11 rounded-xl bg-[#07366d] px-5 text-white">{t[4]}</button></form>
 <h2 className="text-xl font-bold">{t[25]}</h2><p>{visible.length?t[2]:t[5]}</p>
 {Array.from(tree(visible),([country,units])=><details open key={country} className="rounded-2xl border bg-white p-4">
 <summary className="cursor-pointer py-2 text-xl font-bold text-blue-900">{country}</summary>
 {Array.from(units,([unit,people])=><details open key={unit} className="ml-1 border-l-2 border-blue-200 pl-3">
 <summary className="cursor-pointer py-3 font-semibold">{people[0].territory||area(unit)} · {people.length}</summary>
 <div className="grid grid-cols-1 gap-2 pb-3 sm:grid-cols-2">{people.map(r=><Link prefetch={false} key={r.badge} href={root+"?badge="+r.badge} className="min-w-0 rounded-xl border p-4 hover:border-blue-600">
 <p className="text-sm text-blue-900">{area(r.area)} · {r.position_code}</p><strong>{r.full_name||r.title_fr}</strong><p className="font-mono text-sm">{r.serial}</p>
 {status(r.ends,now)==="soon"&&<p className="font-semibold text-amber-900">{t[11]}</p>}<p className="mt-2 text-sm text-blue-900 underline">{t[14]} →</p></Link>)}</div></details>)}</details>)}
 <nav className="flex gap-4 underline">{page>1&&<Link href={link(page-1)}>← {t[16]}</Link>}{rows.length>50&&page<9999&&<Link href={link(page+1)}>{t[17]} →</Link>}</nav></>}
 </div></main>
}
