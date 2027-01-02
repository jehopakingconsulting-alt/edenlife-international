import Image from "next/image";
import { localeOf } from "@/lib/portal/access";
import { wishes } from "@/components/NewYear2027";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const t = wishes[localeOf((await params).locale)];
  return { title: t.title, description: t.intro };
}

export default async function Page({ params }: Props) {
  const l = localeOf((await params).locale);
  const t = wishes[l];
  const image = `/eli/2027-${l}.webp`;
  return <article lang={l} className="mx-auto max-w-6xl px-5 py-10 text-[#062e58] sm:px-8">
    <a href={`/${l}/actualites`} className="font-bold underline underline-offset-4">← {t.back}</a>
    <div className={l==="fr"?"mx-auto mt-8 grid max-w-4xl gap-7":"mt-8 grid items-start gap-8 lg:grid-cols-2"}>
      <header>
        <p className="text-sm font-bold text-[#0963a8]">{t.tag} · <time dateTime="2027-01-01">{new Date("2027-01-01T12:00:00Z").toLocaleDateString(l,{dateStyle:"long",timeZone:"America/Toronto"})}</time></p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">{t.title}</h1>
        <p className="mt-5 text-xl leading-8">{t.intro}</p>
      </header>
      <a href={image} className={l==="fr"?"block":"block lg:col-start-2 lg:row-start-1 lg:row-span-2"}>
        <Image unoptimized src={image} width={l==="fr"?1774:1254} height={l==="fr"?887:1254} alt={t.alt} className="h-auto w-full shadow-lg"/>
      </a>
      <div className="space-y-4 text-lg leading-8 text-slate-800">
        {t.paragraphs.map(p=><p key={p}>{p}</p>)}
        <p className="border-l-4 border-amber-400 pl-4 text-base leading-6 text-[#062e58]"><strong>Jean Herbith PIERRE</strong><br/>{t.role}<br/>EDENLIFE International</p>
      </div>
    </div>
  </article>;
}
