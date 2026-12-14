import type { Locale } from "./locales";
import { ADDED_TITLES, ADDED_WORDS } from "./content-i18n-additions";

/**
 * Runtime translation of the *course content* that lives in the database in
 * French (seeded from scripts/vocabulary-data.ts): unit/list titles &
 * descriptions, the meaning of each Arabic word, and the generated exercise
 * question templates. Applied at the query layer so every screen shows the
 * content in the user's language without changing the stored data.
 *
 * Keyed by the exact French source string → { en, es }.
 */
type Tr = { en: string; es: string };

const TITLES: Record<string, Tr> = {
  // Course
  "Vocabulaire du Coran": { en: "Qur'anic Vocabulary", es: "Vocabulario del Corán" },
  // Units + descriptions
  "Partie I : Les Fondements": { en: "Part I: The Foundations", es: "Parte I: Los Fundamentos" },
  "0% à 50% du Coran": { en: "0% to 50% of the Qur'an", es: "0% a 50% del Corán" },
  "Partie II : Noms et Adjectifs": { en: "Part II: Nouns and Adjectives", es: "Parte II: Nombres y Adjetivos" },
  "50% à 65% du Coran": { en: "50% to 65% of the Qur'an", es: "50% a 65% del Corán" },
  "Partie III : Les Formes Verbales": { en: "Part III: The Verb Forms", es: "Parte III: Las Formas Verbales" },
  "65% à 85% du Coran": { en: "65% to 85% of the Qur'an", es: "65% a 85% del Corán" },
  // List titles
  "Pronoms Démonstratifs": { en: "Demonstrative Pronouns", es: "Pronombres Demostrativos" },
  "Négations & Exceptions": { en: "Negations & Exceptions", es: "Negaciones y Excepciones" },
  "Mots Interrogatifs": { en: "Interrogatives", es: "Palabras Interrogativas" },
  "Prépositions": { en: "Prepositions", es: "Preposiciones" },
  "Particules": { en: "Particles", es: "Partículas" },
  "Connecteurs": { en: "Connectors", es: "Conectores" },
  "Divers": { en: "Miscellaneous", es: "Varios" },
  "Noms & Attributs d'Allah": { en: "Names & Attributes of Allah", es: "Nombres y Atributos de Allah" },
  "Attributs / Adjectifs": { en: "Attributes / Adjectives", es: "Atributos / Adjetivos" },
  "Prophètes & Messagers": { en: "Prophets & Messengers", es: "Profetas y Mensajeros" },
  "Signes & Bénédictions": { en: "Signs & Blessings", es: "Signos y Bendiciones" },
  "Deen": { en: "Deen", es: "Deen" },
  "Foi": { en: "Faith", es: "Fe" },
  "Actes": { en: "Deeds", es: "Actos" },
  "Le Dernier Jour": { en: "The Last Day", es: "El Último Día" },
  "La Vie Présente": { en: "The Present Life", es: "La Vida Presente" },
  "Proches": { en: "Relatives", es: "Allegados" },
  "Divers (Noms)": { en: "Miscellaneous (Nouns)", es: "Varios (Nombres)" },
  "Pluriels Irréguliers": { en: "Irregular Plurals", es: "Plurales Irregulares" },
  "Forme II": { en: "Form II", es: "Forma II" },
  "Forme III": { en: "Form III", es: "Forma III" },
  "Forme IV": { en: "Form IV", es: "Forma IV" },
  "Forme V": { en: "Form V", es: "Forma V" },
  "Formes VI & VII": { en: "Forms VI & VII", es: "Formas VI y VII" },
  "Forme VIII": { en: "Form VIII", es: "Forma VIII" },
  "Formes IX & X": { en: "Forms IX & X", es: "Formas IX y X" },
  "Forme I - Partie 1": { en: "Form I - Part 1", es: "Forma I - Parte 1" },
  "Forme I - Partie 2": { en: "Form I - Part 2", es: "Forma I - Parte 2" },
  "Verbes Irréguliers - Partie 1": { en: "Irregular Verbs - Part 1", es: "Verbos Irregulares - Parte 1" },
  "Verbes Irréguliers - Partie 2": { en: "Irregular Verbs - Part 2", es: "Verbos Irregulares - Parte 2" },
};

