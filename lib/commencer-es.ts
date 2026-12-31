import { COMMENCER_EN } from "@/lib/commencer-en";
import { upgradeStepOrder, type CommencerContent } from "@/lib/commencer-shared";

/**
 * Spanish content for /empezar. Like /start: static, same structure and same option ids as the
 * French flow, so personalisation keeps working. The words of the mini-lesson carry the meaning
 * the course already gives them in Spanish (lib/i18n/content-i18n.ts). No offers after the
 * purchase: the add-on products are French.
 */
const ES: CommencerContent = {
  accentColor: "#6967FB",
  steps: [
    { type: "splash", arabic: "قُرْآن", brand: "QURANLAB", tagline: "ENTIENDE EL CORÁN" },
    { type: "welcome", headline: "Salam alaykum, ¡soy Koji!", tagline: "Entiende **por fin**\nlo que recitas.", cta: "Continuar", signinText: "¿Ya tienes cuenta?", signinCta: "Iniciar sesión" },
    { type: "question", id: "why", headline: "¿Por qué quieres entender el Corán?", sub: "Puedes elegir varias", multi: true, options: [
      { id: "prayer", label: "Sentir mi oración", icon: "hands" },
      { id: "recite", label: "Entender lo que recito", icon: "book-open" },
      { id: "closer", label: "Acercarme a Allah", icon: "moon-star" },
      { id: "read", label: "Leer el Corán sin traducción", icon: "sparkles" },
      { id: "kids", label: "Transmitirlo a mis hijos", icon: "baby" },
      { id: "other", label: "Otro motivo", icon: "more" },
    ] },
    { type: "question", id: "pain", headline: "No entender, ¿qué cambia en tu día a día?", sub: "Puedes elegir varias", multi: true, options: [
      { id: "empty", label: "Recito sin sentir nada", icon: "heart" },
      { id: "demot", label: "Pierdo las ganas de leer el Corán", icon: "book" },
      { id: "memo", label: "Me cuesta memorizar suras", icon: "bookmark" },
      { id: "far", label: "Me siento lejos de mi fe", icon: "moon" },
      { id: "talk", label: "No me atrevo a participar en las conversaciones", icon: "message" },
    ] },
    { type: "chart", headline: "Empiezas por las palabras más frecuentes", chartLabel: "Tu progreso", brandLabel: "Quranlab", othersLabel: "Otros métodos", xStart: "Mes 0", xEnd: "Mes 1", checkTitle: "Quranlab te ayudará a", checklist: [
      "Entender lo que dices en tu oración",
      "Reconocer las 500 palabras que forman el 85 % del Corán",
      "Recordarlas con repasos espaciados",
      "Avanzar unos minutos al día",
    ] },
    { type: "question", id: "gender", headline: "Eres…", sub: "Para adaptar tu recorrido.", multi: false, options: [ { id: "m", label: "Hombre" }, { id: "f", label: "Mujer" } ] },
    { type: "question", id: "level", headline: "¿Cuál es tu nivel de árabe coránico?", sub: "Quranlab adapta las lecciones a tu nivel.", multi: false, options: [
      { id: "l1", label: "Empiezo desde cero", icon: "signal-0" }, { id: "l2", label: "Conozco algunas palabras", icon: "signal-1" }, { id: "l3", label: "Reconozco palabras en las suras", icon: "signal-2" },
      { id: "l4", label: "Entiendo versículos sencillos", icon: "signal-3" }, { id: "l5", label: "Entiendo la mayoría de los versículos", icon: "signal-4" },
    ] },
    { type: "question", id: "alphabet", headline: "¿Sabes leer árabe?", multi: false, options: [ { id: "yes", label: "Sí, leo árabe", icon: "thumbs-up" }, { id: "no", label: "Todavía no (leo en fonética)", icon: "thumbs-down" } ] },
    { type: "question", id: "blockers", headline: "¿Qué te frenó en el pasado?", sub: "Puedes elegir varias", multi: true, options: [
      { id: "time", label: "Falta de tiempo", icon: "clock" }, { id: "method", label: "Ningún método ni estructura", icon: "layers" }, { id: "busy", label: "Demasiadas ocupaciones (trabajo / estudios)", icon: "laptop" },
      { id: "consist", label: "Falta de constancia", icon: "repeat" }, { id: "hard", label: "El árabe me parecía muy difícil", icon: "puzzle" }, { id: "other", label: "Otra cosa", icon: "plus" },
    ] },
    { type: "question", id: "when", headline: "¿Cuándo quieres practicar?", sub: "Te enviaremos el recordatorio en el momento justo.", multi: false, options: [
      { id: "morning", label: "Por la mañana", icon: "sunrise" }, { id: "prayer", label: "Después de una oración", icon: "moon-star" }, { id: "evening", label: "Por la noche", icon: "sunset" }, { id: "any", label: "En un rato libre", icon: "coffee" },
    ] },
    { type: "time", headline: "¿Cuánto tiempo al día?", goalLabel: "Tu objetivo", aloneLabel: "Por tu cuenta", xStart: "Ahora", xEnd: "3 meses", placeholder: "Elige una duración para ver cuándo entenderás el 85 % del Corán.", sentence: "Con {min} min al día, entenderás el 85 % del Corán **en {weeks} semanas**.", options: [
      { minutes: 5, label: "5 min", weeks: 10 }, { minutes: 15, label: "15 min", weeks: 8 }, { minutes: 30, label: "30 min", weeks: 6 }, { minutes: 45, label: "45 min+", weeks: 5 },
    ] },
    { type: "social", headline: "Por fin entienden su oración", rating: "4,9", ratingSub: "Más de 1.500 alumnos", sub: "Esto es lo que dicen", reviews: [
      { initials: "OM", name: "Omar", text: "Recité sin entender nada durante 15 años. En pocos días ya reconozco palabras en mi oración. Lo cambió todo." },
      { initials: "NA", name: "Nayah", text: "Por fin SÉ lo que digo cuando rezo. Es la forma más sencilla que he encontrado. Barak Allah fikum." },
      { initials: "YA", name: "Yassine", text: "Unos minutos al día y Al-Fatiha cobró todo su sentido. 100 % recomendable." },
    ], lockSeconds: 2.5 },
    { type: "loader", headline: "Creando tu plan personalizado", captions: ["Seleccionando las palabras más frecuentes…", "Ajustándolo a tu nivel…", "Preparando tus primeras lecciones…"], durationMs: 7000 },
    { type: "plan", headline: "Tu plan personalizado está listo", journeyTitle: "Camino del Corán", levelPill: "Nivel {level} · {levelLabel}", yourPlanLabel: "TU PLAN", minutesLabel: "al día", dateLabel: "tu objetivo", rows: [
      { icon: "target", label: "Objetivo", text: "Entender cada palabra de tu oración" },
      { icon: "wrench", label: "Tu ritmo", text: "Lecciones de {min} minutos que caben en tu día" },
      { icon: "bell", label: "Tu recordatorio", text: "{when}" },
      { icon: "layers", label: "En el programa", text: "Las palabras de tu oración y, después, los versículos" },
    ], cta: "Empezar mi plan" },
    { type: "email", headline: "Recibe tu plan personalizado por correo", sub: "También te enviaremos tu recordatorio {when} para mantener el hábito.", placeholder: "tu@correo.com", cta: "Enviarme mi plan", note: "Sin spam · cancela en 1 clic", skip: "Omitir" },
    { type: "lesson", headline: "Tu primera lección, ahora mismo", sub: "Tres palabras que ya recitas. Encuentra su significado.", cards: [
      { arabic: "رَبِّ", translit: "Rabb", fr: "Señor", choices: ["Señor", "Luz", "Camino"] },
      { arabic: "ٱلرَّحِيمِ", translit: "ar-Rahîm", fr: "El Muy Misericordioso", choices: ["El Todopoderoso", "El Muy Misericordioso", "El Creador"] },
      { arabic: "ٱلْحَمْدُ", translit: "al-hamd", fr: "La alabanza", choices: ["La oración", "La alabanza", "El perdón"] },
    ], doneHeadline: "Acabas de entender 3 palabras del Corán", doneSub: "Te quedan 497 por descubrir.", cta: "Continuar" },
  ],
  paywall: {
    badge: "Oferta de lanzamiento",
    title: "Desbloquea **todo Quranlab**, para siempre",
    subtitle: "Un solo pago de {price}. Sin suscripción, nunca.",
    perks: [
      { icon: "unlock", title: "Las 500 palabras que forman el 85 % del Corán", text: "Todas las lecciones y todos los niveles, desbloqueados al instante." },
      { icon: "target", title: "Tu plan personalizado", text: "El recorrido que acabamos de crear, ajustado a tu nivel." },
      { icon: "layers", title: "Ejercicios ilimitados", text: "Quiz, anagramas y repasos espaciados para que las palabras se queden." },
      { icon: "bell", title: "Tu recordatorio diario", text: "Un pequeño aviso {when} para mantener el hábito." },
    ],
    amountCents: 1499,
    priceLabel: "14,99 €",
    compareLabel: "49 €",
    priceNote: "una sola vez",
    urgency: "Precio de lanzamiento reservado a los nuevos alumnos. Pronto subirá a 49 €.",
    reassurance: "Pago seguro · Acceso inmediato · Garantía de 30 días",
    cta: "Desbloquear mi acceso",
    finePrint: "Pago único de 14,99 €, cobrado una sola vez. Sin renovación automática.",
    guaranteeTitle: "Garantía de 30 días",
    guaranteeText: "Si en 30 días no reconoces más palabras en tu oración, basta con un correo y te devolvemos el dinero.",
    oneTimeChip: "Pago único",
    productName: "Acceso de por vida",
    payOnceLine: "Pagas una vez. Sin suscripción, nada que cancelar.",
    timelineToday: "Hoy",
    timelineMonth: "El mes que viene",
    timelineYear: "Dentro de 1 año",
    compareTitle: "Por qué merece la pena",
    compareThemLabel: "Una app de aprendizaje típica",
    compareThemValue: "{price} al mes, es decir, {year} al año",
    compareUsLabel: "Quranlab hoy",
    compareUsValue: "{price} una vez, para siempre",
    perksTitle: "Lo que desbloqueas",
    ratingValue: "4,9",
    ratingLabel: "Más de 1.500 alumnos",
    reviewText: "En pocos días ya reconozco palabras en mi oración. Y solo pagué una vez.",
    reviewName: "Omar",
    footerPoints: ["Pago único", "Sin suscripción", "Garantía 30 días"],
    paymentMethods: "Tarjeta, Apple Pay o Google Pay. Pago seguro con Stripe.",
  },
  merci: {
    title: "Tu acceso de por vida está activo, ¡barak Allah fik!",
    text: "Acabamos de enviarte un correo para **crear tu cuenta** y empezar tu plan. Mira también en la carpeta de spam.",
    cta: "Crear mi cuenta",
    sourceHeadline: "Una última cosa: ¿dónde oíste hablar de nosotros?",
    sourceOptions: [
      { id: "instagram", label: "Instagram", icon: "instagram" }, { id: "tiktok", label: "TikTok", icon: "music" }, { id: "youtube", label: "YouTube", icon: "youtube" },
      { id: "snapchat", label: "Snapchat", icon: "ghost" }, { id: "friend", label: "Un amigo o familiar", icon: "users" }, { id: "mosque", label: "Mezquita / comunidad", icon: "landmark" }, { id: "other", label: "Otro", icon: "more" },
    ],
  },
  upsell: COMMENCER_EN.upsell,
};

/** Same screen order as the French flow (mini-lesson early, reviews just before the offer). */
export const COMMENCER_ES: CommencerContent = { ...ES, steps: upgradeStepOrder(ES.steps) };
