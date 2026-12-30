import Image from "next/image";
import type {Locale} from "@/lib/portal/access";
const copy={
 fr:["Qui sommes-nous ?","Fondée au Canada en 2009, EDENLIFE International accompagne les communautés dans l’éducation, la santé, la formation professionnelle et le développement économique et culturel.","Notre vision","Nous voulons que chacun puisse apprendre, travailler et entreprendre dans sa communauté. Nos programmes s’appuient sur les talents locaux et l’entraide.","Agrandir l’affiche","Affiches institutionnelles en français. Les chiffres sont ceux déclarés dans ces documents.","Coordonnées actuelles"],
 en:["Who we are","Founded in Canada in 2009, EDENLIFE International supports communities through education, health, vocational training and economic and cultural development.","Our vision","We want everyone to be able to learn, work and start a business in their community. Our programs build on local talent and mutual support.","View full poster","French institutional posters. Figures are those reported in the documents.","Current contact details"],
 es:["¿Quiénes somos?","Fundada en Canadá en 2009, EDENLIFE International apoya a las comunidades en educación, salud, formación profesional y desarrollo económico y cultural.","Nuestra visión","Queremos que cada persona pueda aprender, trabajar y emprender en su comunidad. Nuestros programas se apoyan en el talento local y la solidaridad.","Ampliar el cartel","Carteles institucionales en francés. Las cifras son las declaradas en los documentos.","Contacto actual"]
};
export default function IdentityPosters({locale}:{locale:Locale}){
 const t=copy[locale];
 return <section id="identite" aria-label={t[0]} className="mx-auto max-w-7xl scroll-mt-24 px-6 pb-14">
 <div className="grid gap-6 md:grid-cols-2">{["identite","vision"].map((key,i)=>
 <a key={key} href={"/eli/"+key+".webp"} target="_blank" rel="noopener noreferrer" className="group flex flex-col overflow-hidden rounded-2xl border border-sky-100 bg-sky-50 text-[#082e5b] hover:shadow-lg">
 <div className="flex-1 p-6"><h2 className="text-2xl font-bold">{t[2*i]}</h2><p className="mt-2 leading-7">{t[2*i+1]}</p></div>
 <Image src={"/eli/"+key+".webp"} width={1600} height={1236} unoptimized loading="lazy" className="w-full" alt={t[2*i]+" · FR"}/>
 <span className="p-4 text-center text-sm font-bold text-blue-800 group-hover:underline">{t[4]} ↗</span></a>)}</div>
 <p className="mt-4 text-sm text-slate-600">{t[5]} <a href={"/"+locale+"/contact"} className="font-semibold underline">{t[6]}</a></p></section>
}
