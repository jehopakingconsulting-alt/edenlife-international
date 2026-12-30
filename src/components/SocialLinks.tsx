import type {Locale} from "@/lib/portal/access";

// Only add a profile after EDENLIFE confirms the destination.
const profiles = [
 ["Facebook","https://www.facebook.com/EdenlifeInternational/",<path key="f" d="M14 22v-9h3l.5-3.5H14V7c0-1.1.4-1.8 1.9-1.8H18V2.1C17.6 2 16.4 2 15.1 2 12 2 10 3.8 10 7v2.5H7V13h3v9z"/>],
 ["TikTok","",<path key="t" d="M13 2h3.4a5.8 5.8 0 0 0 5.3 5.5V11a9 9 0 0 1-5.3-1.8v6.3a6.6 6.6 0 1 1-7.7-6.6v3.6a3.1 3.1 0 1 0 4.3 3z"/>],
 ["Instagram","https://www.instagram.com/edenlifeinternational/",<g key="i"><g fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.3"/></g><circle cx="17.5" cy="6.5" r="1.25"/></g>],
 ["X","https://x.com/EdenlifeM9718",<path key="x" fillRule="evenodd" d="M2 3h6.4l4.9 6.5L19 3h2.5l-7 8L22 21h-6.4l-5.3-7-6.1 7H1.7l7.4-8.5zM5.5 4.8l11 14.4h2L7.5 4.8z"/>],
 ["LinkedIn","https://www.linkedin.com/in/edenlife-international-8ba20a94/",<path key="l" d="M3 8.5h4V21H3zM5 2a2.3 2.3 0 1 1 0 4.6A2.3 2.3 0 0 1 5 2zm5 6.5h3.8v1.7c.6-1.1 1.9-2 3.9-2 3.5 0 4.3 2.2 4.3 5.5V21h-4v-6.5c0-1.5-.2-2.9-2-2.9s-2.1 1.5-2.1 3V21H10z"/>],
 ["YouTube","https://www.youtube.com/@edenlifeglobalmedia",<path key="y" fillRule="evenodd" d="M12 4.5c-9.6 0-11 .1-11 7.5s1.4 7.5 11 7.5 11-.1 11-7.5-1.4-7.5-11-7.5zM10 8.5l6 3.5-6 3.5z"/>],
] as const;
export function SocialLinks({locale}:{locale:Locale}){
 const note={fr:"Lien à confirmer",en:"Link pending confirmation",es:"Enlace por confirmar"}[locale];
 return <div className="flex flex-wrap gap-2" data-social>
 {profiles.map(([name,url,shape])=>{
 const icon=<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">{shape}</svg>;
 const style="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-3 text-sm";
 return url?<a key={name} href={url} target="_blank" rel="noopener noreferrer" className={style+" border-sky-300 bg-white font-bold text-blue-950 hover:bg-sky-100 focus-visible:outline-2"}>{icon}{name} ↗</a>:
 <span key={name} aria-disabled="true" title={note} className={style+" border-white/25 text-slate-300"}>{icon}{name}<span className="sr-only">{note}</span></span>
 })}
 </div>
}
