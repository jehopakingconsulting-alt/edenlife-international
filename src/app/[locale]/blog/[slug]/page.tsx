import {essays,headings} from "@/lib/editorial";
import {localeOf} from "@/lib/portal/access";
import {slugs} from "@/components/Pastoral";
import {notFound,redirect} from "next/navigation";
type Props={params:Promise<{locale:string;slug:string}>};
async function article({params}:Props){
 const {locale,slug}=await params,l=localeOf(locale);
 if(slugs.includes(slug))redirect("/"+l+"/actualites/"+slug);
 const item=essays.find(e=>e.slug===slug);
 if(!item)notFound();
 return {l,slug,copy:item[l]};
}
export async function generateMetadata(p:Props){
 const {copy}=await article(p);
 return {title:copy[1]+" | EDENLIFE",description:copy[2]};
}
export default async function Page(p:Props){
 const {l,slug,copy:[topic,title,lead,first,heading,second,closing,...sections]}=await article(p),t=headings[l],root="/"+l+"/blog";
 return <article className="mx-auto max-w-3xl px-5 py-14 text-[#062e58]">
 <a className="font-bold text-blue-700 hover:underline" href={root}>← {t[3]}</a>
 <p className="mt-12 text-sm font-bold uppercase tracking-widest text-blue-700">{t[0]} · {topic}</p>
 <h1 className="my-6 text-4xl font-black tracking-tight sm:text-5xl">{title}</h1>
 <p className="mb-9 border-l-4 border-amber-400 pl-5 text-xl leading-8">{lead}</p>
 <div className="space-y-6 text-lg leading-8 text-slate-700"><p>{first}</p><h2 className="text-2xl font-bold text-blue-950">{heading}</h2><p>{second}</p><p>{closing}</p>
 {sections.map(([heading,body])=><section key={heading} className="space-y-3">
   <h2 className="text-2xl font-bold text-blue-950">{heading}</h2>
   <p>{body}</p>
 </section>)}
 </div>
 <aside className="mt-10 rounded-2xl bg-sky-50 p-6"><h2 className="mb-2 font-bold">{t[4]}</h2>
 {essays.filter(a=>a.slug!==slug).map(a=><a key={a.slug} href={root+"/"+a.slug} className="block py-2 text-blue-800 underline">{a[l][1]} →</a>)}</aside>
 </article>
}
