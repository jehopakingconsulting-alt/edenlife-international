export const codes=["tote","notebook","mug"] as const;
export type Code=typeof codes[number];
export type Basket=Partial<Record<Code,number>>;
export const names={
 fr:{tote:"Sac en toile",notebook:"Carnet de notes",mug:"Tasse EDENLIFE"},
 en:{tote:"Canvas tote",notebook:"Notebook",mug:"EDENLIFE mug"},
 es:{tote:"Bolsa de tela",notebook:"Cuaderno",mug:"Taza EDENLIFE"}
};
export const commitment={
 fr:"EDENLIFE International s’engage à consacrer 100 % des bénéfices nets d’ELI STORE à ses actions communautaires et à ses projets de développement durable dans le monde.",
 en:"EDENLIFE International commits 100% of ELI STORE’s net profits to its community initiatives and sustainable development projects worldwide.",
 es:"EDENLIFE International se compromete a destinar el 100 % de los beneficios netos de ELI STORE a sus iniciativas comunitarias y proyectos de desarrollo sostenible en todo el mundo."
};
export function validBasket(input:unknown):input is Basket{
 if(!input||typeof input!=="object"||Array.isArray(input))return false;
 const entries=Object.entries(input);
 return entries.length>0&&entries.every(([key,n])=>codes.some(c=>c===key)&&Number.isInteger(n)&&n>=1&&n<=20);
}
