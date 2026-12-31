import { redirect } from "next/navigation";

import { eq } from "drizzle-orm";

import db from "@/db/drizzle";
import { coursePurchase, userSubscription } from "@/db/schema";
import { adminConfigured, isAdminAuthed } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getOfferSettings } from "@/lib/offer";
import { getLandingContent } from "@/lib/landing-content";
import { getFunnelContent } from "@/lib/funnel-content";
import { getTikTokLandingContent } from "@/lib/tiktok-landing-content";
import { getArabicLandingContent } from "@/lib/arabic-landing-content";
import { getCoranLandingContent } from "@/lib/coran-landing-content";
import { getPriereVslContent } from "@/lib/priere-vsl-content";
import { getLeadMagnetContent } from "@/lib/lead-magnet-content";
import { getDownloadLinks } from "@/lib/download-links";
import { getEbook30Content } from "@/lib/ebook30-content";
import { getPackContent } from "@/lib/pack-content";
import { getBooksContent } from "@/lib/books-content";
import { getCommencerContent } from "@/lib/commencer-content";
import { getApprendreCoranContent } from "@/lib/apprendre-coran-content";
import { listManualOrders } from "@/actions/coran-manual-order";
import { getDuasLandingContent } from "@/lib/duas-landing-content";
import { listDriveOrders } from "@/actions/drive-orders";
import { getVipSettings } from "@/lib/vip";

import { listCourseVideos } from "@/actions/course-videos";

import { UsersTable, type AdminUser } from "./users-table";
import { OfferSettingsForm } from "./offer-settings-form";
import { LandingContentForm } from "./landing-content-form";
import { FunnelContentForm } from "./funnel-content-form";
import { TikTokLandingForm } from "./tiktok-landing-form";
import { ArabicLandingForm } from "./arabic-landing-form";
import { CoranLandingForm } from "./coran-landing-form";
import { PriereVslForm } from "./priere-vsl-form";
import { LeadMagnetForm } from "./lead-magnet-form";
import { DownloadLinksForm } from "./download-links-form";
import { Ebook30Form } from "./ebook30-form";
import { PackForm } from "./pack-form";
import { BooksForm } from "./books-form";
import { PendingPurchases } from "./pending-purchases";
import { CommencerForm } from "./commencer-form";
import { ApprendreCoranForm } from "./apprendre-coran-form";
import { ManualOrdersForm } from "./manual-orders-form";
import { DuasLandingForm } from "./duas-landing-form";
import { DuasOrdersForm } from "./duas-orders-form";
import { VideosForm } from "./videos-form";
import { VipForm } from "./vip-form";
import { AnalyticsPanel } from "./analytics-panel";
import { RetentionPanel } from "./retention-panel";
import { TikTokPanel } from "./tiktok-panel";
import { PriceTestPanel } from "./price-test-panel";
import { WelcomeTestPanel } from "./welcome-test-panel";
import { CheckoutReminderCard } from "./checkout-reminder-card";
import { ExerciseAuditPanel } from "./exercise-audit-panel";
import { CommencerFunnelPanel } from "./commencer-funnel-panel";
import { OffersPanel } from "./offers-panel";
import { AdminTabs } from "./admin-tabs";
import { CourseAdditionsPanel } from "./course-additions-panel";

export const dynamic = "force-dynamic";
export const maxDuration = 60; // the "send the reminders now" button

const DAY_IN_MS = 86_400_000;
const MAX_USERS = 5000;

const computeIsActive = (sub: typeof userSubscription.$inferSelect) => {
  if (sub.isLifetime) return true;
  const end = sub.stripeCurrentPeriodEnd?.getTime();
  return (
    typeof end === "number" && !Number.isNaN(end) && end + DAY_IN_MS > Date.now()
  );
};

