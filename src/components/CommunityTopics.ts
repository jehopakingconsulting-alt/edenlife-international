export const topics={
 fr:["Nouveau membre","Nouveau pasteur","Nouvel ambassadeur","Nouveau partenariat"],
 en:["New member","New pastor","New ambassador","New partnership"],
 es:["Nuevo miembro","Nuevo pastor","Nuevo embajador","Nueva alianza"]
};
export function topicIndex(value?:string){
 const key=value?.trim().toLowerCase();
 for(const names of Object.values(topics)){
  const found=names.findIndex(n=>n.toLowerCase()===key);
  if(found>=0)return found;
 }
 return -1;
}