const QUESTIONS: Record<string, Tr> = {
  "Découvrez les mots": { en: "Discover the words", es: "Descubre las palabras" },
  "Reliez chaque mot arabe à sa traduction": {
    en: "Match each Arabic word to its translation",
    es: "Une cada palabra árabe con su traducción",
  },
  "Quelle est la traduction de ce mot ?": {
    en: "What is the translation of this word?",
    es: "¿Cuál es la traducción de esta palabra?",
  },
  "Cette traduction est-elle correcte ?": {
    en: "Is this translation correct?",
    es: "¿Es correcta esta traducción?",
  },
  "Reconstituez le mot arabe": { en: "Reconstruct the Arabic word", es: "Reconstruye la palabra árabe" },
  "Trouvez le mot arabe correspondant": {
    en: "Find the matching Arabic word",
    es: "Encuentra la palabra árabe correspondiente",
  },
  "Choisissez la bonne traduction": { en: "Choose the right translation", es: "Elige la traducción correcta" },
  "Mémorise le mot puis choisis sa traduction": {
    en: "Memorize the word, then choose its translation",
    es: "Memoriza la palabra y luego elige su traducción",
  },
  "Parie sur ta confiance !": {
    en: "Do you know this word?",
    es: "¿Conoces esta palabra?",
  },
  "Trouve la paire incorrecte": {
    en: "Find the wrong pair",
    es: "Encuentra la pareja falsa",
  },
  "Trouve la traduction du contraire": {
    en: "What is the opposite of this word?",
    es: "¿Cuál es el contrario de esta palabra?",
  },
  // NB: VRAI/FAUX option values are intentionally NOT translated here — the
  // VraiFaux exercise looks options up by their canonical "VRAI"/"FAUX" text
  // and localizes the button labels in the component instead.
  // Lesson title suffixes
  Flashcards: { en: "Flashcards", es: "Tarjetas" },
  "Révision": { en: "Review", es: "Repaso" },
};

/**
 * French wording of the generated questions. The stored templates mix "vous" and "tu"; the
 * app speaks to the learner as "tu" everywhere, so they are reworded when shown.
 */
const FR_QUESTIONS: Record<string, string> = {
  "Découvrez les mots": "Découvre ces mots",
  "Reliez chaque mot arabe à sa traduction": "Relie chaque mot à sa traduction",
  "Reconstituez le mot arabe": "Reconstitue le mot en arabe",
  "Trouvez le mot arabe correspondant": "Trouve le mot arabe qui correspond",
  "Choisissez la bonne traduction": "Choisis la bonne traduction",
  "Trouve la paire incorrecte": "Trouve la paire fausse",
  "Trouve la traduction du contraire": "Quel est le contraire de ce mot ?",
  "Parie sur ta confiance !": "Tu connais ce mot ?",
};

