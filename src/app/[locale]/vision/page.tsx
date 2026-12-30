import {Institution} from "@/components/Institution";
import {institution} from "@/components/InstitutionNav";
import {localeOf} from "@/lib/portal/access";
type Props={params:Promise<{locale:string}>};
export async function generateMetadata({params}:Props){
 return {title:institution[localeOf((await params).locale)][2]+" | EDENLIFE International"};
}
export default async function Page({params}:Props){
 return <Institution locale={localeOf((await params).locale)} index={1}/>;
}
