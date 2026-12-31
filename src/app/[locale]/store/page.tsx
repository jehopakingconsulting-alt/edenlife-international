import Store from "./Store";
import {localeOf} from "@/lib/portal/access";
export const metadata={title:"ELI STORE | EDENLIFE International"};
export default async function Page({params}:{params:Promise<{locale:string}>}){
 return <Store locale={localeOf((await params).locale)}/>;
}
