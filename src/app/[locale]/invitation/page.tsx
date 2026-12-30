import {notFound} from "next/navigation";
import {identityPreview} from "@/lib/portal/dc08m";
import {localeOf} from "@/lib/portal/access";
import Invitation from "@/components/Invitation";
export const dynamic="force-dynamic";
export const metadata={robots:{index:false,follow:false},referrer:"no-referrer" as const};
export default async function Page({params}:{params:Promise<{locale:string}>}){
 if(!identityPreview())notFound();
 return <Invitation locale={localeOf((await params).locale)}/>;
}
