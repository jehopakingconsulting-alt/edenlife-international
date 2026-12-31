import {notFound,redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {getPortalContext} from "@/lib/portal/server";
import {localeOf} from "@/lib/portal/access";
import {identityPreview} from "@/lib/portal/dc08m";
import {codes,names,type Basket} from "@/lib/store";
export const dynamic="force-dynamic";
export const metadata={robots:{index:false,follow:false}};
const labels={
 fr:["Demandes de prix","Aucune demande en attente.","Répondre par courriel","Marquer comme traitée","Demande classée.","Mise à jour impossible.","Service indisponible."],
 en:["Price requests","No pending requests.","Reply by email","Mark as handled","Request closed.","Update failed.","Service unavailable."],
 es:["Solicitudes de precios","No hay solicitudes pendientes.","Responder por correo","Marcar como atendida","Solicitud cerrada.","No se pudo actualizar.","Servicio no disponible."]
};
async function desk(){
 const ctx=await getPortalContext();
 if(!identityPreview()||ctx.state!=="allowed"||ctx.role!=="executive_management")notFound();
 return ctx.supabase;
}
type Row={id:string;created_at:string;name:string;email:string;locale:string;items:Basket};
export default async function StoreDesk({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<{result?:string}>}){
 const l=localeOf((await params).locale),t=labels[l],db=await desk();
 const {data,error}=await db.rpc("dc12_store_desk");
 if(error)return <p role="alert">{t[6]}</p>;
 if(!Array.isArray(data))notFound();
 const result=(await searchParams).result;
 async function close(form:FormData){
  "use server";
  const client=await desk(),path="/"+l+"/dashboard/store";
  const r=await client.rpc("dc12_store_desk",{p_complete:form.get("id")});
  revalidatePath(path);
  redirect(path+"?result="+(r.data?.saved?"ok":"error"));
 }
 return <section className="mx-auto max-w-3xl space-y-5 px-4 py-12 text-blue-950">
 <a href={"/"+l+"/dashboard/command"} className="underline">← EDENLIFE</a>
 <h1 className="text-3xl font-bold">ELI STORE · {t[0]}</h1>
 {result&&<p role="status">{t[result==="ok"?4:5]}</p>}
 {!data.length&&<p>{t[1]}</p>}
 {data.map((r:Row)=><article key={r.id} className="space-y-3 rounded-2xl border p-5 [overflow-wrap:anywhere]">
 <p>{new Date(r.created_at).toLocaleDateString(l)} · {r.locale.toUpperCase()}</p>
 <h2 className="font-bold">{r.name} · {r.email}</h2>
 <ul>{codes.map(c=>r.items[c]?<li key={c}>{names[l][c]} × {r.items[c]}</li>:null)}</ul>
 <form action={close} className="flex flex-wrap items-center gap-4"><input type="hidden" name="id" value={r.id}/>
 <a className="underline" href={"mailto:"+encodeURIComponent(r.email).replace("%40","@")+"?subject=ELI%20STORE"}>{t[2]}</a>
 <button className="rounded-xl bg-blue-900 px-4 py-3 text-white">{t[3]}</button></form></article>)}
 </section>
}
