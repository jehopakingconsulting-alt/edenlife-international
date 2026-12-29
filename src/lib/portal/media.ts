export const IMAGE_MAX=400000,VIDEO_MAX=4000000;
export const mediaBucket="edenlife-media-pilot";
export function allowedType(type:string,size:number){
 if(!Number.isSafeInteger(size)||size<=0)return null;
 if(["image/jpeg","image/png","image/webp"].includes(type)&&size<=10000000)return "image";
 if(["video/mp4","video/webm"].includes(type)&&size<=VIDEO_MAX)return "video";
 return null;
}
export function nextSlot(kind:"image"|"video",taken:string[]){
 const limit=kind==="image"?10:4;
 for(let i=1;i<=limit;i++)if(!taken.includes(kind+i))return kind+i;
 return null;
}
export function matches(bytes:Uint8Array,mime:string){
 if(bytes.length<12)return false;
 const text=(i:number,n:number)=>String.fromCharCode(...bytes.slice(i,i+n));
 if(mime==="video/mp4")return text(4,4)==="ftyp";
 if(mime==="video/webm")return bytes[0]===26&&bytes[1]===69&&bytes[2]===223&&bytes[3]===163;
 if(mime==="image/webp")return text(0,4)==="RIFF"&&text(8,4)==="WEBP";
 if(mime==="image/png")return text(1,3)==="PNG"&&bytes[0]===137;
 return mime==="image/jpeg"&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
}
