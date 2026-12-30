import GlobalHomeV2 from "@/components/GlobalHomeV2";
import NewsFeed from "@/components/NewsFeed";
import {localeOf} from "@/lib/portal/access";
export const dynamic="force-dynamic";
export default async function HomePage({params}:{params:Promise<{locale:string}>}){
 return <GlobalHomeV2 news={<NewsFeed locale={localeOf((await params).locale)}/>}/>;
}
