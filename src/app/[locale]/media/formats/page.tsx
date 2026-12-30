import {notFound} from "next/navigation";
import {identityPreview} from "@/lib/portal/dc08m";
import {localeOf} from "@/lib/portal/access";
export const dynamic="force-dynamic";
export const metadata={robots:{index:false,follow:false}};
export default async function Formats({params}:{params:Promise<{locale:string}>}){
 if(!identityPreview())notFound();
 const l=localeOf((await params).locale);
 return <section className="mx-auto max-w-5xl p-4"><h1>EDENLIFE GLOBAL MEDIA · Preview</h1>
 {[320,390,768,1024].map(w=><div key={w} className="my-6 overflow-auto"><h2>{w} px</h2>
 <iframe title={w+" px"} src={`/${l}/media`} width={w} height={700} style={{minWidth:w}} className="border-0"/></div>)}</section>
}
