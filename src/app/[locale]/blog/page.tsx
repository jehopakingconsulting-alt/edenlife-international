import {essays,headings} from "@/lib/editorial";
import {localeOf} from "@/lib/portal/access";
import {ArrowRight,Globe2} from "lucide-react";
import {redirect} from "next/navigation";
type Props={params:Promise<{locale:string}>;searchParams:Promise<{page?:string}>};
export async function generateMetadata({params}:Props){
 const [name,description]=headings[localeOf((await params).locale)];
 return {title:name+" | Blog EDENLIFE",description};
}
export default async function Blog({params,searchParams}:Props){
 const l=localeOf((await params).locale),t=headings[l],page=(await searchParams).page;
 if(page&&/^\d+$/.test(page))redirect("/"+l+"/actualites?page="+page);
 return <article className="mx-auto max-w-6xl px-5 py-12 text-[#062e58] sm:py-16">
 <p className="text-xs font-black uppercase tracking-[.2em] text-blue-700">Blog · EDENLIFE International</p>
 <h1 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-6xl">{t[0]}</h1>
 <p className="mb-9 mt-4 max-w-2xl text-lg text-slate-600">{t[1]}</p>
 <div className="grid gap-6 md:grid-cols-2">
 {essays.map(({slug,...versions},i)=>{
 const [topic,title,lead]=versions[l];
 return <a key={slug} href={"/"+l+"/blog/"+slug} className={"group relative isolate flex flex-col overflow-hidden rounded-3xl p-7 transition-shadow hover:shadow-lg focus-visible:outline-4 focus-visible:outline-blue-500 sm:p-10 "+(i===0?"bg-linear-to-br from-[#052345] to-[#0969a6] text-white md:col-span-2 md:pr-[28%]":i%2?"bg-sky-50":"bg-amber-50")}>
 {i===0&&<Globe2 aria-hidden strokeWidth={0.6} className="absolute -right-20 -bottom-14 -z-10 size-96 -rotate-12 text-sky-200/20"/>}
 <span className={"text-xs font-black uppercase tracking-widest "+(i?"text-blue-700":"text-amber-300")}>{!i&&t[6]+" · "}{topic}</span>
 <h2 className={"mt-4 font-bold tracking-tight "+(i?"text-2xl":"text-3xl sm:text-4xl")}>{title}</h2>
 <p className="my-5 leading-7">{lead}</p>
 <span className="mt-auto inline-flex items-center gap-2 font-bold group-hover:underline">{t[2]}<ArrowRight size={18}/></span></a>
 })}
 </div><a className="mt-9 inline-block font-bold underline" href={"/"+l+"/contact"}>{t[5]}</a></article>
}
