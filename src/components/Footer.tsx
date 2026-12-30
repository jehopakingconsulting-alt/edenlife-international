import {useLocale,useTranslations} from "next-intl";
import Image from "next/image";
import {Mail,MapPin,Phone,ArrowUpRight} from "lucide-react";
import {localeOf} from "@/lib/portal/access";
import {SocialLinks} from "./SocialLinks";

const labels={
 fr:["Découvrir","Participer","Actualités","Médiathèque","Devenir membre","Devenir ambassadeur","Nous contacter","Faire un don","Connexion","Revoir nos actions en vidéo","Les icônes grisées attendent la confirmation des comptes officiels."],
 en:["Explore","Get involved","News","Media library","Become a member","Become an ambassador","Contact us","Donate","Sign in","Watch our work in action","Grey icons indicate profiles awaiting confirmation."],
 es:["Explorar","Participar","Noticias","Mediateca","Ser miembro","Ser embajador","Contáctenos","Donar","Iniciar sesión","Vea nuestras acciones en vídeo","Los iconos grises indican perfiles por confirmar."]
};
export function Footer(){
 const l=localeOf(useLocale()),f=useTranslations("footer"),nav=useTranslations("nav"),t=labels[l];
 const groups=[
  [[nav("home"),""],[nav("about"),"#mission"],[nav("projects"),"/projects"],[t[2],"/blog"],[t[3],"/media"],[nav("events"),"/events"]],
  [[t[4],"/register"],[t[5],"/ambassadors"],[t[6],"/contact"],[t[7],"/donate"],[t[8],"/login"]]
 ];
 const heading="mb-4 text-xs font-extrabold uppercase tracking-[.14em] text-sky-300";
 return <footer id="footer" className="border-t-4 border-sky-400 bg-[#061f40] text-sm text-slate-200">
 <div className="mx-auto max-w-7xl px-5 pb-24 pt-12 md:px-8">
 <div className="grid gap-9 lg:grid-cols-[1.25fr_1.7fr_1.2fr]">
 <div><a href={"/"+l} className="inline-block rounded-xl bg-white px-4 py-2">
 <Image src="/logo-edenlife.png" alt="EDENLIFE International" width={176} height={76} className="h-16 w-auto"/></a>
 <p className="my-3 font-bold text-sky-300">{f("slogan")}</p>
 <p className="max-w-sm leading-6">{f("description")}</p></div>
 <div className="grid grid-cols-2 gap-4">{groups.map((links,i)=><nav aria-label={t[i]} key={t[i]}>
 <h2 className={heading}>{t[i]}</h2>
 <ul>{links.map(([label,path])=><li key={path}><a className="inline-block py-2 hover:text-sky-300 hover:underline" href={`/${l}${path}`}>{label}</a></li>)}</ul></nav>)}</div>
 <div><h2 className={heading}>{f("contact_us")}</h2>
 <address className="space-y-3 not-italic leading-6 [&_a:hover]:underline [&_svg]:mt-1 [&_svg]:shrink-0 [&_svg]:text-sky-300">
 <p className="flex gap-3"><MapPin size={17}/>{f("address")}</p>
 {["970-6528","949-7884"].map(n=><a key={n} href={"tel:+1514"+n.replace("-","")} className="flex gap-3"><Phone size={17}/>+1 514-{n}</a>)}
 <a className="flex gap-3 break-all" href="mailto:contact@edenlifeintl.org"><Mail size={17}/>contact@edenlifeintl.org</a>
 </address></div></div>
 <div className="my-8 flex flex-wrap items-center justify-between gap-5 border-y border-white/20 py-7">
 <div><h2 className={heading}>{f("follow_us")}</h2><SocialLinks locale={l}/>
 <p className="mt-3 text-xs leading-5 text-slate-300">{t[10]}</p></div>
 <a className="inline-flex items-center gap-2 font-bold text-sky-200 hover:underline" href={`/${l}#media`}>{t[9]}<ArrowUpRight size={17}/></a>
 </div>
 <p className="text-xs leading-5 text-slate-300">© {new Date().getFullYear()} EDENLIFE International. {f("rights")}</p>
 </div></footer>
}
