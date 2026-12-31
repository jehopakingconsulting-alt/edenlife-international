import {marathon} from "@/components/Marathon";
import {localeOf} from "@/lib/portal/access";
type Props={params:Promise<{locale:string}>};
export async function generateMetadata({params}:Props){
 const t=marathon[localeOf((await params).locale)];
 return {title:t[1],description:t[2]};
}
export default async function Marathon({params}:Props){
 const l=localeOf((await params).locale),t=marathon[l];
 return <article className="mx-auto max-w-4xl space-y-6 px-5 py-12 text-lg leading-8 text-[#062e58]">
 <a className="font-bold underline" href={"/"+l+"/actualites"}>← {({fr:"Actualités",en:"News",es:"Noticias"})[l]}</a>
 <header className="rounded-3xl bg-[#072f5b] p-6 text-white sm:p-10"><p className="text-sm font-bold uppercase tracking-widest text-amber-300">{t[0]}</p>
 <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-5xl">{t[1]}</h1></header>
 <p className="font-bold">{t[4]}</p><p>{t[5]}</p><p>{t[6]}</p>
 <h2 className="text-2xl font-bold">{t[7]}</h2>
 <dl className="grid grid-cols-2 gap-3">{[25,50].map((n,i)=><div className="rounded-xl bg-sky-50 p-4" key={n}><dt>{t[8+i]}</dt><dd className="text-3xl font-extrabold">{l==="en"?"$"+n:n+" $"}</dd></div>)}</dl>
 <section className="rounded-xl border-l-4 border-amber-400 bg-amber-50 p-5"><h2 className="text-xl font-bold">{t[10]}</h2><p>{t[11]}</p>
 <dl>{[12,14].map(n=><div key={n} className="mt-4"><dt className="font-bold">{t[n]}</dt><dd>{t[n+1]}</dd></div>)}</dl></section>
 <p>{t[16]}</p><p>{t[17]}</p><p><strong>Jean Herbith PIERRE</strong><br/>{t[18]} · EDENLIFE International</p>
 <a className="inline-block font-semibold text-blue-800 underline" href={"/"+l+"/contact"}>{t[19]}</a>
 <figure><figcaption className="mb-3 font-bold">{t[20]}</figcaption><video controls playsInline preload="none" className="aspect-video w-full rounded-2xl bg-black" poster="/eli/message.webp" src="/eli/message.mp4" aria-label={t[20]}/></figure>
 </article>
}
