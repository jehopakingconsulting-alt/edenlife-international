import type {Locale} from "./portal/access";

export const headings={
 fr:["Regards d’ELI","Des idées, des débats et des choix qui façonnent la mission d’EDENLIFE International.","Lire l’article","Tous les articles","À lire aussi","Proposer un sujet","À la une"],
 en:["ELI perspectives","Ideas, debates and choices shaping the mission of EDENLIFE International.","Read article","All articles","Read next","Suggest a topic","Featured"],
 es:["Miradas de ELI","Ideas, debates y decisiones que dan forma a la misión de EDENLIFE International.","Leer artículo","Todos los artículos","Seguir leyendo","Proponer un tema","Destacado"]
};
type Essay=[topic:string,title:string,lead:string,first:string,heading:string,second:string,closing:string,...sections:[heading:string,body:string][]];
export const essays:({slug:string}&Record<Locale,Essay>)[]=[
 {
  "slug": "fosape",
  "fr": [
    "Solidarité pastorale en Haïti",
    "FOSAPE — Qui prend soin des pasteurs ?",
    "Quand une famille traverse un deuil, elle sait souvent quel pasteur appeler. Mais lorsque ce pasteur tombe malade ou doit passer le relais après des années de ministère, sur qui peut-il compter ?",
    "En Haïti, une grande partie du travail pastoral se fait loin de la chaire. Le pasteur se rend à l’hôpital, écoute un couple en difficulté ou cherche de l’aide pour un voisin. À force de voir le pasteur répondre présent, on finit parfois par oublier qu’il a, lui aussi, une famille à soutenir et une retraite à préparer.",
    "Penser à la retraite avant le dernier dimanche",
    "Imaginons une Église qui prépare un hommage à son pasteur. On rassemble les photos, on répète les chants, on invite les familles qu’il a accompagnées. Mais qui, dix ans plus tôt, a pris le temps de s’asseoir avec lui pour parler de ses revenus après son départ ?",
    "C’est pour aborder cette question pendant les années de ministère qu’EDENLIFE International a conçu en Haïti le Fonds de soutien et d’assistance pastorale (FOSAPE). Les pasteurs mettent en commun une part de leurs ressources par des cotisations mensuelles. Ensemble, ils préparent leur retraite et organisent une entraide pour les moments difficiles.",
    [
      "Quand la maladie oblige à s’arrêter",
      "Une urgence médicale peut bouleverser le budget d’une famille bien avant la retraite. Le livre officiel du FOSAPE prévoit un fonds médical d’urgence en cas de maladie ou d’accident, ainsi qu’une aide ponctuelle en cas de catastrophe. L’idée est de préparer cette solidarité à l’avance pour que la famille sache vers qui se tourner dès les premiers jours."
    ],
    [
      "Une voix dans les décisions",
      "Mettre de l’argent en commun, c’est aussi décider qui en rendra compte. Selon le livre du programme, trois des sept sièges du conseil de gestion reviennent à des pasteurs élus. Les quatre autres sont réservés à EDENLIFE. Chaque membre doit pouvoir suivre ses cotisations sur un relevé annuel. Un audit externe est également prévu chaque année."
    ],
    [
      "La question à poser dès aujourd’hui",
      "Dans nos Églises, prenons le temps de demander aux pasteurs et à leurs proches ce qui les préoccupe le plus pour l’avenir. Puis donnons-leur la parole quand vient le moment de choisir les réponses. C’est une façon très concrète de prendre soin de celles et ceux qui nous accompagnent."
    ],
    [
      "À propos du programme",
      "Cet article s’appuie sur le Livre officiel du programme FOSAPE d’EDENLIFE International – Haïti, notamment les chapitres 1, 3, 6, 7, 9 et 10. Pour connaître les conditions d’adhésion et les aides actuellement disponibles, renseignez-vous auprès d’EDENLIFE avant tout engagement."
    ]
  ],
  "en": [
    "Pastoral solidarity in Haiti",
    "FOSAPE — Who cares for the pastors?",
    "When a family loses a loved one, they often know which pastor to call. But when that pastor falls ill or steps down after years of ministry, who can they turn to?",
    "In Haiti, much of a pastor’s work happens away from the pulpit. There is the hospital visit, the time spent listening to a couple in distress, the search for help for a neighbour. When pastors are always there for others, it is easy to forget that they too have families to support and a retirement to plan for.",
    "Planning for retirement before the last Sunday",
    "Imagine a congregation preparing a tribute to its retiring pastor. People gather photographs, rehearse songs and invite families the pastor has helped. One question deserves attention long before the ceremony. What will the pastor live on next month?",
    "EDENLIFE International designed the Fonds de soutien et d’assistance pastorale (FOSAPE) in Haiti to address that question while pastors are still serving. The idea is simple. Pastors pool some of their resources through monthly contributions. Together, they plan for retirement and organize mutual support for difficult times.",
    [
      "When illness interrupts ministry",
      "A medical emergency can upend a family’s budget long before retirement. The official FOSAPE handbook provides for an emergency medical fund in case of illness or injury and short-term assistance after a disaster. Both address a shared concern. How can we keep families from having to search for help on their own in a crisis?"
    ],
    [
      "A voice in decisions",
      "Pooling money also means deciding who will account for it. The handbook assigns three of the seven seats on the management council to elected pastors and four to EDENLIFE. It also calls for an annual statement for each member and an independent audit every year."
    ],
    [
      "A question for today",
      "In our churches, let’s ask pastors and their loved ones what worries them most about the future. Then give them a voice in choosing what to do about it. That is one practical way to care for the people who walk alongside us."
    ],
    [
      "About the programme",
      "This article draws on EDENLIFE International – Haiti’s Livre officiel du programme FOSAPE, particularly chapters 1, 3, 6, 7, 9 and 10. Before making a commitment, ask EDENLIFE about membership requirements and the support currently available."
    ]
  ],
  "es": [
    "Solidaridad pastoral en Haití",
    "FOSAPE — ¿Quién cuida de los pastores?",
    "Cuando una familia pierde a un ser querido, suele saber a qué pastor llamar. Pero cuando ese pastor enferma o deja su cargo tras años de ministerio, ¿a quién puede acudir?",
    "En Haití, gran parte de la labor pastoral ocurre lejos del púlpito. Está la visita al hospital, el tiempo dedicado a escuchar a una pareja en dificultades, la búsqueda de ayuda para un vecino. Al ver al pastor siempre dispuesto a ayudar, a veces olvidamos que él también tiene una familia que mantener y una jubilación que preparar.",
    "Pensar en la jubilación antes del último domingo",
    "Imaginemos una iglesia que prepara un homenaje a su pastor. Se reúnen fotos, se ensayan canciones y se invita a las familias que ha acompañado. Hay una pregunta que merece plantearse mucho antes de la ceremonia. ¿De qué vivirá el pastor el mes siguiente?",
    "Para abordar esta cuestión durante los años de ministerio, EDENLIFE International diseñó en Haití el Fonds de soutien et d’assistance pastorale (FOSAPE). La idea es sencilla. Los pastores reúnen parte de sus recursos mediante aportes mensuales. Juntos preparan su jubilación y organizan la ayuda mutua para los momentos difíciles.",
    [
      "Cuando la enfermedad obliga a parar",
      "Una emergencia médica puede alterar el presupuesto familiar mucho antes de la jubilación. El libro oficial del FOSAPE contempla un fondo médico de emergencia en caso de enfermedad o accidente y ayudas puntuales en caso de desastre. Ambas medidas responden a una misma inquietud. ¿Cómo evitar que una familia tenga que buscar por sí sola los recursos para afrontar una crisis?"
    ],
    [
      "Una voz en las decisiones",
      "Reunir dinero también implica decidir quién rendirá cuentas. Según el libro del programa, tres de los siete puestos del consejo de gestión corresponden a pastores elegidos y cuatro a EDENLIFE. El documento también prevé un estado de cuenta anual para cada miembro y una auditoría externa cada año."
    ],
    [
      "Una pregunta para hoy",
      "En nuestras iglesias, dediquemos tiempo a preguntar a los pastores y a sus familias qué les preocupa del futuro. Después, démosles voz a la hora de elegir las respuestas. Es una forma concreta de cuidar a quienes nos acompañan."
    ],
    [
      "Sobre el programa",
      "Este artículo se basa en el Livre officiel du programme FOSAPE de EDENLIFE International – Haití, en particular en los capítulos 1, 3, 6, 7, 9 y 10. Antes de asumir un compromiso, consulte con EDENLIFE los requisitos de afiliación y las ayudas disponibles actualmente."
    ]
  ]
},
 {slug:"ancrage-local",
 fr:["Vision internationale","Une mission mondiale, qui décide sur le terrain ?","Imaginons deux communes qui demandent la même formation en énergie solaire. L’une manque de techniciens. L’autre a déjà des installateurs, mais personne pour entretenir les équipements. Faut-il leur proposer le même cours ?",
 "La réponse dépend de la personne à qui l’on pose la question. Le formateur pense aux gestes à transmettre. La famille qui a perdu l’éclairage de sa maison pense à la prochaine panne. Le responsable local se demande où trouver les pièces. Chacun voit une partie du problème.",
 "Commencer par la panne","Pour EDENLIFE, une façon de relier l’ambition internationale aux besoins locaux serait de commencer chaque projet par un récit précis. Quand la dernière installation s’est-elle arrêtée ? Qui a pu intervenir ? Combien de temps a pris la réparation ? Les réponses peuvent changer le programme avant même que le premier cours soit écrit.",
 "Les deux communes pourraient ensuite partager un même critère de réussite. Trois mois après la formation, une personne sur place sait-elle diagnostiquer une panne et trouver la bonne pièce ? Voilà une question que plusieurs pays peuvent se poser, tout en laissant à chaque communauté le choix de sa solution."],
 en:["Global perspective","A global mission. Who decides locally?","Imagine two towns asking for solar training. One lacks technicians. The other has installers but nobody to maintain the equipment. Should both get the same course?",
 "A trainer thinks about skills. A family left in the dark thinks about the next outage. A local coordinator wonders where to find spare parts. Each sees a different part of the problem.",
 "Start with the breakdown","EDENLIFE could connect its international ambitions to local needs by asking for one concrete story. When did the last system fail? Who could help? How long did repairs take? Those answers can reshape a course before the first lesson is written.",
 "The towns could share one test of success. Three months later, can someone nearby diagnose a fault and find the right part? Communities across borders can ask that question while choosing their own solutions."],
 es:["Visión internacional","Una misión mundial, ¿quién decide en el terreno?","Imaginemos dos municipios que solicitan formación en energía solar. Uno carece de técnicos. El otro tiene instaladores, pero nadie se ocupa del mantenimiento. ¿Necesitan el mismo curso?",
 "El docente piensa en las habilidades que debe enseñar. La familia que se quedó sin luz piensa en la próxima avería. La coordinación local busca repuestos. Cada cual ve una parte del problema.",
 "Empezar por la avería","EDENLIFE podría conectar su misión internacional con las necesidades locales a partir de una experiencia concreta. ¿Cuándo falló el último sistema? ¿Quién intervino? ¿Cuánto tardó la reparación? Las respuestas pueden cambiar el curso antes de redactar la primera lección.",
 "Ambos municipios podrían compartir un criterio de éxito. Tres meses después, ¿alguien de la zona sabe identificar una falla y encontrar el repuesto adecuado? Cada comunidad puede responder a esa pregunta con su propia solución."]},
 {slug:"transmission",
 fr:["Vie interne","Quand un bénévole passe le relais","Que reste-t-il d’un projet quand la personne qui en connaît tous les détails doit s’absenter ? C’est un bon test pour une équipe qui grandit.",
 "Prenons une rencontre de formation. Le calendrier indique le lieu et l’heure. Il manque pourtant deux informations essentielles. Pourquoi a-t-on choisi cet horaire ? Qui doit confirmer que la salle est accessible ? Le bénévole qui reprend le dossier risque de rouvrir des décisions déjà prises avec les participants.",
 "Une passation en trois questions","Qu’avons-nous promis ? Qu’est-ce qui reste à décider ? Qui peut confirmer la prochaine étape ? Une courte note dans l’espace de travail autorisé permet de garder la mémoire du choix sans faire circuler le dossier personnel des participants.",
 "La meilleure vérification prend quelques minutes. La personne qui arrive explique comment elle préparerait la prochaine rencontre. Si elle hésite sur un point, l’équipe vient de découvrir ce qu’elle doit mieux documenter."],
 en:["Inside ELI","When a volunteer hands over a project","What happens when the person who knows every detail has to step away? It is a revealing test for a growing team.",
 "Consider a training session. The calendar gives a time and place. Why was that time chosen? Who confirms access to the room? Without those answers, a new volunteer might reopen decisions already made with participants.",
 "Three questions for a handover","What did we promise? What remains undecided? Who can confirm the next step? A short note in an approved workspace can preserve the reasoning without circulating participants’ personal files.",
 "Ask the incoming volunteer to explain how they would prepare the next meeting. A moment of hesitation tells the team exactly what to document better."],
 es:["Vida interna","Cuando un voluntario entrega el relevo","¿Qué sucede cuando se ausenta la persona que conoce cada detalle del proyecto? Es una buena prueba para un equipo en crecimiento.",
 "Pensemos en una jornada de formación. El calendario indica lugar y hora. ¿Por qué se eligió ese horario? ¿Quién confirma el acceso a la sala? Sin esas respuestas, un nuevo voluntario podría reabrir decisiones ya acordadas con los participantes.",
 "Tres preguntas para el relevo","¿Qué prometimos? ¿Qué queda por decidir? ¿Quién confirma el siguiente paso? Una nota breve en un espacio autorizado conserva las razones de cada decisión sin difundir datos personales.",
 "Pidamos a quien llega que explique cómo prepararía el próximo encuentro. Cada duda revela algo que el equipo puede documentar mejor."]},
 {slug:"boutique-solidaire",
 fr:["Économie solidaire","Que finance un achat chez ELI STORE ?","Une tasse porte le nom d’EDENLIFE. Comment raconter ce qu’elle contribue à financer, depuis sa fabrication jusqu’à un projet communautaire ?",
 "Le prix payé couvre d’abord des coûts. Pour une tasse, il peut s’agir de la fabrication, de l’impression, de l’emballage et de la livraison. L’engagement d’EDENLIFE porte sur 100 % des bénéfices nets de la boutique, une fois ses coûts déduits.",
 "Suivre l’argent jusqu’au projet","Un bilan utile pourrait présenter les ventes, les dépenses et le montant disponible, puis nommer les actions soutenues. Si une partie finance un atelier, les lecteurs devraient pouvoir comprendre ce qui a été fourni et comment les participants l’ont utilisé.",
 "La collection actuelle illustre le projet. Une demande de prix permet de manifester son intérêt sans effectuer d’achat. Avant la première vente, une question mérite déjà d’être posée aux membres. Quelles informations voudriez-vous retrouver dans ce bilan ?"],
 en:["Social enterprise","What would an ELI STORE purchase fund?","A mug carries the EDENLIFE name. How could we trace its contribution from production to a community project?",
 "A purchase covers costs such as manufacturing, printing, packaging and shipping. EDENLIFE pledges 100% of the store’s net profits after costs to community action and sustainable development worldwide.",
 "Follow the money to the project","A useful report could list sales, expenses and available funds, then identify the activities supported. If funds went to a workshop, readers should be able to see what was provided and how participants used it.",
 "The collection is illustrative. Requesting a price expresses interest without making a purchase. Before the first sale, what information would you want to see in that report?"],
 es:["Economía solidaria","¿Qué financiaría una compra en ELI STORE?","Una taza lleva el nombre de EDENLIFE. ¿Cómo seguir su contribución desde la fabricación hasta un proyecto comunitario?",
 "El precio cubre costes como la fabricación, la impresión, el embalaje y el envío. EDENLIFE se compromete a destinar el 100 % de los beneficios netos de la tienda a la acción comunitaria y al desarrollo sostenible en todo el mundo.",
 "Seguir el dinero hasta el proyecto","Un informe útil podría incluir ventas, gastos y fondos disponibles, e identificar las actividades apoyadas. Si se financia un taller, conviene explicar qué recibieron los participantes y cómo lo utilizaron.",
 "La colección es ilustrativa. Solicitar un precio expresa interés sin realizar una compra. Antes de la primera venta, ¿qué le gustaría encontrar en ese informe?"]}
];