const WORDS: Record<string, Tr> = {
  // — Pronoms Démonstratifs —
  "Ceci (Masculin)": { en: "This (masculine)", es: "Este (masculino)" },
  "Cela / Celui-là (Masculin)": { en: "That / That one (masculine)", es: "Eso / Aquel (masculino)" },
  "Celle-ci (Féminin)": { en: "This one (feminine)", es: "Esta (femenino)" },
  "Celle-là (Féminin)": { en: "That one (feminine)", es: "Aquella (femenino)" },
  "Ceux-ci / Celles-ci (Pluriel)": { en: "These (plural)", es: "Estos / Estas (plural)" },
  "Ceux-là / Celles-là (Pluriel)": { en: "Those (plural)", es: "Esos / Aquellos (plural)" },
  "Celui qui (Masculin)": { en: "The one who (masculine)", es: "El que (masculino)" },
  "Celle qui (Féminin)": { en: "The one who (feminine)", es: "La que (femenino)" },
  "Ceux qui (Pluriel masc.)": { en: "Those who (masc. plural)", es: "Los que (masc. plural)" },
  // — Négations & Exceptions —
  Oui: { en: "Yes", es: "Sí" },
  "Bien sûr / Si": { en: "Of course / Yes indeed", es: "Por supuesto / Sí" },
  "Absolument pas": { en: "Absolutely not", es: "En absoluto" },
  "Sauf / Excepté": { en: "Except", es: "Salvo / Excepto" },
  "Ne ... que / Rien d'autre que": { en: "Only / Nothing but", es: "Solo / Nada más que" },
  "Afin de ne pas": { en: "So as not to", es: "Para no" },
  "Ne ... pas (Présent)": { en: "Not (present)", es: "No (presente)" },
  "Ne ... pas (Passé / Général)": { en: "Not (past / general)", es: "No (pasado / general)" },
  "Ne ... jamais (Futur)": { en: "Never (future)", es: "Nunca (futuro)" },
  "N'a pas (Passé)": { en: "Did not (past)", es: "No (pasado)" },
  "N'est pas (Masc. 3ème pers.)": { en: "Is not (3rd pers. masc.)", es: "No es (3.ª pers. masc.)" },
  "Tu n'es pas (Masc. 2ème pers.)": { en: "You are not (2nd pers. masc.)", es: "Tú no eres (2.ª pers. masc.)" },
  "Autre que / Sans": { en: "Other than / Without", es: "Distinto de / Sin" },
  "En dehors de / À l'exclusion de": { en: "Apart from / To the exclusion of", es: "Fuera de / Con exclusión de" },
  // — Mots Interrogatifs —
  "Est-ce que": { en: "Is it that (question particle)", es: "¿Acaso?" },
  "Que / Quoi": { en: "What", es: "Qué" },
  Pourquoi: { en: "Why", es: "Por qué" },
  Qui: { en: "Who", es: "Quién" },
  Quand: { en: "When", es: "Cuándo" },
  "Où": { en: "Where", es: "Dónde" },
  Comment: { en: "How", es: "Cómo" },
  Combien: { en: "How many", es: "Cuánto" },
  "Quel / Lequel": { en: "Which", es: "Cuál" },
  "Comment / D'où": { en: "How / Whence", es: "Cómo / De dónde" },
  // — Prépositions —
  "Au-dessus / Sur": { en: "Above / On", es: "Encima / Sobre" },
  "Sous / En dessous": { en: "Under / Below", es: "Bajo / Debajo" },
  Droite: { en: "Right", es: "Derecha" },
  Gauche: { en: "Left", es: "Izquierda" },
  "Entre / Parmi": { en: "Between / Among", es: "Entre" },
  Devant: { en: "In front of", es: "Delante" },
  "Derrière / Successeur": { en: "Behind / Successor", es: "Detrás / Sucesor" },
  "Derrière / Au-delà": { en: "Behind / Beyond", es: "Detrás / Más allá" },
  "Autour de": { en: "Around", es: "Alrededor de" },
  "Où que / Partout où": { en: "Wherever", es: "Dondequiera que" },
  // — Particules —
  "Dans / Par / Avec": { en: "In / By / With", es: "En / Por / Con" },
  "Loin de / À propos de": { en: "Away from / About", es: "Lejos de / Acerca de" },
  "Dans / Durant": { en: "In / During", es: "En / Durante" },
  Comme: { en: "Like / As", es: "Como" },
  "Pour / À": { en: "For / To", es: "Para / A" },
  "De / Depuis": { en: "From / Since", es: "De / Desde" },
  Vers: { en: "Towards", es: "Hacia" },
  "Jusqu'à": { en: "Until", es: "Hasta" },
  "Sur / Au-dessus": { en: "On / Above", es: "Sobre / Encima" },
  Avec: { en: "With", es: "Con" },
  "Et / Par": { en: "And / By", es: "Y / Por" },
  // — Connecteurs —
  "Certes / Vraiment": { en: "Indeed / Truly", es: "Ciertamente / De verdad" },
  Que: { en: "That", es: "Que" },
  Si: { en: "If", es: "Si" },
  "Si (hypothèse)": { en: "If (hypothetical)", es: "Si (hipótesis)" },
  "Comme si": { en: "As if", es: "Como si" },
  Mais: { en: "But", es: "Pero" },
  "Quand / Lorsque": { en: "When", es: "Cuando" },
  "Si ce n'était": { en: "Were it not for", es: "Si no fuera por" },
  Avant: { en: "Before", es: "Antes" },
  "Après": { en: "After", es: "Después" },
  "Puis / Ensuite": { en: "Then / Next", es: "Luego / Después" },
  // — Divers —
  "Doté de / Appartenant à": { en: "Possessor of / Belonging to", es: "Dotado de / Perteneciente a" },
  "Famille / Gens de": { en: "Family / People of", es: "Familia / Gente de" },
  "Oh! / Ne vont-ils pas": { en: "Oh! / Will they not", es: "¡Oh! / ¿Acaso no?" },
  "Quel excellent": { en: "How excellent", es: "Qué excelente" },
  "Quel pire": { en: "How wretched", es: "Qué peor" },
  "Pareil à / Comme": { en: "Similar to / Like", es: "Igual a / Como" },
  Ou: { en: "Or", es: "O" },
  "Certains / Une partie": { en: "Some / A part", es: "Algunos / Una parte" },
  "Chaque / Tout": { en: "Each / Every", es: "Cada / Todo" },
  "Peut-être": { en: "Perhaps", es: "Quizás" },
  "Ô!": { en: "O!", es: "¡Oh!" },
  "Auprès de / Chez": { en: "With / At", es: "Junto a / En casa de" },
  // — Noms & Attributs d'Allah —
  Seigneur: { en: "Lord", es: "Señor" },
  "Le Tout Miséricordieux": { en: "The Most Gracious", es: "El Todo Misericordioso" },
  "Le Très Miséricordieux": { en: "The Most Merciful", es: "El Muy Misericordioso" },
  "Le Puissant": { en: "The Almighty", es: "El Poderoso" },
  "Le Sage": { en: "The Wise", es: "El Sabio" },
  "Le Grand Pardonneur": { en: "The Great Forgiver", es: "El Gran Perdonador" },
  "Le Clément": { en: "The Forbearing", es: "El Clemente" },
  "L'Immense": { en: "The Magnificent", es: "El Inmenso" },
  "Le Très-Haut": { en: "The Most High", es: "El Altísimo" },
  "L'Omniscient": { en: "The All-Knowing", es: "El Omnisciente" },
  "Le Parfaitement Connaisseur": { en: "The All-Aware", es: "El Perfecto Conocedor" },
  "L'Audiant": { en: "The All-Hearing", es: "El que todo lo oye" },
  "Le Clairvoyant": { en: "The All-Seeing", es: "El que todo lo ve" },
  "Le Reconnaissant": { en: "The Appreciative", es: "El Agradecido" },
  "L'Omnipotent": { en: "The All-Powerful", es: "El Omnipotente" },
  "Le Garant": { en: "The Trustee", es: "El Garante" },
  "Le Secoureur": { en: "The Helper", es: "El Auxiliador" },
  "Le Digne de louange": { en: "The Praiseworthy", es: "El Digno de alabanza" },
  "L'Accueillant au repentir": { en: "The Acceptor of repentance", es: "El que acoge el arrepentimiento" },
  // — Attributs / Adjectifs —
  Premier: { en: "First", es: "Primero" },
  Dernier: { en: "Last", es: "Último" },
  Proche: { en: "Near", es: "Cercano" },
  Loin: { en: "Far", es: "Lejos" },
  "Dur / Plus dur": { en: "Hard / Harder", es: "Duro / Más duro" },
  "Grand / Plus grand": { en: "Great / Greater", es: "Grande / Mayor" },
  "Beaucoup / La plupart": { en: "Much / Most", es: "Mucho / La mayoría" },
  Rapide: { en: "Swift", es: "Rápido" },
  "Peu / Petit": { en: "Few / Little", es: "Poco / Pequeño" },
  "Noble / Généreux": { en: "Noble / Generous", es: "Noble / Generoso" },
  Gardien: { en: "Guardian", es: "Guardián" },
  Meilleur: { en: "Better / Best", es: "Mejor" },
  "Plus injuste": { en: "More unjust", es: "Más injusto" },
  "Plus digne": { en: "More worthy", es: "Más digno" },
  "Plus proche / Plus bas": { en: "Nearer / Lower", es: "Más cercano / Más bajo" },
  // — Prophètes & Messagers —
  Messager: { en: "Messenger", es: "Mensajero" },
  "Prophète": { en: "Prophet", es: "Profeta" },
  "Digne de confiance": { en: "Trustworthy", es: "Digno de confianza" },
  Avertisseur: { en: "Warner", es: "Amonestador" },
  "Moïse": { en: "Moses", es: "Moisés" },
  Abraham: { en: "Abraham", es: "Abraham" },
  "Noé": { en: "Noah", es: "Noé" },
  Joseph: { en: "Joseph", es: "José" },
  "Jésus fils de Marie": { en: "Jesus son of Mary", es: "Jesús hijo de María" },
  Adam: { en: "Adam", es: "Adán" },
  Salomon: { en: "Solomon", es: "Salomón" },
  David: { en: "David", es: "David" },
  Aaron: { en: "Aaron", es: "Aarón" },
  "Ismaël": { en: "Ishmael", es: "Ismael" },
  Jonas: { en: "Jonah", es: "Jonás" },
  // — Signes & Bénédictions —
  "Signe / Verset": { en: "Sign / Verse", es: "Signo / Versículo" },
  "Le Coran": { en: "The Qur'an", es: "El Corán" },
  "L'Évangile": { en: "The Gospel", es: "El Evangelio" },
  "La Torah": { en: "The Torah", es: "La Torá" },
  "Bétail": { en: "Cattle", es: "Ganado" },
  Montagne: { en: "Mountain", es: "Montaña" },
  "Mer / Fleuve": { en: "Sea / River", es: "Mar / Río" },
  "Rivière": { en: "River", es: "Río" },
  Soleil: { en: "Sun", es: "Sol" },
  Lune: { en: "Moon", es: "Luna" },
  Nuit: { en: "Night", es: "Noche" },
  Jour: { en: "Day", es: "Día" },
  Terre: { en: "Earth", es: "Tierra" },
  "Cieux / Ciel": { en: "Heavens / Sky", es: "Cielos / Cielo" },
  "Bienfait / Grâce": { en: "Favor / Grace", es: "Favor / Gracia" },
  Eau: { en: "Water", es: "Agua" },
  // — Deen —
  Religion: { en: "Religion", es: "Religión" },
  "Affaire / Commandement": { en: "Matter / Command", es: "Asunto / Orden" },
  "Prière": { en: "Prayer", es: "Oración" },
  "Aumône / Zakat": { en: "Alms / Zakat", es: "Limosna / Zakat" },
  "Vérité": { en: "Truth", es: "Verdad" },
  Faux: { en: "Falsehood", es: "Falso" },
  Louange: { en: "Praise", es: "Alabanza" },
  Sagesse: { en: "Wisdom", es: "Sabiduría" },
  "Piété": { en: "Piety", es: "Piedad" },
  "Témoin / Martyr": { en: "Witness / Martyr", es: "Testigo / Mártir" },
  "Évident / Clair": { en: "Evident / Clear", es: "Evidente / Claro" },
  Lumière: { en: "Light", es: "Luz" },
  Paix: { en: "Peace", es: "Paz" },
  "Royauté / Domination": { en: "Sovereignty / Dominion", es: "Realeza / Dominio" },
  "Preuve / Autorité": { en: "Proof / Authority", es: "Prueba / Autoridad" },
  // — Foi —
  "Dieu / Divinité": { en: "God / Deity", es: "Dios / Divinidad" },
  "Un / Quelqu'un": { en: "One / Someone", es: "Uno / Alguien" },
  "Associé / Partenaire": { en: "Associate / Partner", es: "Asociado / Compañero" },
  "L'Invisible": { en: "The Unseen", es: "Lo Invisible" },
  "L'Apparent / Témoignage": { en: "The Manifest / Testimony", es: "Lo Aparente / Testimonio" },
  "Trône": { en: "Throne", es: "Trono" },
  "Livre / Écriture": { en: "Book / Scripture", es: "Libro / Escritura" },
  Parole: { en: "Word", es: "Palabra" },
  Ange: { en: "Angel", es: "Ángel" },
  "Alliance / Pacte": { en: "Covenant / Pact", es: "Alianza / Pacto" },
  Permission: { en: "Permission", es: "Permiso" },
  "Satan / Diables": { en: "Satan / Devils", es: "Satán / Demonios" },
  // — Actes —
  "Actes / Actions": { en: "Deeds / Actions", es: "Actos / Acciones" },
  "Bonne action / Bien": { en: "Good deed", es: "Buena acción / Bien" },
  "Mauvaise action / Péché": { en: "Bad deed / Sin", es: "Mala acción / Pecado" },
  "Bien / Meilleur": { en: "Good / Better", es: "Bien / Mejor" },
  "Mal / Pire": { en: "Evil / Worse", es: "Mal / Peor" },
  "Péché": { en: "Sin", es: "Pecado" },
  "Faute / Grief": { en: "Fault / Blame", es: "Falta / Agravio" },
  Illicite: { en: "Forbidden", es: "Ilícito" },
  Licite: { en: "Lawful", es: "Lícito" },
  "Récit / Parole": { en: "Account / Speech", es: "Relato / Palabra" },
  "Bonne chose / Pur": { en: "Good thing / Pure", es: "Cosa buena / Puro" },
  "Récompense": { en: "Reward", es: "Recompensa" },
  // — Le Dernier Jour —
  "Ce jour-là": { en: "That day", es: "Ese día" },
  "Résurrection": { en: "Resurrection", es: "Resurrección" },
  "Une Heure": { en: "The Hour", es: "La Hora" },
  "Terme fixé": { en: "Appointed term", es: "Plazo fijado" },
  Compte: { en: "Reckoning", es: "Cuenta" },
  "L'Au-delà": { en: "The Hereafter", es: "El Más Allá" },
  "Pour toujours": { en: "Forever", es: "Para siempre" },
  "Feu de l'Enfer": { en: "Hellfire", es: "Fuego del Infierno" },
  "Géhenne": { en: "Hell (Jahannam)", es: "Gehena" },
  "Malheur à": { en: "Woe to", es: "Ay de" },
  "Châtiment / Punition": { en: "Punishment", es: "Castigo" },
  Douloureux: { en: "Painful", es: "Doloroso" },
  "Paradis / Jardins": { en: "Paradise / Gardens", es: "Paraíso / Jardines" },
  // — La Vie Présente —
  "Ce monde / La vie d'ici-bas": { en: "This world / Worldly life", es: "Este mundo / La vida terrenal" },
  "Les Mondes": { en: "The Worlds", es: "Los Mundos" },
  "Richesses / Biens": { en: "Wealth / Possessions", es: "Riquezas / Bienes" },
  "Maison / Kaaba": { en: "House / Kaaba", es: "Casa / Kaaba" },
  Demeure: { en: "Abode", es: "Morada" },
  "Provision / Jouissance": { en: "Provision / Enjoyment", es: "Provisión / Disfrute" },
  "Endroit / Lieu": { en: "Place", es: "Lugar" },
  "Ville / Cité": { en: "Town / City", es: "Ciudad" },
  "Chemin / Voie": { en: "Path / Way", es: "Camino / Vía" },
  "Mosquée": { en: "Mosque", es: "Mezquita" },
  "Épreuve": { en: "Trial", es: "Prueba" },
  Rencontre: { en: "Meeting", es: "Encuentro" },
  // — Proches —
  Parents: { en: "Parents", es: "Padres" },
  "Mère": { en: "Mother", es: "Madre" },
  "Père": { en: "Father", es: "Padre" },
  "Ancêtres": { en: "Ancestors", es: "Antepasados" },
  "Conjoint / Époux": { en: "Spouse / Husband", es: "Cónyuge / Esposo" },
  Homme: { en: "Man", es: "Hombre" },
  "Femme / Épouse": { en: "Woman / Wife", es: "Mujer / Esposa" },
  Descendance: { en: "Offspring", es: "Descendencia" },
  "Fils / Enfants": { en: "Son / Children", es: "Hijo / Hijos" },
  "Frères": { en: "Brothers", es: "Hermanos" },
  "Tuteur / Allié": { en: "Guardian / Ally", es: "Tutor / Aliado" },
  "Mâle": { en: "Male", es: "Varón" },
  "Femelle": { en: "Female", es: "Hembra" },
  // — Divers (Noms) —
  Visage: { en: "Face", es: "Rostro" },
  "Vue / Yeux": { en: "Sight / Eyes", es: "Vista / Ojos" },
  "Poitrine / Cœur": { en: "Chest / Heart", es: "Pecho / Corazón" },
  "Cœur": { en: "Heart", es: "Corazón" },
  "Âme": { en: "Soul", es: "Alma" },
  Force: { en: "Strength", es: "Fuerza" },
  "Gens / Peuple": { en: "People", es: "Gente / Pueblo" },
  "Nation / Communauté": { en: "Nation / Community", es: "Nación / Comunidad" },
  "Être humain": { en: "Human being", es: "Ser humano" },
  Serviteur: { en: "Servant", es: "Siervo" },
  Ennemi: { en: "Enemy", es: "Enemigo" },
  Criminels: { en: "Criminals", es: "Criminales" },
  // — Pluriels Irréguliers —
  "Chrétiens": { en: "Christians", es: "Cristianos" },
  Femmes: { en: "Women", es: "Mujeres" },
  Hommes: { en: "Men", es: "Hombres" },
  Os: { en: "Bones", es: "Huesos" },
  "Les morts": { en: "The dead", es: "Los muertos" },
  Mains: { en: "Hands", es: "Manos" },
  Yeux: { en: "Eyes", es: "Ojos" },
  "Conjoints / Épouses": { en: "Spouses / Wives", es: "Cónyuges / Esposas" },
  "Passions / Désirs": { en: "Passions / Desires", es: "Pasiones / Deseos" },
  "Intelligences / Esprits": { en: "Minds / Intellects", es: "Inteligencias / Mentes" },
  Portes: { en: "Doors", es: "Puertas" },
  Serments: { en: "Oaths", es: "Juramentos" },
  // — Forme II —
  Changer: { en: "To change", es: "Cambiar" },
  "Annoncer une bonne nouvelle": { en: "To give glad tidings", es: "Anunciar una buena nueva" },
  Clarifier: { en: "To make clear", es: "Aclarar" },
  Embellir: { en: "To beautify", es: "Embellecer" },
  Glorifier: { en: "To glorify", es: "Glorificar" },
  Soumettre: { en: "To subject", es: "Someter" },
  Confirmer: { en: "To confirm", es: "Confirmar" },
  "Châtier": { en: "To punish", es: "Castigar" },
  Enseigner: { en: "To teach", es: "Enseñar" },
  Avancer: { en: "To put forward", es: "Adelantar" },
  "Traiter de menteur": { en: "To deny / call a liar", es: "Tachar de mentiroso" },
  Informer: { en: "To inform", es: "Informar" },
  "Faire descendre": { en: "To send down", es: "Hacer descender" },
  Sauver: { en: "To save", es: "Salvar" },
  "Se détourner": { en: "To turn away", es: "Apartarse" },
  // — Forme III —
  Lutter: { en: "To strive", es: "Luchar" },
  Combattre: { en: "To fight", es: "Combatir" },
  Appeler: { en: "To call", es: "Llamar" },
  "Jouer l'hypocrite": { en: "To act hypocritically", es: "Actuar con hipocresía" },
  "Émigrer": { en: "To emigrate", es: "Emigrar" },
  // — Forme IV —
  Voir: { en: "To see", es: "Ver" },
  "Bien agir": { en: "To do good", es: "Obrar bien" },
  "Faire sortir": { en: "To bring out", es: "Hacer salir" },
  "Faire entrer": { en: "To bring in", es: "Hacer entrar" },
  Envoyer: { en: "To send", es: "Enviar" },
  "Se soumettre": { en: "To submit", es: "Someterse" },
  Associer: { en: "To associate", es: "Asociar" },
  "Réparer": { en: "To set right", es: "Reparar" },
  "Semer la corruption": { en: "To spread corruption", es: "Sembrar la corrupción" },
  "Réussir": { en: "To succeed", es: "Triunfar" },
  Avertir: { en: "To warn", es: "Advertir" },
  "Dépenser": { en: "To spend", es: "Gastar" },
  "Détruire": { en: "To destroy", es: "Destruir" },
  "Révéler": { en: "To reveal", es: "Revelar" },
  "Donner la vie": { en: "To give life", es: "Dar la vida" },
  // — Forme V —
  "Méditer": { en: "To ponder", es: "Meditar" },
  "Se rappeler": { en: "To remember", es: "Recordar" },
  "Placer sa confiance": { en: "To put one's trust", es: "Depositar la confianza" },
  "Devenir clair": { en: "To become clear", es: "Volverse claro" },
  Patienter: { en: "To wait patiently", es: "Esperar con paciencia" },
  "Reprendre l'âme": { en: "To take the soul", es: "Tomar el alma" },
  // — Formes VI & VII —
  "Être béni": { en: "To be blessed", es: "Ser bendito" },
  "S'interroger": { en: "To question one another", es: "Preguntarse" },
  Retourner: { en: "To return", es: "Volver" },
  Cesser: { en: "To cease", es: "Cesar" },
  // — Forme VIII —
  Diverger: { en: "To differ", es: "Divergir" },
  Suivre: { en: "To follow", es: "Seguir" },
  Prendre: { en: "To take", es: "Tomar" },
  "Craindre Allah": { en: "To fear Allah", es: "Temer a Allah" },
  "Être guidé": { en: "To be guided", es: "Ser guiado" },
  Chercher: { en: "To seek", es: "Buscar" },
  // — Formes IX & X —
  Noircir: { en: "To turn black", es: "Ennegrecer" },
  Blanchir: { en: "To turn white", es: "Blanquear" },
  Verdir: { en: "To turn green", es: "Verdecer" },
  "Se hâter": { en: "To hasten", es: "Apresurarse" },
  "Demander pardon": { en: "To seek forgiveness", es: "Pedir perdón" },
  "S'enorgueillir": { en: "To be arrogant", es: "Enorgullecerse" },
  "Se moquer": { en: "To mock", es: "Burlarse" },
  "Répondre": { en: "To respond", es: "Responder" },
  Pouvoir: { en: "To be able", es: "Poder" },
  "Être droit": { en: "To be upright", es: "Ser recto" },
  // — Forme I - Partie 1 —
  "Ouvrir / Juger": { en: "To open / judge", es: "Abrir / Juzgar" },
  "Envoyer / Ressusciter": { en: "To send / resurrect", es: "Enviar / Resucitar" },
  Faire: { en: "To make / do", es: "Hacer" },
  Rassembler: { en: "To gather", es: "Reunir" },
  "Élever": { en: "To raise", es: "Elevar" },
  Maudire: { en: "To curse", es: "Maldecir" },
  Secourir: { en: "To help", es: "Socorrer" },
  "Créer": { en: "To create", es: "Crear" },
  Tuer: { en: "To kill", es: "Matar" },
  Sortir: { en: "To go out", es: "Salir" },
  Entrer: { en: "To enter", es: "Entrar" },
  "Se prosterner": { en: "To prostrate", es: "Postrarse" },
  "Se souvenir": { en: "To remember", es: "Acordarse" },
  Pourvoir: { en: "To provide", es: "Proveer" },
  "Mécroire": { en: "To disbelieve", es: "Descreer" },
  // — Forme I - Partie 2 —
  Adorer: { en: "To worship", es: "Adorar" },
  "Prescrire / Écrire": { en: "To prescribe / write", es: "Prescribir / Escribir" },
  Regarder: { en: "To look", es: "Mirar" },
  "Frapper / Proposer": { en: "To strike / set forth", es: "Golpear / Proponer" },
  Endurer: { en: "To endure", es: "Soportar" },
  Comprendre: { en: "To understand", es: "Comprender" },
  "Être injuste": { en: "To be unjust", es: "Ser injusto" },
  "Posséder": { en: "To possess", es: "Poseer" },
  Pardonner: { en: "To forgive", es: "Perdonar" },
  Entendre: { en: "To hear", es: "Oír" },
  Savoir: { en: "To know", es: "Saber" },
  "Travailler / Agir": { en: "To work / act", es: "Trabajar / Actuar" },
  "Faire miséricorde": { en: "To have mercy", es: "Tener misericordia" },
  "Témoigner": { en: "To bear witness", es: "Testimoniar" },
  "Protéger": { en: "To protect", es: "Proteger" },
  // — Verbes Irréguliers - Partie 1 —
  "S'égarer": { en: "To go astray", es: "Extraviarse" },
  "Penser / Croire": { en: "To think / believe", es: "Pensar / Creer" },
  Toucher: { en: "To touch", es: "Tocar" },
  Demander: { en: "To ask", es: "Pedir" },
  Manger: { en: "To eat", es: "Comer" },
  Ordonner: { en: "To command", es: "Ordenar" },
  Vouloir: { en: "To will", es: "Querer" },
  Venir: { en: "To come", es: "Venir" },
  Dire: { en: "To say", es: "Decir" },
  "Être": { en: "To be", es: "Ser" },
  // — Verbes Irréguliers - Partie 2 —
  Trouver: { en: "To find", es: "Encontrar" },
  Promettre: { en: "To promise", es: "Prometer" },
  "Se repentir": { en: "To repent", es: "Arrepentirse" },
  Mourir: { en: "To die", es: "Morir" },
  Craindre: { en: "To fear", es: "Temer" },
  "Appeler / Invoquer": { en: "To call / invoke", es: "Llamar / Invocar" },
  "Décréter": { en: "To decree", es: "Decretar" },
  Suffire: { en: "To suffice", es: "Bastar" },
  Guider: { en: "To guide", es: "Guiar" },
  "Être satisfait": { en: "To be pleased", es: "Estar satisfecho" },
  Oublier: { en: "To forget", es: "Olvidar" },
};

