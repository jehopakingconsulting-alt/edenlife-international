import NewsFeed from "@/components/NewsFeed";
import {localeOf} from "@/lib/portal/access";
export const dynamic="force-dynamic";
export default async function Page({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<{page?:string}>}){
 return <NewsFeed locale={localeOf((await params).locale)} page={Number((await searchParams).page??1)} full/>;
}
