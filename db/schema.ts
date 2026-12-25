import { relations } from "drizzle-orm";
import { boolean, integer, pgEnum, pgTable, primaryKey, serial, text, timestamp, uniqueIndex, index, type PgTableExtraConfig } from "drizzle-orm/pg-core";

export const courses = pgTable("courses", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  imageSrc: text("image_src").notNull(),
});

export const coursesRelations = relations(courses, ({ many }) => ({
  userProgress: many(userProgress),
  units: many(units),
}));

export const units = pgTable("units", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  courseId: integer("course_id").references(() => courses.id, { onDelete: "cascade" }).notNull(),
  order: integer("order").notNull(),
});

export const unitsRelations = relations(units, ({ many, one }) => ({
  course: one(courses, {
    fields: [units.courseId],
    references: [courses.id],
  }),
  lessons: many(lessons),
}));

export const lessons = pgTable("lessons", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  unitId: integer("unit_id").references(() => units.id, { onDelete: "cascade" }).notNull(),
  order: integer("order").notNull(),
  listId: integer("list_id").notNull().default(0),
  listTitle: text("list_title"),
  levelOrder: integer("level_order").notNull().default(1),
}, (t) => ({
  unitIdx: index("lessons_unit").on(t.unitId),
  listIdx: index("lessons_list").on(t.listId),
}));

export const lessonsRelations = relations(lessons, ({ one, many }) => ({
  unit: one(units, {
    fields: [lessons.unitId],
    references: [units.id],
  }),
  challenges: many(challenges),
}));

export const challengesEnum = pgEnum("type", [
  "FLASHCARD",
  "QCM",
  "VRAI_FAUX",
  "MATCHING",
  "ANAGRAM",
  "QCM_INVERSE",
  "DRAG_DROP",
  "FLASH_RECALL",
  "CONFIDENCE_BET",
  "OPPOSITE",
  "SPOT_THE_ERROR",
]);

export const challenges = pgTable("challenges", {
  id: serial("id").primaryKey(),
  lessonId: integer("lesson_id").references(() => lessons.id, { onDelete: "cascade" }).notNull(),
  type: challengesEnum("type").notNull(),
  question: text("question").notNull(),
  order: integer("order").notNull(),
  arabicWord: text("arabic_word"),
  frenchTranslation: text("french_translation"),
}, (t) => ({
  lessonIdx: index("challenges_lesson").on(t.lessonId),
}));

export const challengesRelations = relations(challenges, ({ one, many }) => ({
  lesson: one(lessons, {
    fields: [challenges.lessonId],
    references: [lessons.id],
  }),
  challengeOptions: many(challengeOptions),
  challengeProgress: many(challengeProgress),
}));

export const challengeOptions = pgTable("challenge_options", {
  id: serial("id").primaryKey(),
  challengeId: integer("challenge_id").references(() => challenges.id, { onDelete: "cascade" }).notNull(),
  text: text("text").notNull(),
  correct: boolean("correct").notNull(),
  imageSrc: text("image_src"),
  audioSrc: text("audio_src"),
  arabicText: text("arabic_text"),
  frenchText: text("french_text"),
  pairIndex: integer("pair_index"),
}, (t) => ({
  challengeIdx: index("challenge_options_challenge").on(t.challengeId),
}));

export const challengeOptionsRelations = relations(challengeOptions, ({ one }) => ({
  challenge: one(challenges, {
    fields: [challengeOptions.challengeId],
    references: [challenges.id],
  }),
}));

export const challengeProgress = pgTable("challenge_progress", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  challengeId: integer("challenge_id").references(() => challenges.id, { onDelete: "cascade" }).notNull(),
  completed: boolean("completed").notNull().default(false),
}, (t) => ({
  userChallengeIdx: index("challenge_progress_user_challenge").on(t.userId, t.challengeId),
  challengeIdx: index("challenge_progress_challenge").on(t.challengeId),
}));

export const challengeProgressRelations = relations(challengeProgress, ({ one }) => ({
  challenge: one(challenges, {
    fields: [challengeProgress.challengeId],
    references: [challenges.id],
  }),
}));

