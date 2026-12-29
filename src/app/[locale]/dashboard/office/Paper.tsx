import QRCode from "@/lib/vendor/QRCode";
import {labels,kinds,states,verification,type DocumentRow} from "@/lib/portal/dc08o";
function Seal({url,label}:{url:string;label:string}){
 const q=new QRCode(0,0);q.addData(url);q.make();const n=q.getModuleCount();let path="";
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))path+="M"+(x+4)+" "+(y+4)+"h1v1h-1z";
 return <a href={url} className="block w-36 text-center text-xs"><svg role="img" aria-label={label} viewBox={"0 0 "+(n+8)+" "+(n+8)} shapeRendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d={path} fill="black"/></svg>{label}</a>
}
export function stamp(s:string){return new Date(s).toISOString().slice(0,16).replace("T"," ")+" UTC"}
export default function Paper({d}:{d:DocumentRow}){
 const t=labels[d.lang],i=kinds.indexOf(d.kind),url=verification(d);
 return <article lang={d.lang} className="rounded-2xl border border-t-8 border-t-[#07366d] bg-white p-5 text-slate-900 sm:p-10 print:border-0 print:p-0">
 <div className="flex flex-wrap justify-between gap-3 border-b pb-4 font-bold text-[#07366d]"><span>EDENLIFE INTERNATIONAL</span><span>{d.reference||t.unsigned} · V{d.version}</span></div>
 <p className="my-4 font-bold text-amber-900">{t.preview} · {t.states[states.indexOf(d.state)]}{!d.rights.includes("active")&&" · "+t.inactive}</p>
 <h2 className="mb-5 text-3xl font-bold">{t.names[i]}</h2>
 <p className="text-lg">{t.intro[i]} <strong>{d.holder}</strong>.</p>
 <p>{d.post} · {d.serial}</p><p>{d.area} · {t.since} {d.since_date}</p>
 <h3 className="my-5 border-l-4 border-amber-500 pl-3 text-lg font-bold">{d.subject}</h3>
 {(d.event_at||d.place)&&<p className="mb-3 font-semibold">{[d.event_at&&stamp(d.event_at),d.place].filter(Boolean).join(" · ")}</p>}
 <div className="whitespace-pre-wrap leading-7">{d.body}</div>
 <footer className="mt-8 flex break-inside-avoid flex-wrap items-center justify-between gap-4 border-t pt-4">
 <div><strong>{d.signed_at?t.signed:t.unsigned}</strong><p>{d.signer_name}</p><p>{d.signed_at&&stamp(d.signed_at)}</p><p className="text-sm">{t.preview}</p></div>
 {url&&<Seal url={url} label={t.verify}/>}</footer></article>
}
