import Image from "next/image";
import type {Post} from "@/lib/portal/dc08r";
export function AlbumView({p}:{p:Post}){
 if(!p.photos)return null;
 return <div className="grid grid-cols-2 gap-2">{Array.from({length:p.photos},(_,i)=>{
 const url=`/api/album/${p.id}/${i+1}`;
 return <a key={url} href={url} target="_blank" rel="noreferrer" className={i===0?"col-span-2":""}><Image src={url} unoptimized alt={p.title+" · "+(i+1)} width={800} height={600} className="aspect-[4/3] w-full object-cover"/></a>
 })}</div>
}
