import GlobalHomeV2 from "@/components/GlobalHomeV2";
import NewsFeed,{CommunityButton} from "@/components/NewsFeed";
import {localeOf} from "@/lib/portal/access";
export const dynamic="force-dynamic";
export default async function HomePage({params}:{params:Promise<{locale:string}>}){
 const locale=localeOf((await params).locale);
 return <GlobalHomeV2 news={<NewsFeed locale={locale}/>} activity={<CommunityButton locale={locale}/>}/>;
}
