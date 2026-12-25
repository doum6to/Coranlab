"use client";

import { useState } from "react";

import { requestManageLink, stopMonthlySupport } from "@/actions/stories-support";
import { STORIES_COPY } from "@/lib/stories/config";

const T = STORIES_COPY.manage;

/** The button that stops a monthly support, and what it says once done. */
export function ManageMonthly({ subscriptionId, signature }: { subscriptionId: string; signature: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "failed">("idle");

  const stop = async () => {
    if (state === "busy") return;
    setState("busy");
    try {
      const res = await stopMonthlySupport({ subscriptionId, key: signature });
      setState(res.ok ? "done" : "failed");
    } catch {
      setState("failed");
    }
  };

  if (state === "done") return <p className="mt-6 text-[1.0625rem] leading-relaxed font-semibold text-[#2B6B34]" role="status">{T.stopped}</p>;
  return (
    <div className="mt-7">
      <button type="button" onClick={stop} disabled={state === "busy"} className="st-btn st-btn-dark w-full sm:w-auto">{state === "busy" ? T.stopping : T.stop}</button>
      <p className="mt-3 text-[0.875rem] text-[var(--st-muted)]">{T.stopNote}</p>
      {state === "failed" && <p className="mt-3 text-[0.875rem] font-semibold text-[#A32B40]" role="alert">{T.failed}</p>}
    </div>
  );
}

/** Sends the manage link to the address of the payment. The answer never says whether a support exists. */
export function RequestLink() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state === "busy" || !email.trim()) return;
    setState("busy");
    try {
      await requestManageLink({ email });
    } catch {
      // Same answer either way.
    }
    setState("done");
  };

  if (state === "done") return <p className="mt-6 text-[1.0625rem] leading-relaxed font-semibold text-[#2B6B34]" role="status">{T.askDone}</p>;
  return (
    <form onSubmit={send} className="mt-6">
      <label className="st-field">
        <span className="sr-only">{T.askPlaceholder}</span>
        <input type="email" required value={email} placeholder={T.askPlaceholder} autoComplete="email" inputMode="email" enterKeyHint="send" onChange={(e) => setEmail(e.target.value)} />
      </label>
      <button type="submit" disabled={state === "busy"} className="st-btn mt-4 w-full sm:w-auto">{state === "busy" ? T.askSending : T.askCta}</button>
    </form>
  );
}
