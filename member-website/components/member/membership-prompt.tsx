"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Crown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "./shared";

type Membership = { tier: string };
type Catalog = { checkoutAvailable: boolean; monthlyAmountMinor: number };

const waitMs = 60_000;
const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const read = (store: Storage, key: string) => {
  try { return store.getItem(key); } catch { return null; }
};
const save = (store: Storage, key: string, value: string) => {
  try { store.setItem(key, value); } catch { /* Storage may be unavailable in private browsing. */ }
};

export function MembershipPrompt({ memberId }: { memberId: string }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [visible, setVisible] = useState(false);
  const [hideToday, setHideToday] = useState(false);
  const [monthlyMinor, setMonthlyMinor] = useState<number | null>(null);
  const dayKey = `hbn:membership-prompt:day:${memberId}`;
  const seenKey = `hbn:membership-prompt:session:${memberId}`;

  useEffect(() => {
    let active = true;
    let finished = false;
    let checking = false;
    let retry: number | undefined;
    const firstKey = `hbn:membership-prompt:start:${memberId}`;
    const first = Number(read(sessionStorage, firstKey));
    const started = first > 0 && first <= Date.now() ? first : Date.now();
    save(sessionStorage, firstKey, String(started));
    const due = started + waitMs;
    if (read(sessionStorage, seenKey) === "1" || read(localStorage, dayKey) === today()) return;

    async function check() {
      if (!active || finished || checking || document.hidden || Date.now() < due) return;
      if (read(sessionStorage, seenKey) === "1" || read(localStorage, dayKey) === today()) {
        finished = true;
        return;
      }
      if (window.location.pathname === "/member/membership") {
        finished = true;
        save(sessionStorage, seenKey, "1");
        return;
      }
      checking = true;
      try {
        const [membership, catalog] = await Promise.all([
          api<Membership>("/membership/me"),
          api<Catalog>("/commerce/catalog"),
        ]);
        if (!active) return;
        if (window.location.pathname === "/member/membership") {
          finished = true;
          save(sessionStorage, seenKey, "1");
          return;
        }
        if (membership.tier === "premium" || !catalog.checkoutAvailable) {
          finished = true;
          save(sessionStorage, seenKey, "1");
          return;
        }
        setMonthlyMinor(catalog.monthlyAmountMinor);
        finished = true;
        setVisible(true);
      } catch {
        if (active) retry = window.setTimeout(() => void check(), waitMs);
      } finally {
        checking = false;
      }
    }
    const timer = window.setTimeout(() => void check(), Math.max(0, due - Date.now()));
    const onVisible = () => { if (!document.hidden) void check(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active = false;
      window.clearTimeout(timer);
      window.clearTimeout(retry);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [memberId, dayKey, seenKey]);

  useEffect(() => {
    if (visible && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [visible]);

  function close() {
    save(sessionStorage, seenKey, "1");
    if (hideToday) save(localStorage, dayKey, today());
    setVisible(false);
    setHideToday(false);
  }

  const price = monthlyMinor == null ? null : new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", minimumFractionDigits: monthlyMinor % 100 === 0 ? 0 : 2, maximumFractionDigits: 2,
  }).format(monthlyMinor / 100);

  return <dialog
    ref={dialog}
    onClose={close}
    aria-labelledby="membership-prompt-title"
    aria-describedby="membership-prompt-description"
    className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[min(28rem,calc(100vw-2rem))] overflow-y-auto rounded-[28px] border border-border bg-card p-0 text-card-foreground shadow-2xl backdrop:bg-slate-950/55"
  >
    <div className="relative overflow-hidden p-6 sm:p-8">
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 size-48 rounded-full bg-primary/10 blur-2xl" />
      <Button variant="ghost" size="icon-sm" className="absolute right-4 top-4" aria-label="Close membership offer" onClick={() => dialog.current?.close()}><X /></Button>
      <div className="mb-5 grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary"><Crown className="size-7" aria-hidden="true" /></div>
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">HBN Premium</p>
      <h2 id="membership-prompt-title" className="mt-2 max-w-sm text-2xl font-semibold leading-tight tracking-tight">Ready to grow your network?</h2>
      <p id="membership-prompt-description" className="mt-3 text-sm leading-6 text-muted-foreground">Explore Premium benefits, connect with members and review the full price before you pay.</p>
      {price && <p className="mt-5 rounded-2xl bg-primary/5 px-4 py-3 text-sm"><strong className="text-lg text-foreground">{price}</strong><span className="text-muted-foreground"> / month before tax</span></p>}
      <label className="mt-5 flex min-h-11 cursor-pointer items-center gap-3 text-sm">
        <input type="checkbox" checked={hideToday} onChange={(event) => setHideToday(event.target.checked)} className="size-5 accent-primary" />
        Don’t show again today
      </label>
      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        <Button onClick={() => { dialog.current?.close(); router.push("/member/membership"); }}>View plans <ArrowRight data-icon="inline-end" /></Button>
        <Button variant="outline" onClick={() => dialog.current?.close()}>Maybe later</Button>
      </div>
    </div>
  </dialog>;
}