const AdminPremiumPage = async () => {
  if (!adminConfigured()) {
    return (
      <div className="mx-auto max-w-xl p-10">
        <h1 className="mb-2 text-2xl font-bold text-neutral-800">
          Portail admin non configuré
        </h1>
        <p className="text-neutral-600">
          Définissez les variables d&apos;environnement{" "}
          <code className="rounded bg-neutral-200 px-1">ADMIN_USERNAME</code> et{" "}
          <code className="rounded bg-neutral-200 px-1">ADMIN_PASSWORD</code>{" "}
          sur Vercel, puis redéployez.
        </p>
      </div>
    );
  }

  if (!isAdminAuthed()) {
    redirect("/admin/premium/login");
  }

  // 1. All subscription rows, keyed by userId.
  const subs = await db.select().from(userSubscription);
  const subByUser = new Map(subs.map((s) => [s.userId, s]));

  // 1b. Emails that have access to the standalone arabic course (matched by
  // email). Resilient: empty set if the product_type column doesn't exist yet.
  const arabicEmails = new Set<string>();
  try {
    const rows = await db
      .select({ email: coursePurchase.email })
      .from(coursePurchase)
      .where(eq(coursePurchase.productType, "arabic_course"));
    rows.forEach((r) => arabicEmails.add(r.email.toLowerCase()));
  } catch (e) {
    console.error("[admin] arabic course emails query failed:", e);
  }

  // 2. All Supabase auth users (paginated).
  const supabase = createAdminClient();
  const authUsers: Array<{
    id: string;
    email?: string;
    created_at?: string;
    user_metadata?: Record<string, unknown>;
  }> = [];
  let page = 1;
  const perPage = 1000;
  while (authUsers.length < MAX_USERS) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage,
    });
    if (error) break;
    authUsers.push(...data.users);
    if (data.users.length < perPage) break;
    page += 1;
  }

  // 3. Merge into a serializable shape for the client table.
  const users: AdminUser[] = authUsers.map((u) => {
    const sub = subByUser.get(u.id);
    const isPremium = sub ? computeIsActive(sub) : false;
    const isManual = !!sub?.stripeCustomerId?.startsWith("manual_");

    let plan = "Gratuit";
    if (isPremium) {
      if (sub?.isLifetime) plan = isManual ? "Manuel (admin)" : "À vie";
      else plan = "Abonné";
    }

    return {
      id: u.id,
      email: u.email || "—",
      name:
        (u.user_metadata?.full_name as string) ||
        u.email?.split("@")[0] ||
        "—",
      createdAt: u.created_at || null,
      country: (u.user_metadata?.signup_country as string) || null,
      isPremium,
      plan,
      source: sub ? (isManual ? "Admin" : "Stripe") : "—",
      periodEnd:
        sub && !sub.isLifetime
          ? sub.stripeCurrentPeriodEnd?.toISOString() || null
          : null,
      hasArabicCourse: u.email
        ? arabicEmails.has(u.email.toLowerCase())
        : false,
    };
  });

  // Newest accounts first.
  users.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));

  const premiumCount = users.filter((u) => u.isPremium).length;

  const [
    offer,
    contentFr,
    contentEn,
    contentEs,
    contentV4Fr,
    contentV4En,
    contentV4Es,
    funnelContentA,
    funnelContentB,
    tiktokContent,
    arabicContent,
    videos,
    vipSettings,
    coranContent,
    priereVslContent,
    leadMagnetContent,
    downloadLinks,
    manualOrders,
    duasContent,
    duasOrders,
    apprendreCoran,
    ebook30Content,
    commencerContent,
    packContent,
    booksContent,
  ] = await Promise.all([
    getOfferSettings(),
    getLandingContent("fr"),
    getLandingContent("en"),
    getLandingContent("es"),
    getLandingContent("fr", "v4"),
    getLandingContent("en", "v4"),
    getLandingContent("es", "v4"),
    getFunnelContent("a"),
    getFunnelContent("b"),
    getTikTokLandingContent(),
    getArabicLandingContent(),
    listCourseVideos(),
    getVipSettings(),
    getCoranLandingContent(),
    getPriereVslContent(),
    getLeadMagnetContent(),
    getDownloadLinks(),
    listManualOrders(),
    getDuasLandingContent(),
    listDriveOrders("duas"),
    getApprendreCoranContent(),
    getEbook30Content(),
    getCommencerContent(),
    getPackContent(),
    getBooksContent(),
  ]);
  const landingByVariant = {
    v3: { fr: contentFr, en: contentEn, es: contentEs },
    v4: { fr: contentV4Fr, en: contentV4En, es: contentV4Es },
  };

  return (
    <div className="min-h-screen bg-neutral-50">
      <div className="mx-auto max-w-6xl p-4 sm:p-8">
        <header className="mb-6">
          <h1 className="font-bold text-2xl text-neutral-900">
            Dashboard Quranlab
          </h1>
          <p className="text-sm text-neutral-500">
            Gère l&apos;offre, le contenu de la landing et les accès premium.
          </p>
        </header>

        <AdminTabs
          tabs={[
            {
              key: "offer",
              label: "Offre & prix",
              node: (
                <OfferSettingsForm
                  initial={{
                    priceEuros: (offer.priceCents / 100).toFixed(2),
                    compareEuros: (offer.compareAtCents / 100).toFixed(2),
                    spotsJoined: offer.spotsJoined,
                    spotsTotal: offer.spotsTotal,
                    variant: offer.variant,
                    pdfRaw: offer.pdfLinks
                      .map((l) => `${l.label} | ${l.url}`)
                      .join("\n"),
                    pricingByLocale: Object.fromEntries(
                      (["fr", "en", "es"] as const).map((loc) => {
                        const p = offer.pricingByLocale[loc];
                        return [
                          loc,
                          {
                            currency: p.currency,
                            price: (p.priceCents / 100).toFixed(2),
                            compare: (p.compareAtCents / 100).toFixed(2),
                          },
                        ];
                      }),
                    ) as Record<
                      "fr" | "en" | "es",
                      { currency: "EUR" | "GBP" | "USD"; price: string; compare: string }
                    >,
                    pricingByLocaleV4: Object.fromEntries(
                      (["fr", "en", "es"] as const).map((loc) => {
                        const p = offer.pricingByLocaleV4[loc];
                        return [
                          loc,
                          {
                            currency: p.currency,
                            price: (p.priceCents / 100).toFixed(2),
                            compare: (p.compareAtCents / 100).toFixed(2),
                          },
                        ];
                      }),
                    ) as Record<
                      "fr" | "en" | "es",
                      { currency: "EUR" | "GBP" | "USD"; price: string; compare: string }
                    >,
                    funnelPrice: {
                      currency: offer.funnelPrice.currency,
                      price: (offer.funnelPrice.priceCents / 100).toFixed(2),
                      compare: (offer.funnelPrice.compareAtCents / 100).toFixed(2),
                    },
                    funnelPriceB: {
                      currency: offer.funnelPriceB.currency,
                      price: (offer.funnelPriceB.priceCents / 100).toFixed(2),
                      compare: (offer.funnelPriceB.compareAtCents / 100).toFixed(2),
                    },
                    tiktokPrice: {
                      currency: offer.tiktokPrice.currency,
                      price: (offer.tiktokPrice.priceCents / 100).toFixed(2),
                      compare: (offer.tiktokPrice.compareAtCents / 100).toFixed(2),
                    },
                    tiktokPriceB: {
                      currency: offer.tiktokPriceB.currency,
                      price: (offer.tiktokPriceB.priceCents / 100).toFixed(2),
                      compare: (offer.tiktokPriceB.compareAtCents / 100).toFixed(2),
                    },
                    paymentBadges: offer.paymentBadges,
                    scarcityMode: offer.scarcityMode,
                    stickyBar: offer.stickyBar,
                  }}
                />
              ),
            },
            {
              key: "course",
              label: "Contenu du cours",
              node: <><CourseAdditionsPanel /><ExerciseAuditPanel /></>,
            },
            {
              key: "retention",
              label: "Rétention",
              node: <RetentionPanel />,
            },
            {
              key: "tiktok",
              label: "Suivi TikTok",
              node: <TikTokPanel />,
            },
            {
              key: "analytics",
              label: "Analytics",
              node: <AnalyticsPanel />,
            },
            {
              key: "content",
              label: "Landing /offre-a-vie",
              node: <LandingContentForm initialByVariant={landingByVariant} />,
            },
            {
              key: "funnel",
              label: "Tunnel (V5)",
              node: (
                <FunnelContentForm
                  initialA={funnelContentA}
                  initialB={funnelContentB}
                  activeVersion={offer.funnelVersion}
                />
              ),
            },
            {
              key: "tiktok",
              label: "Landing TikTok",
              node: <TikTokLandingForm initial={tiktokContent} />,
            },
            {
              key: "coran",
              label: "Page /coran",
              node: <CoranLandingForm initial={coranContent} />,
            },
            {
              key: "coran-priere",
              label: "Page /comprendre-sa-priere",
              node: <PriereVslForm initial={priereVslContent} />,
            },
            {
              key: "lead-magnet",
              label: "Lead magnet & relances",
              node: <LeadMagnetForm initial={leadMagnetContent} />,
            },
            {
              key: "telecharger",
              label: "Lien /telecharger (stores)",
              node: <DownloadLinksForm initial={downloadLinks} />,
            },
            {
              key: "ebook30",
              label: "Ebook /coran-30-jours",
              node: <Ebook30Form initial={ebook30Content} />,
            },
            {
              key: "cm-funnel",
              label: "Tunnel /commencer (étapes)",
              node: <div className="space-y-8"><WelcomeTestPanel /><PriceTestPanel /><CheckoutReminderCard /><OffersPanel /><CommencerFunnelPanel /></div>,
            },
            {
              key: "pending",
              label: "Achats en attente",
              node: <PendingPurchases />,
            },
            {
              key: "books",
              label: "Boutique / livres",
              node: <BooksForm initial={booksContent} />,
            },
            {
              key: "pack",
              label: "Pack 47 € /pack-coran",
              node: <PackForm initial={packContent} />,
            },
            {
              key: "commencer",
              label: "Onboarding /commencer",
              node: <CommencerForm initial={commencerContent} />,
            },
            {
              key: "apprendre-coran",
              label: "Onboarding /apprendre-coran",
              node: <ApprendreCoranForm initial={apprendreCoran} />,
            },
            {
              key: "coran-orders",
              label: "Commandes Orange Money",
              node: <ManualOrdersForm initial={manualOrders} />,
            },
            {
              key: "duas",
              label: "Page /duas",
              node: <DuasLandingForm initial={duasContent} />,
            },
            {
              key: "duas-orders",
              label: "Commandes /duas",
              node: <DuasOrdersForm initial={duasOrders} />,
            },
            {
              key: "arabic",
              label: "Landing /lire-larabe",
              node: <ArabicLandingForm initial={arabicContent} />,
            },
            {
              key: "videos",
              label: "Formation vidéo",
              node: (
                <VideosForm
                  initial={videos.map((v) => ({
                    id: v.id,
                    title: v.title,
                    position: v.position,
                    storagePath: v.storagePath,
                    externalUrl: v.externalUrl ?? null,
                  }))}
                />
              ),
            },
            {
              key: "vip",
              label: "Accès VIP (lien)",
              node: <VipForm initial={vipSettings} />,
            },
            {
              key: "users",
              label: "Premium (utilisateurs)",
              node: (
                <UsersTable
                  users={users}
                  premiumCount={premiumCount}
                  freeCount={users.length - premiumCount}
                />
              ),
            },
          ]}
        />
      </div>
    </div>
  );
};

export default AdminPremiumPage;
