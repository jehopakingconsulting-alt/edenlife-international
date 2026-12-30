import CountryPicker from "@/components/CountryPicker";
import { saveProfile, saveReportDraft } from "@/lib/portal/actions";
import type { Locale } from "@/lib/portal/access";
const labels={
 fr:{profile:"Mon profil",first:"Prénom",last:"Nom",phone:"Téléphone",city:"Ville",country:"Pays",save:"Enregistrer",draft:"Créer un rapport brouillon",project:"Projet affecté",title:"Titre",body:"Contenu du rapport",saved:"Enregistrement réussi.",error:"Enregistrement impossible. Vérifiez les champs et vos autorisations."},
 en:{profile:"My profile",first:"First name",last:"Last name",phone:"Phone",city:"City",country:"Country",save:"Save",draft:"Create a draft report",project:"Assigned project",title:"Title",body:"Report content",saved:"Saved successfully.",error:"Unable to save. Check the fields and your permissions."},
 es:{profile:"Mi perfil",first:"Nombre",last:"Apellido",phone:"Teléfono",city:"Ciudad",country:"País",save:"Guardar",draft:"Crear un borrador de informe",project:"Proyecto asignado",title:"Título",body:"Contenido del informe",saved:"Guardado correctamente.",error:"No se pudo guardar. Verifique los campos y sus permisos."},
} as const;
const inputClass="mt-1 min-w-0 w-full rounded-lg border border-slate-300 p-2.5 text-sm font-normal";
function Feedback({locale,status}:{locale:Locale;status?:string}){
 const t=labels[locale];
 return status==="saved"?<p role="status" className="text-sm text-green-700">{t.saved}</p>:status==="error"?<p role="alert" className="text-sm text-red-700">{t.error}</p>:null;
}
export function ProfileForm({locale,profile,status}:{locale:Locale;profile:{firstName:string;lastName:string;phone:string;city:string;country:string};status?:string}){
 const t=labels[locale];
 const fields=[["first_name",t.first,profile.firstName,80,true],["last_name",t.last,profile.lastName,80,true],["phone",t.phone,profile.phone,40,false],["city",t.city,profile.city,100,false],["country",t.country,profile.country,100,false]] as const;
 return <article className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
  <h2 className="mb-4 text-xl font-bold">{t.profile}</h2>
  <Feedback locale={locale} status={status}/>
  <form action={saveProfile.bind(null,locale)} className="mt-4 space-y-4">
    <div className="grid gap-4 sm:grid-cols-2">{fields.map(([key,label,value,limit,required])=>key==="country"?<label key={key} className="block text-sm font-semibold">{label}<CountryPicker locale={locale} initial={value}/></label>:<label key={key} className="block text-sm font-semibold">{label}<input name={key} defaultValue={value} maxLength={limit} required={required} className={inputClass}/></label>)}</div>
    <button type="submit" className="min-h-11 w-full sm:w-auto rounded-lg bg-blue-700 px-5 py-2.5 font-semibold text-white">{t.save}</button>
  </form>
 </article>;
}
export function DraftForm({locale,projects,status}:{locale:Locale;projects:{id:string;title:string}[];status?:string}){
 const t=labels[locale];
 return <article className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
  <h2 className="mb-4 text-xl font-bold">{t.draft}</h2>
  <Feedback locale={locale} status={status}/>
  <form action={saveReportDraft.bind(null,locale)} className="mt-4 space-y-4">
    <label className="block text-sm font-semibold">{t.project}<select name="project_id" required className={inputClass}>{projects.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label>
    <label className="block text-sm font-semibold">{t.title}<input name="title" required maxLength={160} className={inputClass}/></label>
    <label className="block text-sm font-semibold">{t.body}<textarea name="body" required maxLength={10000} rows={5} className={inputClass}/></label>
    <button type="submit" className="min-h-11 w-full sm:w-auto rounded-lg bg-blue-700 px-5 py-2.5 font-semibold text-white">{t.save}</button>
  </form>
 </article>;
}
