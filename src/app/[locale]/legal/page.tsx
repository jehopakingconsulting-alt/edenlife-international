import {localeOf} from "@/lib/portal/access";
import {resources} from "@/lib/resources";
import mail from "@/lib/mailboxes.json";

const text={
 fr:[
 ["EDENLIFE International","La plateforme présente nos programmes et permet de communiquer avec nos équipes. Pour toute question sur un contenu ou demande de correction, utilisez le formulaire de contact en indiquant la page concernée."],
 ["Mission et engagements","Nous soutenons les initiatives communautaires et le développement durable avec les acteurs locaux. Un objectif annoncé décrit un résultat visé. Pour vérifier l’avancement d’un projet, consultez ses actualités ou contactez l’équipe.","EDENLIFE s’engage à affecter 100 % des bénéfices nets d’ELI STORE, après déduction des coûts de la boutique, à ses actions communautaires et à ses projets de développement durable dans le monde."],
 ["Termes et conditions","Utilisez votre propre compte, gardez vos accès confidentiels et ne soumettez que des renseignements que vous êtes autorisé à communiquer. Respectez la vie privée des autres membres.","Une demande d’adhésion reste soumise à validation. Une proposition de partenariat ne vaut pas accord. Une demande de prix dans ELI STORE ne crée ni commande ni paiement.","Avant de reproduire un logo, une photo ou un document, vérifiez les droits et les autorisations applicables. Pour signaler une utilisation contestée, indiquez la page et le contenu concernés."],
 ["Confidentialité et témoins","Selon le formulaire, nous recueillons vos coordonnées, votre message, votre organisation, votre département ou votre sélection d’articles pour traiter votre demande. Le CD ou le SDRH mandaté du département examine les candidatures. L’infolettre utilise votre adresse, votre langue et votre consentement.","La plateforme utilise Vercel pour l’hébergement et Supabase pour la gestion des données et des comptes. Lorsque la messagerie est activée, Brevo traite les données nécessaires à l’envoi des courriels.","Des témoins peuvent maintenir votre session. ELI STORE conserve votre sélection dans l’onglet du navigateur. Effacer les données du site peut fermer votre session et supprimer la sélection.","Pour demander l’accès à vos renseignements, leur rectification ou le retrait de votre consentement, utilisez le formulaire de contact. Pour quitter l’infolettre, utilisez le lien de désabonnement du message reçu ou contactez-nous."],
 ["Utilisation d’ELI","ELI, l’assistant d’orientation de la page d’accueil, propose des réponses prédéfinies. Cette démonstration ne consulte pas votre dossier. Une réponse peut être incomplète ou inexacte.","Ne saisissez aucun mot de passe, code de sécurité, document d’identité ou renseignement confidentiel. Pour une décision officielle ou une vérification, contactez le service compétent. ELI ne valide aucune adhésion et ne peut engager EDENLIFE."]],
 en:[
 ["EDENLIFE International","This platform presents our programs and connects you with our teams. Use the contact form for questions or corrections and identify the page concerned."],
 ["Mission and commitments","We work with local partners on community initiatives and sustainable development. Published targets describe intended outcomes. Check project updates or contact the team to verify progress.","EDENLIFE pledges 100% of ELI STORE’s net profits after store costs to community action and sustainable development projects worldwide."],
 ["Terms and conditions","Use your own account, keep credentials private and submit only information you may share. Respect the privacy of other members.","Membership requires approval. A partnership proposal does not establish an agreement. Requesting a price creates no order or payment.","Check applicable rights and permissions before reproducing logos, photos or documents. Identify the page and material when reporting a concern."],
 ["Privacy and cookies","Depending on the form, we collect contact details, your message, organization, department or selected items to process your request. The authorized departmental CD or SDRH reviews membership applications. The newsletter uses your email address, language and consent.","Vercel hosts the platform. Supabase manages data and accounts. When email is enabled, Brevo processes the information required for delivery.","Cookies may keep you signed in. ELI STORE saves your selection in your browser tab. Clearing site data may sign you out and remove your selection.","Use the contact form to request access, corrections or withdrawal of consent. To unsubscribe, follow the link in the newsletter or contact us."],
 ["Using ELI","ELI, the homepage assistant, provides preset guidance. This demo cannot read your file. Responses may be incomplete or inaccurate.","Keep passwords, security codes, identity documents and confidential details out of the chat. Ask the relevant team for official decisions or verification. ELI cannot approve membership or bind EDENLIFE."]],
 es:[
 ["EDENLIFE International","La plataforma presenta nuestros programas y facilita el contacto con nuestros equipos. Para consultas o correcciones, indique la página en el formulario de contacto."],
 ["Misión y compromisos","Apoyamos iniciativas comunitarias y el desarrollo sostenible con actores locales. Las metas publicadas describen resultados previstos. Para verificar los avances, consulte las noticias del proyecto o contacte al equipo.","EDENLIFE se compromete a dedicar el 100 % de los beneficios netos de ELI STORE, tras descontar los gastos de la tienda, a sus acciones comunitarias y proyectos de desarrollo sostenible en todo el mundo."],
 ["Términos y condiciones","Utilice su propia cuenta, proteja sus credenciales y comparta solo información que esté autorizado a comunicar. Respete la privacidad de los demás miembros.","La afiliación requiere aprobación. Una propuesta de alianza no constituye un acuerdo. Solicitar un precio no genera pedidos ni pagos.","Compruebe los derechos y permisos aplicables antes de reproducir logotipos, fotos o documentos. Para comunicar un problema, identifique la página y el contenido."],
 ["Privacidad y cookies","Según el formulario, recopilamos sus datos de contacto, mensaje, organización, departamento o selección de artículos para atender su solicitud. El CD o SDRH autorizado del departamento revisa las solicitudes de afiliación. El boletín utiliza su correo, idioma y consentimiento.","Vercel aloja la plataforma y Supabase gestiona los datos y las cuentas. Cuando se activa el correo, Brevo procesa la información necesaria para el envío.","Las cookies pueden mantener su sesión abierta. ELI STORE guarda su selección en la pestaña del navegador. Borrar los datos del sitio puede cerrar la sesión y eliminar la selección.","Utilice el formulario de contacto para solicitar acceso, rectificación o retirada del consentimiento. Para darse de baja, utilice el enlace del boletín o contáctenos."],
 ["Uso de ELI","ELI ofrece orientación mediante respuestas predefinidas en la página de inicio. Esta demostración no consulta su expediente. Las respuestas pueden ser incompletas o inexactas.","No introduzca contraseñas, códigos de seguridad, documentos de identidad ni datos confidenciales. Consulte al equipo correspondiente para verificar una decisión. ELI no puede aprobar afiliaciones ni asumir compromisos en nombre de EDENLIFE."]]
};
const ids=["publisher","mission","terms","privacy","eli"];
type Props={params:Promise<{locale:string}>};
export async function generateMetadata({params}:Props){return {title:resources[localeOf((await params).locale)].legal+" | EDENLIFE International",robots:{index:false}}}
export default async function Page({params}:Props){
 const l=localeOf((await params).locale),r=resources[l];
 const inbox=[mail.contact,mail.direction,mail.administration,mail.administration,mail.support];
 return <article className="mx-auto max-w-6xl px-5 py-14 text-blue-950">
 <a href={"/"+l} className="text-sm font-bold text-blue-700 hover:underline">{r.home} / EDENLIFE International</a>
 <h1 className="my-5 text-4xl font-extrabold">{r.legal}</h1>
 <p className="mb-9 rounded-xl bg-amber-50 p-4 text-amber-950">{r.draft}</p>
 <div className="grid items-start gap-8 lg:grid-cols-[17rem_1fr]">
 <nav aria-label={r.legal} className="rounded-2xl bg-sky-50 p-5 lg:sticky lg:top-28">
 {text[l].map(([title],i)=><a className="block py-2 font-semibold hover:underline" key={ids[i]} href={"#"+ids[i]}>{title}</a>)}
 <a href={"/"+l+"/faq"} className="block py-2 underline">FAQ</a>
 <a href={"/"+l+"/contact"} className="block py-2 underline">{r.contact}</a></nav>
 <div>{text[l].map(([title,...paragraphs],i)=><section id={ids[i]} key={ids[i]} className="mb-9 scroll-mt-28 border-b border-slate-200 pb-8">
 <h2 className="text-2xl font-bold">{title}</h2>
 {i>0&&<small className="font-bold text-amber-800">{{fr:"Projet à valider",en:"Draft for review",es:"Borrador en revisión"}[l]}</small>}
 {paragraphs.map(p=><p key={p} className="my-4 leading-7 text-slate-700">{p}</p>)}
 <a className="break-all font-semibold text-blue-700 underline" href={"mailto:"+inbox[i]}>{inbox[i]}</a>
 </section>)}<p className="text-sm">{r.draft}</p></div></div></article>
}
