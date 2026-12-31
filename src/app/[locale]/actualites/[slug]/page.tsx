import {pastoral,slugs,art} from "@/components/Pastoral";
import {localeOf} from "@/lib/portal/access";
import {notFound} from "next/navigation";
import Image from "next/image";
type Props={params:Promise<{locale:string;slug:string}>};
async function story({params}:Props){
 const {locale,slug}=await params,l=localeOf(locale),i=slugs.indexOf(slug);
 if(i<0)notFound();
 return {l,i,a:pastoral[l][i]};
}
export async function generateMetadata(p:Props){
 const {a}=await story(p);
 return {title:a[1],description:a[2]};
}
export default async function Page(p:Props){
 const {l,i,a}=await story(p);
 const labels={fr:["Actualités","Découvrir Collabo Pasteurs","Poser une question"],en:["News","Explore Collabo Pastors","Ask a question"],es:["Noticias","Conocer Pastores Colaboradores","Enviar una pregunta"]}[l];
 return <article className="mx-auto max-w-4xl px-6 py-16 text-[#062e58]">
 <a href={'/'+l+'/actualites'} className="font-bold underline">← {labels[0]}</a>
 <p className="mt-10 font-bold uppercase tracking-wider text-blue-800">{a[0]}</p>
 <h1 className="my-5 text-3xl font-extrabold tracking-tight sm:text-5xl">{a[1]}</h1>
 <p className="mb-7 text-xl leading-relaxed">{a[2]}</p>
 <Image unoptimized src={art[i]} width={i?600:1024} height={i?600:576} alt={a[3]} className={"mx-auto rounded-2xl "+(i?"sm:float-right sm:ml-7 sm:mb-5 sm:w-2/5":"w-full")}/>
 {a.slice(4).map((s,n)=>n===1||n===3?<h2 key={n} className="mt-8 text-2xl font-bold">{s}</h2>:<p key={n} className={"mt-5 text-lg leading-8 "+(n===5?"clear-both rounded-xl bg-sky-50 p-5":"")}>{s}</p>)}
 <a href={'/'+l+(i?'/contact':'/collabo-pasteurs')} className="mt-7 inline-block rounded-full bg-[#0963a8] px-6 py-3 font-bold text-white">{labels[i+1]} →</a>
 </article>
}