export const userProgress = pgTable("user_progress", {
  userId: text("user_id").primaryKey(),
  userName: text("user_name").notNull().default("User"),
  userImageSrc: text("user_image_src").notNull().default("/mascot.svg"),
  activeCourseId: integer("active_course_id").references(() => courses.id, { onDelete: "cascade" }),
  hearts: integer("hearts").notNull().default(5),
  points: integer("points").notNull().default(0),
  streak: integer("streak").notNull().default(0),
  lastStreakDate: text("last_streak_date"),
  streakCharges: integer("streak_charges").notNull().default(0),
  tutorialDone: boolean("tutorial_done").notNull().default(false),
});

export const streakActivity = pgTable("streak_activity", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  date: text("date").notNull(),
}, (t) => ({
  userDateIdx: uniqueIndex("streak_activity_user_date").on(t.userId, t.date),
}));

export const userProgressRelations = relations(userProgress, ({ one }) => ({
  activeCourse: one(courses, {
    fields: [userProgress.activeCourseId],
    references: [courses.id],
  }),
}));

// League system
export const leagueTierEnum = pgEnum("league_tier", [
  "NIYYA", "IQRA", "TALIB", "TARTIL", "TAJWID",
  "QARI", "TADABBUR", "HAFIZ", "MUTQIN", "FIRDAUS",
]);

export const weeklyXp = pgTable("weekly_xp", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  weekStart: text("week_start").notNull(),
  xp: integer("xp").notNull().default(0),
}, (t) => ({
  userWeekIdx: uniqueIndex("weekly_xp_user_week").on(t.userId, t.weekStart),
}));

export const leagues = pgTable("leagues", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  groupId: text("group_id").notNull(),
  tier: leagueTierEnum("tier").notNull().default("NIYYA"),
  weekStart: text("week_start").notNull(),
  isBot: boolean("is_bot").notNull().default(false),
  botName: text("bot_name"),
  botImageSrc: text("bot_image_src"),
}, (t) => ({
  userWeekIdx: uniqueIndex("leagues_user_week").on(t.userId, t.weekStart),
  groupIdx: index("leagues_group").on(t.groupId),
}));

export const userSubscription = pgTable("user_subscription", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().unique(),
  stripeCustomerId: text("stripe_customer_id").notNull().unique(),
  stripeSubscriptionId: text("stripe_subscription_id").unique(),
  stripePriceId: text("stripe_price_id"),
  stripeCurrentPeriodEnd: timestamp("stripe_current_period_end").notNull(),
  isLifetime: boolean("is_lifetime").notNull().default(false),
});

// Purchases made through the /85motscoran landing page.
// These are anonymous at purchase time (no userId) — if hasAppSubscription
// is true, the purchase is linked to a user account on signup via email.
export const coursePurchase = pgTable("course_purchase", {
  id: serial("id").primaryKey(),
  email: text("email").notNull(),
  stripeSessionId: text("stripe_session_id").notNull().unique(),
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  hasAppSubscription: boolean("has_app_subscription").notNull().default(false),
  // Which product was bought: "app" (premium / ebook bundle) or
  // "arabic_course" (standalone "Lire l'arabe en 7h" video course). Lets us
  // gate the right content per buyer.
  productType: text("product_type").notNull().default("app"),
  linkedUserId: text("linked_user_id"),
  activationToken: text("activation_token").notNull().unique(),
  emailSentAt: timestamp("email_sent_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => ({
  emailIdx: index("course_purchase_email").on(t.email),
}));

