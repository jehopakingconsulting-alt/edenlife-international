import {useLocale,useTranslations} from "next-intl";
import {Directory,ServiceEmail} from "./ServiceEmails";
import {resources} from "@/lib/resources";
import Newsletter from "./Newsletter";
import Image from "next/image";
import {LanguageSwitcher} from "./LanguageSwitcher";
import {ArrowUpRight,Globe2} from "lucide-react";
import {localeOf} from "@/lib/portal/access";
import {SocialLinks} from "./SocialLinks";

import {institution,paths} from "./InstitutionNav";
const labels={
 fr:["Découvrir","Participer","Actualités","Médiathèque","Devenir membre","Devenir ambassadeur","Nous contacter","Faire un don","Connexion","Revoir nos actions en vidéo"],
 en:["Explore","Get involved","News","Media library","Become a member","Become an ambassador","Contact us","Donate","Sign in","Watch our work in action"],
 es:["Explorar","Participar","Noticias","Mediateca","Ser miembro","Ser embajador","Contáctenos","Donar","Iniciar sesión","Vea nuestras acciones en vídeo"]
};
export function Footer(){
 const l=localeOf(useLocale()),f=useTranslations("footer"),nav=useTranslations("nav"),t=labels[l];
 const r=resources[l];
 const more=[["Blog","/blog"],["FAQ","/faq"],[r.legal,"/legal"]];
 const groups=[
  [[nav("home"),""],[nav("projects"),"/projects"],[t[2],"/actualites"],[t[3],"/media"],[nav("events"),"/events"],[{fr:"Archives",en:"Archives",es:"Archivos"}[l],"/#archives"]],
  [["ELI STORE","/store"],[t[4],"/register"],[t[5],"/ambassadors"],[{fr:"Espace partenaires",en:"Partner hub",es:"Espacio de socios"}[l],"/partenaires"],[t[7],"/donate"],[t[8],"/login"]]
 ];
 const heading="mb-4 text-xs font-extrabold uppercase tracking-[.14em] text-sky-300";
 return <><ServiceEmail locale={l}/><footer id="footer" className="border-t-4 border-sky-400 bg-[#061f40] text-sm text-slate-200">
 <div className="mx-auto max-w-7xl px-5 pb-24 pt-12 md:px-8">
 <Newsletter locale={l}/>
 <div className="grid gap-9 lg:grid-cols-[1.35fr_3fr]">
 <div><a href={"/"+l} className="inline-block rounded-xl bg-white px-4 py-2">
 <Image src="/logo-edenlife.png" alt="EDENLIFE International" width={158} height={64} className="h-16 w-auto"/></a>
 <p className="my-3 font-bold text-sky-300">{f("slogan")}</p>
 <p className="max-w-sm leading-6">{f("description")}</p><a className="mt-2 inline-block py-2 font-bold text-sky-200 hover:underline" href={"/"+l+"/contact"}>{t[6]} →</a></div>
 <div className="grid sm:grid-cols-3 gap-5">{groups.map((links,i)=><nav aria-label={t[i]} key={t[i]}>
 <h2 className={heading}>{t[i]}</h2>
 <ul>{links.map(([label,path])=><li key={path}><a className="inline-block py-2 hover:text-sky-300 hover:underline" href={`/${l}${path}`}>{label}</a></li>)}</ul></nav>)}
 <nav aria-label={institution[l][0]}><h2 className={heading}>{institution[l][0]}</h2>
 {paths.map((path,i)=><a key={path} href={"/"+l+path} className="block py-2 hover:text-sky-300 hover:underline">{institution[l][i+1]}</a>)}
 {more.map(([label,path])=><a key={path} href={"/"+l+path} className="block py-2 hover:text-sky-300 hover:underline">{label}</a>)}
 </nav></div></div>
 <Directory locale={l}/>
 <div className="my-8 flex flex-wrap items-center justify-between gap-5 border-y border-white/20 py-7">
 <div><h2 className={heading}>{f("follow_us")}</h2><SocialLinks/>
 </div>
 <a className="inline-flex items-center gap-2 font-bold text-sky-200 hover:underline" href={`/${l}#media`}>{t[9]}<ArrowUpRight size={17}/></a>
 </div>
 <div className="flex flex-wrap items-center justify-between gap-5">
 <p className="text-xs leading-5 text-slate-300">© {new Date().getFullYear()} EDENLIFE International. {f("rights")}</p>
 <div className="ml-auto flex items-center gap-3 pr-28 min-[1500px]:pr-0">
 <span className="hidden items-center gap-2 font-semibold text-sky-200 min-[420px]:inline-flex"><Globe2 aria-hidden size={17}/>{{fr:"Langue",en:"Language",es:"Idioma"}[l]}</span>
 <div className="rounded-full bg-white [&_button]:min-h-11 [&_button]:min-w-11 [&_button]:font-bold [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-offset-2 [&_button:focus-visible]:outline-sky-400"><LanguageSwitcher footer/></div>
 </div></div>
 </div></footer></>
}
