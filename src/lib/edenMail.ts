import mail from "./mailboxes.json" with {type:"json"};
const sender={email:mail.infolettre,name:"EDENLIFE International"};
const inbox=mail.contact;

async function deliver(to:string,subject:string,textContent:string,replyTo=inbox){
 const key=process.env.ELI_BREVO_API_KEY;
 if(!key||process.env.ELI_MAIL_ENABLED!=="true")return "disabled";
 if(![to,replyTo].every(s=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)))return "invalid";
 try{
  const response=await fetch("https://api.brevo.com/v3/smtp/email",{
   method:"POST",signal:AbortSignal.timeout(8000),
   headers:{"content-type":"application/json","api-key":key},
   body:JSON.stringify({sender,to:[{email:to}],replyTo:{email:replyTo},subject,textContent})
  });
  if(response.ok&&(await response.json()).messageId)return "accepted";
 }catch{/* The database remains the source of truth. */}
 return "unavailable";
}
export function notifyContact(partner:boolean,email:string,content:string){
 return deliver(partner?mail.partenaires:inbox,partner?"EDENLIFE · Proposition de partenariat":"EDENLIFE · Message du site",content,email);
}
export function notifyMembership(department:string){
 return deliver(mail.adhesion,"EDENLIFE · Demande d’adhésion","Une demande a été reçue pour la coordination "+department+". Seuls le CD ou le SDRH mandatés peuvent examiner le dossier dans leur espace.",mail.adhesion);
}
export function notifyDecision(email:string,locale:"fr"|"en"|"es",approved:boolean){
 const copy={
 fr:["Votre demande d’adhésion","La coordination départementale a validé votre demande d’adhésion. Pour la suite, répondez à ce courriel.","Votre demande d’adhésion n’a pas été retenue. Vous pouvez répondre à ce courriel pour demander des précisions."],
 en:["Your membership application","Your department approved your application. Reply to this email for the next steps.","Your application was declined. Reply to this email for more information."],
 es:["Su solicitud de afiliación","Su departamento aprobó la solicitud. Responda a este correo para conocer los pasos siguientes.","Su solicitud no fue aceptada. Responda a este correo para solicitar más información."]
 }[locale];
 return deliver(email,"EDENLIFE · "+copy[0],copy[approved?1:2],mail.adhesion);
}