// The original strings win over the added ones when a French label exists in both.
const CONTENT_TR: Record<string, Tr> = { ...ADDED_TITLES, ...ADDED_WORDS, ...TITLES, ...QUESTIONS, ...WORDS };

// Whitespace-normalized index so DB content that differs only by surrounding
// or collapsed spaces still resolves to a translation.
const norm = (s: string) => s.trim().replace(/\s+/g, " ");
const CONTENT_TR_NORM: Record<string, Tr> = {};
for (const [k, v] of Object.entries(CONTENT_TR)) CONTENT_TR_NORM[norm(k)] = v;

function lookup(text: string): Tr | undefined {
  return CONTENT_TR[text] ?? CONTENT_TR_NORM[norm(text)];
}

const PRATIQUE: Record<Locale, string> = { fr: "Pratique", en: "Practice", es: "Práctica" };

/** Translates one content segment (used for composite "A - B" titles). */
function translateSegment(seg: string, locale: Exclude<Locale, "fr">): string {
  const hit = lookup(seg);
  if (hit) return hit[locale];
  const m = seg.trim().match(/^Pratique\s+(\d+)$/);
  if (m) return `${PRATIQUE[locale]} ${m[1]}`;
  return seg;
}

/**
 * Translates a French content string to the given locale, or returns it
 * unchanged when there's no translation (or locale is French). Handles
 * composite "A - B" titles segment by segment.
 */
export function translateContent(
  text: string | null | undefined,
  locale: Locale,
): string {
  if (!text) return "";
  if (locale === "fr") return FR_QUESTIONS[text] ?? text;
  const hit = lookup(text);
  if (hit) return hit[locale];
  if (text.includes(" - ")) {
    return text
      .split(" - ")
      .map((seg) => translateSegment(seg, locale))
      .join(" - ");
  }
  return text;
}
