import {notifyDecision} from "@/lib/edenMail";
import {redirect,notFound} from "next/navigation";
import {revalidatePath} from "next/cache";
import {getPortalContext} from "@/lib/portal/server";
import {localeOf} from "@/lib/portal/access";
export const dynamic="force-dynamic";
export const metadata={robots:{index:false,follow:false}};
const copy={
 fr:["Demandes d’adhésion","Aucune demande en attente.","Valider","Refuser","Décision enregistrée.","Décision non enregistrée. Vérifiez votre mandat et l’état de la demande.","Je confirme avoir examiné cette demande."],
 en:["Membership requests","No pending requests.","Approve","Decline","Decision saved.","Decision not saved. Check your mandate and the request status.","I have reviewed this application."],
 es:["Solicitudes de afiliación","No hay solicitudes pendientes.","Aprobar","Rechazar","Decisión registrada.","No se pudo guardar. Revise su mandato y el estado de la solicitud.","Confirmo que revisé la solicitud."]
};
type Entry={id:string;name:string;email:string;city:string;department:string;date:string};
export default async function Review({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<{result?:string}>}){
 const l=localeOf((await params).locale),t=copy[l],ctx=await getPortalContext();
 if(ctx.state==="visitor")redirect("/"+l+"/login");
 if(ctx.state==="mfa")redirect("/"+l+"/security");
 if(ctx.state!=="allowed")notFound();
 const {data,error}=await ctx.supabase.rpc("dc11_review");
 if(error||!data)notFound();
 const result=(await searchParams).result;
 async function decide(form:FormData){
  "use server";
  const current=await getPortalContext();
  if(current.state!=="allowed"||form.get("reviewed")!=="on")notFound();
  const answer=await current.supabase.rpc("dc11_review",{p_id:form.get("id"),p_decision:form.get("decision")});
  if(answer.data?.saved&&answer.data.email){
   await notifyDecision(answer.data.email,answer.data.locale,form.get("decision")==="approved");
  }
  const path="/"+l+"/dashboard/adhesions";
  revalidatePath(path);
  redirect(path+"?result="+(answer.data?.saved?"ok":"error"));
 }
 return <section className="mx-auto max-w-3xl space-y-6 px-5 py-12">
 <h1 className="text-3xl font-bold text-blue-950">{t[0]}</h1><p>{data.units.join(" · ")}</p>
 {result&&<p role="status">{t[result==="ok"?4:5]}</p>}
 {!data.requests.length&&<p>{t[1]}</p>}
 {data.requests.map((a:Entry)=><form action={decide} key={a.id} className="space-y-4 rounded-2xl border p-5 [overflow-wrap:anywhere]">
 <input type="hidden" name="id" value={a.id}/>
 <p>{a.department} · {a.city} · {new Date(a.date).toLocaleDateString(l)}</p>
 <h2 className="text-xl font-bold">{a.name}</h2><p>{a.email}</p>
 <label className="block"><input required type="checkbox" name="reviewed"/> {t[6]}</label>
 <div className="flex flex-wrap gap-3">
 <button name="decision" value="approved" className="rounded-xl bg-blue-800 px-6 py-3 text-white">{t[2]}</button>
 <button name="decision" value="declined" className="rounded-xl border border-red-700 px-6 py-3 text-red-800">{t[3]}</button>
 </div></form>)}
 </section>
}