// Manual Orange Money / Mobile Money orders for the /coran page. The buyer
// pays to the merchant's OM number, then submits their email + the OM
// transaction id here. An admin reviews each one and, on approval, creates a
// course_purchase row (which grants access) and sends the activation email.
export const coranManualOrder = pgTable("coran_manual_order", {
  id: serial("id").primaryKey(),
  email: text("email").notNull(),
  // The Orange Money transaction reference the buyer pasted.
  txId: text("tx_id").notNull(),
  // Optional: the phone number the buyer paid from.
  phone: text("phone"),
  // Snapshot of the amount the buyer was asked to send (e.g. "5 000 FCFA").
  amountLabel: text("amount_label"),
  // "pending" | "approved" | "rejected".
  status: text("status").notNull().default("pending"),
  // Set once approved: links to the granted course_purchase row.
  coursePurchaseId: integer("course_purchase_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  reviewedAt: timestamp("reviewed_at"),
}, (t) => ({
  statusIdx: index("coran_manual_order_status").on(t.status),
  emailIdx: index("coran_manual_order_email").on(t.email),
}));

// Orders for "drive-delivery" products (e.g. /duas): the buyer pays and simply
// receives an email with a Google Drive link — no account, no premium. Covers
// both Stripe card purchases (source "card", status "paid", auto-fulfilled) and
// manual Orange Money orders (source "om", status pending → approved/rejected).
export const driveProductOrder = pgTable("drive_product_order", {
  id: serial("id").primaryKey(),
  // Product slug (lets one table host several drive products).
  product: text("product").notNull().default("duas"),
  email: text("email").notNull(),
  // "card" (Stripe) | "om" (Orange Money, manual).
  source: text("source").notNull().default("om"),
  // Orange Money transaction reference (om source only).
  txId: text("tx_id"),
  phone: text("phone"),
  amountLabel: text("amount_label"),
  // "pending" | "approved" | "rejected" (om) | "paid" (card).
  status: text("status").notNull().default("pending"),
  stripeSessionId: text("stripe_session_id").unique(),
  emailSentAt: timestamp("email_sent_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  reviewedAt: timestamp("reviewed_at"),
}, (t) => ({
  productIdx: index("drive_product_order_product").on(t.product),
  statusIdx: index("drive_product_order_status").on(t.status),
}));

// Leads captured by the "Funnel" landing variant (/offre-a-vie) BEFORE any
// payment or account: the visitor types their first name + email on step 1 of
// the try-before-you-buy funnel. One row per email (upserted), with boolean
// flags marking the furthest step reached so we can measure drop-off and run
// abandoned-funnel follow-ups. No auth — anonymous at capture time.
export const funnelLead = pgTable("funnel_lead", {
  id: serial("id").primaryKey(),
  email: text("email").notNull(),
  firstName: text("first_name"),
  locale: text("locale"),
  // The personalization answer the visitor picked (their "why").
  focusChoice: text("focus_choice"),
  // Furthest step reached, for funnel analytics / abandoned-funnel emails.
  reachedExercise: boolean("reached_exercise").notNull().default(false),
  reachedOffer: boolean("reached_offer").notNull().default(false),
  startedCheckout: boolean("started_checkout").notNull().default(false),
  // Which page/campaign captured the lead (e.g. "comprendre-sa-priere").
  source: text("source"),
  // Automated nurture (drip) sequence state.
  nurtureStep: integer("nurture_step").notNull().default(0),
  nurtureNextAt: timestamp("nurture_next_at"),
  leadMagnetSentAt: timestamp("lead_magnet_sent_at"),
  unsubscribed: boolean("unsubscribed").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => ({
  emailIdx: uniqueIndex("funnel_lead_email").on(t.email),
  nurtureIdx: index("funnel_lead_nurture_next").on(t.nurtureNextAt),
}));

// Generic key/value store for admin-editable settings (offer price, the
// scarcity counter, etc.). Kept simple so new settings need no migration.
export const appSetting = pgTable("app_setting", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Lightweight visitor-behavior events (scroll depth, CTA clicks, gallery /
// reviews interactions) used by the admin "Analytics" dashboard. Anonymous:
// `sessionId` is a random per-browser id, no PII.
export const analyticsEvent = pgTable("analytics_event", {
  id: serial("id").primaryKey(),
  event: text("event").notNull(),
  path: text("path"),
  locale: text("locale"),
  sessionId: text("session_id"),
  meta: text("meta"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => ({
  eventIdx: index("analytics_event_event").on(t.event),
  createdIdx: index("analytics_event_created").on(t.createdAt),
}));

// Video lessons for a standalone video course (e.g. "Lire l'arabe en 7h").
// A lesson is EITHER an uploaded file in a PRIVATE Supabase Storage bucket
// (served via short-lived signed URLs from `storagePath`) OR an external link
// (`externalUrl` — YouTube/Vimeo/MP4). `slug` lets the table hold more than
// one course later.
export const courseVideo = pgTable("course_video", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().default("arabic_course"),
  title: text("title").notNull(),
  position: integer("position").notNull().default(0),
  storagePath: text("storage_path").notNull().default(""),
  externalUrl: text("external_url"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => ({
  slugIdx: index("course_video_slug").on(t.slug),
}));

/**
 * Daily reminders. `reminder_pref` holds each learner's choices and what was last sent (one
 * row per learner, created on first use; no row means the defaults). `push_subscription` holds
 * the browsers that accepted notifications. Both are created by the app itself when missing
 * (see lib/reminders.ts), like `funnel_lead`.
 */
export const reminderPref = pgTable("reminder_pref", {
  userId: text("user_id").primaryKey(),
  emailOn: boolean("email_on").notNull().default(true),
  locale: text("locale"),
  lastEmailDate: text("last_email_date"),
  lastPushDate: text("last_push_date"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const pushSubscription = pgTable("push_subscription", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/**
 * Values the server creates for itself and must keep (today: the key pair that signs phone
 * notifications). Created at runtime by lib/reminders.ts, closed to the Supabase API.
 */
export const appSecret = pgTable("app_secret", {
  name: text("name").primaryKey(),
  value: text("value").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/**
 * Where each word stands in the learner's review: the higher the box, the longer before it
 * comes back. Created at runtime by lib/review.ts.
 */
export const wordReview = pgTable("word_review", {
  userId: text("user_id").notNull(),
  word: text("word").notNull(),
  box: integer("box").notNull().default(0),
  /** Day the word is due again ("YYYY-MM-DD"). */
  due: text("due").notNull(),
  seen: integer("seen").notNull().default(0),
  wrong: integer("wrong").notNull().default(0),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => ({
  pk: primaryKey({ columns: [t.userId, t.word] }),
}));

/** Double XP after the first lesson of the day, until `until`. Created at runtime by lib/xp-boost.ts. */
export const xpBoost = pgTable("xp_boost", {
  userId: text("user_id").primaryKey(),
  until: timestamp("until", { withTimezone: true }).notNull(),
});

/**
 * A visitor of the onboarding who opened the payment with a known e-mail address: what the
 * reminder of the next morning needs (their language, currency and side of the price test).
 * Created at runtime by lib/checkout-reminder.ts.
 */
export const checkoutIntent = pgTable("checkout_intent", {
  email: text("email").primaryKey(),
  locale: text("locale").notNull().default("fr"),
  currency: text("currency").notNull().default("EUR"),
  priceVariant: text("price_variant"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  /** When this address was dealt with by the reminder run, and how: sent, paid, opted_out or failed. */
  reminderSentAt: timestamp("reminder_sent_at", { withTimezone: true }),
  reminderOutcome: text("reminder_outcome"),
  resumedAt: timestamp("resumed_at", { withTimezone: true }),
});

/**
 * A payment of support made on the pixel stories site (/histoires/soutenir). The goal bar and
 * the list of supporters are computed from these rows only. Created at runtime by
 * lib/stories/donations.ts.
 */
export const storyDonation = pgTable("story_donation", {
  id: serial("id").primaryKey(),
  stripeSessionId: text("stripe_session_id").notNull().unique(),
  amountCents: integer("amount_cents").notNull(),
  currency: text("currency").notNull().default("EUR"),
  /** Shown on the public list only when the supporter asked for it. */
  displayName: text("display_name"),
  /** Lets a name be taken off the public list without touching the totals. */
  hidden: boolean("hidden").notNull().default(false),
  /** Set on every payment of a monthly support: the Stripe subscription it belongs to. */
  subscriptionId: text("subscription_id"),
  /** The confirmation e-mail of a monthly support went out (it carries the link to stop it). */
  mailSent: boolean("mail_sent").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
