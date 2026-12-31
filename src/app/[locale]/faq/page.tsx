import {localeOf} from "@/lib/portal/access";
import {resources} from "@/lib/resources";

const answers={
 fr:[
 ["Comment devenir membre ?","Remplissez la demande en précisant votre département. Le CD ou le SDRH mandaté examine votre dossier. Le dépôt de la demande ne crée pas de compte.","Demander l’adhésion"],
 ["Comment proposer un partenariat ?","Présentez votre organisation, le territoire et l’action envisagée. L’équipe étudie chaque proposition avant tout accord.","Présenter mon projet"],
 ["Où vont les bénéfices d’ELI STORE ?","EDENLIFE s’engage à consacrer 100 % des bénéfices nets, après les coûts de la boutique, aux actions communautaires et au développement durable dans le monde. Les articles présentés sont des exemples. Une demande de prix ne déclenche aucun paiement.","Voir la boutique"],
 ["Comment recevoir l’infolettre ?","En bas de l’accueil, indiquez votre courriel, cochez la case de consentement et envoyez votre demande. Si elle reste en attente, votre abonnement reste à confirmer.","Accéder au formulaire"],
 ["ELI peut-il approuver mon dossier ?","Non. L’assistant vous oriente vers les ressources du site. Seules les personnes mandatées peuvent prendre une décision.","Comprendre le rôle d’ELI"],
 ["Comment faire corriger mes renseignements ?","Utilisez le formulaire de contact et indiquez le service concerné. Ne joignez ni mot de passe ni pièce d’identité.","Nous écrire"]],
 en:[
 ["How do I become a member?","Apply with your department details. An authorized CD or SDRH reviews your application. Applying does not create an account.","Apply for membership"],
 ["How can we partner with EDENLIFE?","Describe your organization, region and proposed activity. Our team reviews the proposal before any agreement.","Submit a proposal"],
 ["How does ELI STORE support communities?","EDENLIFE pledges 100% of net profits after store costs to community action and sustainable development worldwide. Products are examples. Requesting a quote incurs no charge.","Explore the store"],
 ["How do I subscribe?","At the bottom of the homepage, enter your email, check the consent box and submit. A pending request still needs confirmation.","Go to the newsletter"],
 ["Can ELI approve my application?","No. ELI helps you find resources. Only authorized staff can decide on applications.","Learn about ELI"],
 ["How can I correct my information?","Use the contact form and name the relevant department. Do not send passwords or identity documents.","Contact us"]],
 es:[
 ["¿Cómo puedo hacerme miembro?","Indique su departamento en la solicitud. El CD o SDRH autorizado revisa el expediente. La solicitud no crea una cuenta.","Solicitar afiliación"],
 ["¿Cómo proponer una alianza?","Presente su organización, región y propuesta. El equipo la estudiará antes de formalizar un acuerdo.","Enviar una propuesta"],
 ["¿A qué se destinan las ganancias de ELI STORE?","EDENLIFE se compromete a dedicar el 100 % de los beneficios netos, tras descontar los gastos de la tienda, a la acción comunitaria y al desarrollo sostenible en todo el mundo. Los artículos son ejemplos. Solicitar un precio no implica un pago.","Ver la tienda"],
 ["¿Cómo recibir el boletín?","Al pie de la página de inicio, introduzca su correo, marque la casilla de consentimiento y envíe la solicitud. Si queda pendiente, falta confirmar la suscripción.","Ir al formulario"],
 ["¿Puede ELI aprobar mi solicitud?","No. ELI le ayuda a encontrar recursos. Solo el personal autorizado puede decidir.","Conocer ELI"],
 ["¿Cómo corregir mis datos?","Utilice el formulario de contacto e indique el servicio correspondiente. No envíe contraseñas ni documentos de identidad.","Contáctenos"]]
};
const links=["register","partenaires","store","#newsletter","legal#eli","contact"];
type Props={params:Promise<{locale:string}>};
export async function generateMetadata({params}:Props){return {title:resources[localeOf((await params).locale)].faq+" | EDENLIFE International"}}
export default async function Page({params}:Props){
 const l=localeOf((await params).locale),r=resources[l];
 return <article className="mx-auto max-w-4xl px-5 py-14 text-blue-950">
 <a className="text-sm font-bold text-blue-700 hover:underline" href={"/"+l}>{r.home} / EDENLIFE International</a>
 <h1 className="mb-9 mt-4 text-4xl font-extrabold">{r.faq}</h1>
 {answers[l].map(([q,a,label],i)=><details className="mb-3 rounded-2xl border border-slate-200 open:bg-sky-50" key={q}>
 <summary className="cursor-pointer p-5 text-lg font-bold">{q}</summary>
 <div className="px-5 pb-6 leading-7"><p>{a}</p><a className="mt-3 inline-block font-semibold text-blue-700 underline" href={"/"+l+"/"+links[i]}>{label} →</a></div></details>)}
 <a className="mt-6 inline-block underline" href={"/"+l+"/legal"}>{r.legal}</a></article>
}
