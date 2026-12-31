/**
 * Tiny UI dictionary for /commencer strings that are not part of the admin
 * content. Plain module (no "use client") so server components can read it.
 */
export const CM_UI = {
  fr: {
    continue: "Continuer", beginner: "Débutant", everyDay: "chaque jour", redirect: "Redirection…", error: "Une erreur est survenue.", terms: "Conditions", privacy: "Confidentialité", thanks: "Merci ! 🙏", nothing: "Rien reçu d'ici quelques minutes ? Écris-nous à contact@quranlab.app.",
    back: "Retour", soundOn: "Activer le son", soundOff: "Couper le son", invalidEmail: "Adresse email invalide.",
    // Koji's reply once an answer is picked (by question id, then generic ones in rotation).
    react: {
      why: "Belle intention. On va y arriver ensemble.",
      pain: "Beaucoup ressentent la même chose. C'est exactement pour ça que Quranlab existe.",
      gender: "C'est noté !",
      level: "Parfait, je règle les leçons sur ton niveau.",
      alphabet_yes: "Super, on avancera encore plus vite.",
      alphabet_no: "Aucun souci : la phonétique est affichée sous chaque mot.",
      blockers: "Bonne nouvelle : quelques minutes par jour suffisent.",
      when: "Noté, c'est ton créneau.",
    } as Record<string, string>,
    reactGeneric: ["Bien noté !", "Parfait.", "Merci, je m'en souviens."],
    lesson: {
      firstAsk: "Tu récites ce mot dans ta prière. **Que veut-il dire ?**", firstSub: "3 mots, moins d'une minute.", signin: "Se connecter",
      askNext: "Et celui-ci ?", answers: "Réponses", listen: "Écouter",
      right: "Exact !", almost: "Presque !", answerWas: "Réponse :",
      inFatiha: "Al-Fatiha, verset {n}", totalXp: "Total XP", xp: "XP",
      streakTitle: "Ta série commence", streakCount: "jour de série",
      fact: "Ces mots sont dans Al-Fatiha. Tu les récites au moins **17 fois par jour** en priant, et maintenant tu les comprends.",
    },
    recap: "Tes {xp} XP, tes {words} mots et ta série sont prêts à être enregistrés.",
    pay: { how: "Comment ça marche", today: "Tu paies {price}. Tout Quranlab est débloqué.", month: "{zero}. Rien à payer, rien à résilier.", year: "{zero}. Ton accès est toujours là.", versus: "Un abonnement à {month} par mois, c'est {year} par an. Ici, tu paies {price} une seule fois.", sheetTitle: "Paiement sécurisé", sheetSummary: "{product} · {price}, une seule fois", close: "Fermer", secured: "Paiement chiffré par Stripe", hosted: "Un souci ? Payer sur la page Stripe", hostedCta: "Payer sur la page Stripe", loadFailed: "Le formulaire de paiement n'a pas pu se charger.", retry: "Réessayer" },
    exit: {
      title: "Qu'est-ce qui te retient ?",
      sub: "Dis-le-moi franchement, je te réponds.",
      pay: "Débloquer pour {price}",
      free: "Commencer par la leçon gratuite",
      emailLabel: "Ton e-mail",
      emailCta: "Envoie-moi le lien",
      sent: "C'est noté. Tu recevras ton lien d'ici demain matin, au même prix.",
      sendFailed: "Ton adresse n'a pas pu être enregistrée. Écris-nous à contact@quranlab.app.",
      reasons: {
        free: "Je pensais que c'était gratuit",
        price: "C'est trop cher pour moi",
        doubt: "Je ne suis pas sûr que ça marche",
        trust: "Je n'ose pas payer ici",
        bug: "Le paiement n'a pas marché",
        later: "Pas maintenant",
      },
      answers: {
        free: {
          title: "Je comprends, on aurait pu le dire plus tôt.",
          text: ["La première leçon est gratuite. La suite est payante, mais **une seule fois** : {price}, sans abonnement, et c'est à toi pour toujours.", "Tu viens déjà de comprendre {words} mots du Coran. Il en reste moins de 500 pour en reconnaître 85 %.", "{guarantee}"],
        },
        price: {
          title: "{price}, une seule fois dans ta vie.",
          text: ["Étalé sur un an, ça fait environ **{day} par jour**. Et l'année d'après, tu ne paies plus rien.", "{guarantee}"],
        },
        doubt: {
          title: "Alors essaie, et juge par toi-même.",
          text: ["Tu viens de comprendre {words} mots en quelques instants. Toute la méthode est là : peu de mots, ceux qui reviennent le plus, revus au bon moment.", "{guarantee}"],
        },
        trust: {
          title: "Tu as raison de faire attention.",
          text: ["Le paiement passe par **Stripe**, utilisé par des millions d'entreprises. Ton numéro de carte ne nous est jamais transmis.", "Une question ? On te répond à contact@quranlab.app.", "{guarantee}"],
        },
        bug: {
          title: "Désolé pour ça ! Essaie par ici.",
          text: ["La page de paiement de Stripe s'ouvre à part et fonctionne mieux sur certains téléphones. Même prix, même accès.", "Ça bloque encore ? Écris-nous à contact@quranlab.app."],
        },
        later: {
          title: "Pas de souci. Je te garde ta place ?",
          text: ["Laisse-moi ton e-mail : je t'envoie un lien pour reprendre ici, **au même prix**. Un seul message, pas plus."],
        },
      },
    },
    planReady: "Plan prêt",
  },
  en: {
    continue: "Continue", beginner: "Beginner", everyDay: "every day", redirect: "Redirecting…", error: "Something went wrong.", terms: "Terms", privacy: "Privacy", thanks: "Thank you! 🙏", nothing: "Nothing after a few minutes? Write to us at contact@quranlab.app.",
    back: "Back", soundOn: "Turn sound on", soundOff: "Turn sound off", invalidEmail: "Invalid email address.",
    react: {
      why: "A beautiful intention. We'll get there together.",
      pain: "Many people feel the same. That is exactly why Quranlab exists.",
      gender: "Noted!",
      level: "Perfect, I'll set the lessons to your level.",
      alphabet_yes: "Great, we'll move even faster.",
      alphabet_no: "No problem: the phonetics are shown under every word.",
      blockers: "Good news: a few minutes a day is enough.",
      when: "Noted, that's your slot.",
    } as Record<string, string>,
    reactGeneric: ["Got it!", "Perfect.", "Thanks, I'll remember that."],
    lesson: {
      firstAsk: "You say this word in your prayer. **What does it mean?**", firstSub: "3 words, under a minute.", signin: "Sign in",
      askNext: "And this one?", answers: "Answers", listen: "Listen",
      right: "Correct!", almost: "Almost!", answerWas: "Answer:",
      inFatiha: "Al-Fatiha, verse {n}", totalXp: "Total XP", xp: "XP",
      streakTitle: "Your streak begins", streakCount: "day streak",
      fact: "These words are in Al-Fatiha. You recite them at least **17 times a day** when you pray, and now you understand them.",
    },
    recap: "Your {xp} XP, your {words} words and your streak are ready to be saved.",
    pay: { how: "How it works", today: "You pay {price}. All of Quranlab is unlocked.", month: "{zero}. Nothing to pay, nothing to cancel.", year: "{zero}. Your access is still there.", versus: "A subscription at {month} a month is {year} a year. Here, you pay {price} once.", sheetTitle: "Secure payment", sheetSummary: "{product} · {price}, one time", close: "Close", secured: "Payment encrypted by Stripe", hosted: "Trouble? Pay on the Stripe page", hostedCta: "Pay on the Stripe page", loadFailed: "The payment form could not load.", retry: "Try again" },
    exit: {
      title: "What's holding you back?",
      sub: "Tell me honestly, I'll answer.",
      pay: "Unlock for {price}",
      free: "Start with the free lesson",
      emailLabel: "Your email",
      emailCta: "Send me the link",
      sent: "Noted. You'll get your link by tomorrow morning, at the same price.",
      sendFailed: "Your address could not be saved. Write to us at contact@quranlab.app.",
      reasons: {
        free: "I thought it was free",
        price: "It's too expensive for me",
        doubt: "I'm not sure it works",
        trust: "I'm wary of paying here",
        bug: "The payment didn't work",
        later: "Not right now",
      },
      answers: {
        free: {
          title: "I understand, we could have said so earlier.",
          text: ["The first lesson is free. The rest is paid, but **only once**: {price}, no subscription, and it's yours forever.", "You have already understood {words} words of the Qur'an. Fewer than 500 are left to recognise 85% of it.", "{guarantee}"],
        },
        price: {
          title: "{price}, once in your life.",
          text: ["Spread over a year, that's about **{day} a day**. And the year after, you pay nothing more.", "{guarantee}"],
        },
        doubt: {
          title: "Then try it, and judge for yourself.",
          text: ["You just understood {words} words in a few moments. That is the whole method: few words, the most frequent ones, reviewed at the right time.", "{guarantee}"],
        },
        trust: {
          title: "You're right to be careful.",
          text: ["The payment goes through **Stripe**, used by millions of businesses. Your card number is never passed on to us.", "A question? We answer at contact@quranlab.app.", "{guarantee}"],
        },
        bug: {
          title: "Sorry about that! Try this way.",
          text: ["Stripe's payment page opens on its own and works better on some phones. Same price, same access.", "Still stuck? Write to us at contact@quranlab.app."],
        },
        later: {
          title: "No problem. Shall I keep your place?",
          text: ["Leave me your email: I'll send you a link to pick up here, **at the same price**. One message, no more."],
        },
      },
    },
    planReady: "Plan ready",
  },
  es: {
    continue: "Continuar", beginner: "Principiante", everyDay: "cada día", redirect: "Redirigiendo…", error: "Ha ocurrido un error.", terms: "Condiciones", privacy: "Privacidad", thanks: "¡Gracias! 🙏", nothing: "¿Nada en unos minutos? Escríbenos a contact@quranlab.app.",
    back: "Atrás", soundOn: "Activar el sonido", soundOff: "Silenciar", invalidEmail: "Correo electrónico no válido.",
    react: {
      why: "Hermosa intención. Lo lograremos juntos.",
      pain: "Mucha gente siente lo mismo. Para eso existe Quranlab.",
      gender: "¡Anotado!",
      level: "Perfecto, ajusto las lecciones a tu nivel.",
      alphabet_yes: "Genial, avanzaremos aún más rápido.",
      alphabet_no: "Sin problema: la fonética aparece bajo cada palabra.",
      blockers: "Buena noticia: bastan unos minutos al día.",
      when: "Anotado, ese es tu momento.",
    } as Record<string, string>,
    reactGeneric: ["¡Anotado!", "Perfecto.", "Gracias, lo recordaré."],
    lesson: {
      firstAsk: "Recitas esta palabra en tu oración. **¿Qué significa?**", firstSub: "3 palabras, menos de un minuto.", signin: "Iniciar sesión",
      askNext: "¿Y esta?", answers: "Respuestas", listen: "Escuchar",
      right: "¡Correcto!", almost: "¡Casi!", answerWas: "Respuesta:",
      inFatiha: "Al-Fatiha, versículo {n}", totalXp: "XP total", xp: "XP",
      streakTitle: "Tu racha empieza", streakCount: "día de racha",
      fact: "Estas palabras están en Al-Fatiha. Las recitas al menos **17 veces al día** al rezar, y ahora las entiendes.",
    },
    recap: "Tus {xp} XP, tus {words} palabras y tu racha están listos para guardarse.",
    pay: { how: "Cómo funciona", today: "Pagas {price}. Todo Quranlab queda desbloqueado.", month: "{zero}. Nada que pagar, nada que cancelar.", year: "{zero}. Tu acceso sigue ahí.", versus: "Una suscripción de {month} al mes son {year} al año. Aquí pagas {price} una sola vez.", sheetTitle: "Pago seguro", sheetSummary: "{product} · {price}, una sola vez", close: "Cerrar", secured: "Pago cifrado por Stripe", hosted: "¿Algún problema? Pagar en la página de Stripe", hostedCta: "Pagar en la página de Stripe", loadFailed: "No se pudo cargar el formulario de pago.", retry: "Reintentar" },
    exit: {
      title: "¿Qué te frena?",
      sub: "Dímelo con franqueza, te respondo.",
      pay: "Desbloquear por {price}",
      free: "Empezar con la lección gratuita",
      emailLabel: "Tu correo",
      emailCta: "Envíame el enlace",
      sent: "Anotado. Recibirás tu enlace de aquí a mañana por la mañana, al mismo precio.",
      sendFailed: "No se pudo guardar tu correo. Escríbenos a contact@quranlab.app.",
      reasons: {
        free: "Pensaba que era gratis",
        price: "Es demasiado caro para mí",
        doubt: "No estoy seguro de que funcione",
        trust: "No me atrevo a pagar aquí",
        bug: "El pago no funcionó",
        later: "Ahora no",
      },
      answers: {
        free: {
          title: "Lo entiendo, podríamos haberlo dicho antes.",
          text: ["La primera lección es gratuita. El resto es de pago, pero **una sola vez**: {price}, sin suscripción, y es tuyo para siempre.", "Ya has entendido {words} palabras del Corán. Quedan menos de 500 para reconocer el 85 %.", "{guarantee}"],
        },
        price: {
          title: "{price}, una sola vez en la vida.",
          text: ["Repartido en un año, son unos **{day} al día**. Y al año siguiente ya no pagas nada.", "{guarantee}"],
        },
        doubt: {
          title: "Entonces prueba y juzga tú mismo.",
          text: ["Acabas de entender {words} palabras en unos instantes. Ese es el método: pocas palabras, las más frecuentes, repasadas en el momento justo.", "{guarantee}"],
        },
        trust: {
          title: "Haces bien en tener cuidado.",
          text: ["El pago pasa por **Stripe**, utilizado por millones de empresas. Nunca recibimos tu número de tarjeta.", "¿Una pregunta? Te respondemos en contact@quranlab.app.", "{guarantee}"],
        },
        bug: {
          title: "¡Lo siento! Prueba por aquí.",
          text: ["La página de pago de Stripe se abre aparte y funciona mejor en algunos teléfonos. Mismo precio, mismo acceso.", "¿Sigue sin funcionar? Escríbenos a contact@quranlab.app."],
        },
        later: {
          title: "No pasa nada. ¿Te guardo el sitio?",
          text: ["Déjame tu correo: te envío un enlace para continuar aquí, **al mismo precio**. Un solo mensaje, no más."],
        },
      },
    },
    planReady: "Plan listo",
  },
} as const;
export type CmLocale = keyof typeof CM_UI;
export type CmUi = (typeof CM_UI)[CmLocale];
