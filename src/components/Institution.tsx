import {ArrowRight} from "lucide-react";
import {institution,paths} from "./InstitutionNav";
import type {Locale} from "@/lib/portal/access";

const content={
 fr:[
  {intro:"Fondée au Canada en 2009, EDENLIFE International est une agence de développement qui accompagne les communautés dans leurs projets éducatifs, sanitaires, économiques et culturels.",
  title:"Nos objectifs",points:[
  ["Éducation et formation","Donner à chacun les moyens d’apprendre un métier et d’acquérir les compétences recherchées dans sa région."],
  ["Santé communautaire","Soutenir les initiatives locales qui facilitent l’accès aux soins et à la prévention."],
  ["Emploi et entrepreneuriat","Aider les personnes à créer leur activité et à ouvrir des perspectives d’emploi autour d’elles."],
  ["Culture","Faire connaître les talents locaux et transmettre les traditions qui donnent à chaque communauté son identité."]],
  aside:"Nos valeurs",body:"L’intégrité nous engage à expliquer nos décisions avec transparence. La solidarité guide le choix de nos actions. Innover, c’est adapter nos méthodes aux réalités locales. Pour durer, un projet doit pouvoir se poursuivre avec les personnes qui le portent.",
  quote:"Modernité, créativité, productivité."},
  {intro:"Nous voulons que chacun puisse apprendre, travailler et entreprendre là où il vit. Notre ambition est de rendre ces possibilités accessibles à tous et d’améliorer durablement les conditions de vie.",
  title:"Notre mission",points:[
  ["Apprendre","Élargir l’accès à une éducation de qualité, quels que soient les moyens de la famille."],
  ["Prendre soin","Rapprocher les services de santé des communautés et favoriser le bien-être au quotidien."],
  ["Se former","Relier la formation professionnelle aux besoins des employeurs et des entrepreneurs locaux."],
  ["Gagner en autonomie","Partager les connaissances, les outils et les ressources qui permettent de créer un revenu durable."]],
  aside:"Notre philosophie",body:"La prospérité se construit avec les personnes qui connaissent leur territoire. En réunissant leurs savoir-faire et les ressources locales, nous voulons que les bénéfices des projets restent dans la communauté et profitent aussi aux générations suivantes.",
  quote:"Amener des moyens pour créer la richesse."}],
 en:[
  {intro:"Founded in Canada in 2009, EDENLIFE International is a development agency that works with communities on education, health, economic development and culture.",
  title:"Our goals",points:[
  ["Education and training","Help people learn a trade and develop skills that employers in their region need."],
  ["Community health","Support local efforts to make health care and prevention more accessible."],
  ["Jobs and entrepreneurship","Help people start businesses and create jobs in their communities."],
  ["Culture","Showcase local talent and pass on the traditions that shape each community’s identity."]],
  aside:"Our values",body:"Integrity means explaining our decisions openly. Solidarity guides our priorities. We innovate by adapting our methods to local needs. For a project to last, the people behind it must have the means to carry it forward.",
  quote:"Modernity, creativity, productivity."},
  {intro:"We want everyone to have a fair chance to learn, work and start a business where they live. Our aim is to make lasting improvements to everyday life.",
  title:"Our mission",points:[
  ["Learning","Expand access to quality education regardless of family income."],
  ["Care","Bring health services closer to communities and promote everyday well-being."],
  ["Skills","Connect vocational training with the needs of local employers and entrepreneurs."],
  ["Independence","Share the knowledge, tools and resources people need to earn a steady income."]],
  aside:"Our philosophy",body:"Prosperity starts with people who know their community. By bringing their skills and local resources together, we want the benefits of each project to stay in the community and reach future generations.",
  quote:"Give people the means to create wealth."}],
 es:[
  {intro:"Fundada en Canadá en 2009, EDENLIFE International es una agencia de desarrollo que acompaña a las comunidades en sus proyectos educativos, sanitarios, económicos y culturales.",
  title:"Nuestros objetivos",points:[
  ["Educación y formación","Facilitar el aprendizaje de un oficio y el desarrollo de las competencias que demanda cada región."],
  ["Salud comunitaria","Apoyar las iniciativas locales que facilitan el acceso a la atención médica y a la prevención."],
  ["Empleo y emprendimiento","Ayudar a las personas a emprender y generar empleo en su comunidad."],
  ["Cultura","Dar a conocer el talento local y transmitir las tradiciones que dan a cada comunidad su identidad."]],
  aside:"Nuestros valores",body:"La integridad nos exige explicar nuestras decisiones con transparencia. La solidaridad orienta nuestras prioridades. Innovar implica adaptar nuestros métodos a la realidad local. Para que un proyecto perdure, quienes lo impulsan deben contar con los medios para darle continuidad.",
  quote:"Modernidad, creatividad, productividad."},
  {intro:"Queremos que todas las personas tengan las mismas oportunidades de aprender, trabajar y emprender en el lugar donde viven. Aspiramos a mejorar sus condiciones de vida de forma duradera.",
  title:"Nuestra misión",points:[
  ["Aprender","Ampliar el acceso a una educación de calidad con independencia de los ingresos familiares."],
  ["Cuidar","Acercar los servicios de salud a las comunidades y promover el bienestar cotidiano."],
  ["Formarse","Vincular la formación profesional con las necesidades de las empresas y de quienes emprenden en la región."],
  ["Ganar autonomía","Compartir conocimientos, herramientas y recursos para generar ingresos estables."]],
  aside:"Nuestra filosofía",body:"La prosperidad se construye con quienes conocen su territorio. Al unir sus capacidades y los recursos locales, buscamos que los beneficios de cada proyecto permanezcan en la comunidad y lleguen a las próximas generaciones.",
  quote:"Brindar los medios para crear riqueza."}]
};
export function Institution({locale,index}:{locale:Locale,index:0|1}){
 const t=content[locale][index],labels=institution[locale];
 return <article className="text-[#082e5b]">
 <div className="bg-[#072f5b] text-white"><div className="mx-auto max-w-6xl px-6 py-12 sm:py-16">
 <p className="text-xs font-bold uppercase tracking-[.18em] text-sky-200">EDENLIFE International</p>
 <h1 className="my-5 text-4xl font-extrabold sm:text-6xl">{labels[index+1]}</h1>
 <p className="max-w-3xl text-lg leading-8 text-sky-50">{t.intro}</p>
 </div></div>
 <div className="mx-auto grid max-w-6xl gap-10 px-6 py-12 lg:grid-cols-[1.45fr_1fr] lg:gap-20">
 <section id={index===1?"mission":undefined} className="scroll-mt-24"><h2 className="mb-3 text-3xl font-bold">{t.title}</h2>
 {t.points.map(([name,desc],i)=><div key={name} className="flex gap-5 border-b border-slate-200 py-5">
 <span aria-hidden className="pt-1 text-sm font-bold text-sky-700">0{i+1}</span>
 <div><h3 className="text-lg font-bold">{name}</h3><p className="mt-1 leading-7 text-slate-600">{desc}</p></div>
 </div>)}</section>
 <section className="self-start border-t-4 border-[#ffd232] bg-sky-50 p-6 sm:p-9">
 <h2 className="text-2xl font-bold">{t.aside}</h2><p className="my-5 leading-7 text-slate-700">{t.body}</p>
 <p className="mb-8 text-xl font-bold text-[#1267a6]">{t.quote}</p>
 <a href={"/"+locale+paths[1-index]} className="inline-flex items-center gap-3 font-bold underline underline-offset-4">{labels[2-index]}<ArrowRight aria-hidden size={17}/></a>
 </section></div></article>
}
