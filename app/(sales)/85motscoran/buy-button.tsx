"use client";

import { useEffect, useState } from "react";

import { createCourseCheckoutUrl } from "@/actions/course-checkout";
import { ttqTrack } from "@/lib/analytics/tiktok";
import s from "./page.module.css";

type Props = { children: React.ReactNode; id?: string };

export function BuyButton({ children, id }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  // Coming back from Stripe with the back button restores the page as it was.
  useEffect(() => {
    const reset = () => setLoading(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  async function buy() {
    setError(false);
    setLoading(true);
    ttqTrack("InitiateCheckout", {
      value: 9.99,
      currency: "EUR",
      content_id: "course_only",
      content_name: "Le Pack 85% des mots du Coran",
      content_category: "course",
    });
    try {
      const { url } = await createCourseCheckoutUrl(false);
      if (url) {
        window.location.href = url;
        return;
      }
    } catch {
      /* same message for every failure */
    }
    setError(true);
    setLoading(false);
  }

  return (
    <>
      <button id={id} type="button" className={s.btn} onClick={buy} disabled={loading}>
        {loading ? "Un instant…" : children}
      </button>
      {error && (
        <p role="alert" className={s.error}>
          Le paiement ne s&apos;ouvre pas. Réessaie dans un instant.
        </p>
      )}
    </>
  );
}

/**
 * Bottom bar, shown once the first button has left the screen. It steps aside
 * while the lesson fills the screen, which has its own button at the bottom.
 */
export function StickyBuy({ children, after, except }: Props & { after: string; except?: string }) {
  const [past, setPast] = useState(false);
  const [busy, setBusy] = useState(false);
  const shown = past && !busy;

  useEffect(() => {
    const target = document.getElementById(after);
    if (!target) return;
    const io = new IntersectionObserver(([e]) =>
      setPast(!e.isIntersecting && e.boundingClientRect.top < 0)
    );
    io.observe(target);
    return () => io.disconnect();
  }, [after]);

  useEffect(() => {
    const target = except ? document.getElementById(except) : null;
    if (!target) return;
    const io = new IntersectionObserver(([e]) => setBusy(e.intersectionRatio >= 0.6), { threshold: 0.6 });
    io.observe(target);
    return () => io.disconnect();
  }, [except]);

  return (
    <div className={`${s.sticky} ${shown ? "" : s.stickyHidden}`}>
      <BuyButton>{children}</BuyButton>
    </div>
  );
}
