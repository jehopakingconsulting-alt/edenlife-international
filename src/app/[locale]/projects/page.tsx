import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { GraduationCap, HeartPulse, BriefcaseBusiness, Building2, Users, Leaf, ArrowRight, ClipboardList } from "lucide-react";

const copy = {
  fr: {
    eyebrow: "PROGRAMMES & INITIATIVES",
    title: "Des projets construits avec les communautés.",
    body: "EDENLIFE reçoit, étudie et accompagne des propositions concordant avec sa mission et ses domaines d’intervention. Chaque initiative fait l’objet d’une analyse de pertinence, de faisabilité, de gouvernance et d’impact avant toute annonce d’engagement.",
    note: "Cette page présente les axes de développement et les catégories de projets recherchées. Les fiches de projets actifs, budgets, bénéficiaires et résultats seront publiés uniquement après validation documentaire.",
    areas: [
      ["Éducation & savoir", "Accès à l’éducation, bibliothèques, ressources pédagogiques, bourses et innovation éducative."],
      ["Santé & bien-être", "Prévention, sensibilisation, santé communautaire et partenariats avec des professionnels qualifiés."],
      ["Formation professionnelle", "Compétences pratiques, employabilité, entrepreneuriat et apprentissage continu."],
      ["Développement économique", "Initiatives locales, chaînes de valeur, inclusion économique et autonomie financière."],
      ["Culture & cohésion sociale", "Jeunesse, patrimoine, leadership, créativité et dialogue interculturel."],
      ["Environnement & résilience", "Agriculture durable, protection environnementale, énergie et résilience communautaire."]
    ],
    processTitle: "Comment proposer un projet",
    steps: ["Présenter le besoin et la communauté concernée", "Décrire les objectifs, activités et résultats attendus", "Fournir un budget prévisionnel et un calendrier", "Préciser les partenaires, responsables et mécanismes de suivi", "Soumettre le dossier pour analyse et diligence raisonnable"],
    cta: "Soumettre une proposition",
    contact: "Contacter EDENLIFE"
  },
  en: {
    eyebrow: "PROGRAMMES & INITIATIVES",
    title: "Projects built with communities.",
    body: "EDENLIFE receives, reviews and supports proposals aligned with its mission and areas of work. Each initiative is assessed for relevance, feasibility, governance and impact before any commitment is announced.",
    note: "This page presents development priorities and project categories sought. Active project profiles, budgets, beneficiaries and results will be published only after documentary verification.",
    areas: [
      ["Education & knowledge", "Access to education, libraries, learning resources, scholarships and educational innovation."],
      ["Health & well-being", "Prevention, awareness, community health and partnerships with qualified professionals."],
      ["Professional training", "Practical skills, employability, entrepreneurship and lifelong learning."],
      ["Economic development", "Local initiatives, value chains, economic inclusion and financial autonomy."],
      ["Culture & social cohesion", "Youth, heritage, leadership, creativity and intercultural dialogue."],
      ["Environment & resilience", "Sustainable agriculture, environmental protection, energy and community resilience."]
    ],
    processTitle: "How to submit a project",
    steps: ["Describe the need and the community concerned", "Set out objectives, activities and expected outcomes", "Provide a preliminary budget and timeline", "Identify partners, leads and monitoring arrangements", "Submit the proposal for review and due diligence"],
    cta: "Submit a proposal",
    contact: "Contact EDENLIFE"
  },
  es: {
    eyebrow: "PROGRAMAS E INICIATIVAS",
    title: "Proyectos construidos con las comunidades.",
    body: "EDENLIFE recibe, estudia y acompaña propuestas alineadas con su misión y sus áreas de intervención. Cada iniciativa se evalúa en cuanto a pertinencia, viabilidad, gobernanza e impacto antes de anunciar cualquier compromiso.",
    note: "Esta página presenta las prioridades de desarrollo y las categorías de proyectos buscadas. Los proyectos activos, presupuestos, beneficiarios y resultados se publicarán únicamente después de su verificación documental.",
    areas: [
      ["Educación y conocimiento", "Acceso a la educación, bibliotecas, recursos pedagógicos, becas e innovación educativa."],
      ["Salud y bienestar", "Prevención, sensibilización, salud comunitaria y alianzas con profesionales cualificados."],
      ["Formación profesional", "Competencias prácticas, empleabilidad, emprendimiento y aprendizaje continuo."],
      ["Desarrollo económico", "Iniciativas locales, cadenas de valor, inclusión económica y autonomía financiera."],
      ["Cultura y cohesión social", "Juventud, patrimonio, liderazgo, creatividad y diálogo intercultural."],
      ["Medio ambiente y resiliencia", "Agricultura sostenible, protección ambiental, energía y resiliencia comunitaria."]
    ],
    processTitle: "Cómo presentar un proyecto",
    steps: ["Describir la necesidad y la comunidad beneficiaria", "Definir objetivos, actividades y resultados esperados", "Presentar un presupuesto preliminar y calendario", "Identificar socios, responsables y mecanismos de seguimiento", "Enviar la propuesta para análisis y diligencia debida"],
    cta: "Presentar una propuesta",
    contact: "Contactar con EDENLIFE"
  }
} as const;

const icons = [GraduationCap, HeartPulse, BriefcaseBusiness, Building2, Users, Leaf];

export default async function ProjectsPage() {
  const locale = await getLocale();
  const t = copy[locale as keyof typeof copy] ?? copy.fr;

  return (
    <main className="bg-white">
      <section className="bg-[linear-gradient(120deg,#062b58,#1267b1)] px-6 py-20 text-white">
        <div className="mx-auto max-w-5xl">
          <p className="text-xs font-bold uppercase tracking-[.22em] text-sky-200">{t.eyebrow}</p>
          <h1 className="mt-5 max-w-4xl text-4xl font-extrabold leading-tight sm:text-6xl">{t.title}</h1>
          <p className="mt-7 max-w-3xl text-lg leading-8 text-blue-50">{t.body}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/contact" className="rounded-full bg-white px-6 py-3.5 text-sm font-bold text-[#07366d]">{t.cta}<ArrowRight className="ml-2 inline" size={16}/></Link>
            <Link href="/contact" className="rounded-full border border-white/50 px-6 py-3.5 text-sm font-bold text-white">{t.contact}</Link>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {t.areas.map(([title, desc], index) => {
            const Icon = icons[index];
            return <article key={title} className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-[#1267b1]"><Icon size={25}/></div>
              <h2 className="mt-5 text-xl font-bold text-[#082e5b]">{title}</h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">{desc}</p>
            </article>;
          })}
        </div>
        <div className="mt-10 flex gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-5 text-sm leading-7 text-sky-950">
          <ClipboardList className="mt-1 shrink-0" size={22}/>
          <p>{t.note}</p>
        </div>
      </section>
      <section className="bg-slate-50 px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-3xl font-extrabold text-[#082e5b]">{t.processTitle}</h2>
          <ol className="mt-8 grid gap-3">
            {t.steps.map((step, index) => <li key={step} className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e8f3fc] font-extrabold text-[#1267b1]">0{index+1}</span>
              <span className="font-medium text-slate-700">{step}</span>
            </li>)}
          </ol>
        </div>
      </section>
    </main>
  );
}
