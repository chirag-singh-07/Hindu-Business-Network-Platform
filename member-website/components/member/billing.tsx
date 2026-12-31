"use client";

import Script from "next/script";
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { ArrowRight, CircleAlert, CircleCheck, Clock3, Crown, LoaderCircle, ReceiptText, RefreshCw, ShieldCheck } from "lucide-react";
import { api, State, useData } from "./shared";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/components/ui/toast-provider";
import { memberApiFetch } from "@/lib/member-session";

type Interval = "monthly" | "annual";
type Quote = { interval: Interval; subtotalMinor: number; taxMinor: number; totalMinor: number };
type Catalog = { revision: number; checkoutAvailable: boolean; taxPercent: number; refundDays: number; annualDiscountPercent: number; plans: Quote[]; entitlements: string[] };
type Payment = Quote & { id: string; status: string; providerOrderId: string | null; publicKey: string | null; receiptNumber: string | null; paidAt: string | null; refundDays: number; taxPercent: number; creditAppliedMinor: number };
type Outcome = { kind: "success" | "pending" | "failed"; message: string; payment?: Payment };
type RazorpayOptions = { key: string; order_id: string; amount: number; currency: string; name: string; description: string; handler: (result: { razorpay_payment_id: string; razorpay_signature: string; razorpay_order_id: string }) => void; modal: { ondismiss: () => void } };
declare global { interface Window { Razorpay?: new (options: RazorpayOptions) => { open: () => void }; } }

const money = (minor: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(minor / 100);
const labels: Record<string, string> = {
  "chat.send": "Direct messaging",
  "directory.advanced_filters": "Advanced directory filters",
  "contact.view.premium": "Premium contact access",
};

function PriceRows({ subtotal, credit, tax, total, taxPercent }: { subtotal: number; credit: number; tax: number; total: number; taxPercent: number }) {
  return <div className="grid gap-2 text-sm">
    <div className="flex justify-between gap-3"><span>Plan price before tax</span><strong>{money(subtotal + credit)}</strong></div>
    {credit > 0 && <div className="flex justify-between gap-3 text-primary"><span>Referral credit</span><strong>−{money(credit)}</strong></div>}
    <div className="flex justify-between gap-3"><span>Tax ({taxPercent}%)</span><strong>{money(tax)}</strong></div>
    <Separator />
    <div className="flex justify-between gap-3 text-base"><strong>Total to pay</strong><strong>{money(total)}</strong></div>
  </div>;
}

export function Billing({ onPaid }: { onPaid: () => void }) {
  const catalog = useData<Catalog>("/commerce/catalog");
  const payments = useData<{ items: Payment[]; nextCursor: string | null }>("/commerce/payments");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [review, setReview] = useState<Quote | null>(null);
  const [preparedOrder, setPreparedOrder] = useState<Payment | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const key = useRef<{ interval: Interval; value: string } | null>(null);
  const { toast } = useToast();

  function showOutcome(kind: Outcome["kind"], message: string, payment?: Payment) {
    setReview(null);
    setPreparedOrder(null);
    setOutcome({ kind, message, payment });
    setBusy(false);
    payments.refresh();
    if (kind === "success") { key.current = null; onPaid(); }
    if (kind === "failed" && payment?.status === "failed") key.current = null;
  }

  async function checkStatus(payment: Payment) {
    setBusy(true); setError("");
    try {
      const updated = await api<Payment>(`/commerce/payments/${payment.id}/sync`, "POST");
      showOutcome(updated.status === "paid" ? "success" : updated.status === "failed" ? "failed" : "pending",
        updated.status === "paid" ? "Your Premium membership is active. Your payment record is ready below." :
        updated.status === "failed" ? "This payment did not complete. Review a plan to try again." :
        "The payment is still being checked. No paid access is granted until confirmation.", updated);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not check payment status."); setBusy(false); }
  }

  function openCheckout(payment: Payment) {
    if (!window.Razorpay || !payment.providerOrderId || !payment.publicKey) {
      showOutcome("pending", "Secure checkout could not open. Check this order before trying again.", payment);
      return;
    }
    let callbackReceived = false;
    try {
      new window.Razorpay({
        key: payment.publicKey,
        order_id: payment.providerOrderId,
        amount: payment.totalMinor,
        currency: "INR",
        name: "Hindu Business Network",
        description: `HBN Premium · ${payment.interval}`,
        handler: (result) => {
          callbackReceived = true;
          if (result.razorpay_order_id !== payment.providerOrderId) {
            showOutcome("pending", "Checkout returned a different order. Check payment status before retrying.", payment);
            return;
          }
          void (async () => {
            try {
              const confirmed = await api<Payment>(`/commerce/payments/${payment.id}/confirm`, "POST", {
                paymentId: result.razorpay_payment_id, signature: result.razorpay_signature,
              });
              showOutcome(confirmed.status === "paid" ? "success" : "pending",
                confirmed.status === "paid" ? "Your Premium membership is active. Your payment record is ready below." :
                  "Payment is processing. Check its status shortly.", confirmed);
            } catch {
              showOutcome("pending", "We could not confirm the result yet. Check payment status before trying again.", payment);
            }
          })();
        },
        modal: { ondismiss: () => { if (!callbackReceived) showOutcome("pending", "Checkout was closed. Check this order before starting another payment.", payment); } },
      }).open();
    } catch {
      showOutcome("pending", "Secure checkout could not open. Check this order before trying again.", payment);
    }
  }

  async function startPurchase(plan: Quote) {
    if (!catalog.data || !catalog.data.checkoutAvailable || busy) return;
    setBusy(true); setError("");
    if (key.current?.interval !== plan.interval) key.current = { interval: plan.interval, value: crypto.randomUUID() };
    try {
      const order = await api<Payment>("/commerce/checkout", "POST", {
        interval: plan.interval, requestKey: key.current.value, settingsRevision: catalog.data.revision,
      });
      if (order.status === "pending") { setPreparedOrder(order); setBusy(false); }
      else showOutcome(order.status === "failed" ? "failed" : "pending",
        order.status === "failed" ? "Checkout could not be prepared. You can review the plan and try again." :
          "Your checkout is being prepared. Check this order before trying again.", order);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not start checkout.");
      setBusy(false);
      catalog.refresh();
    }
  }

  async function requestRefund(payment: Payment, event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const reason = String(new FormData(event.currentTarget).get("reason") ?? "").trim();
    try {
      await api(`/commerce/payments/${payment.id}/refund`, "POST", { reason });
      payments.refresh();
      toast({ title: "Refund requested", description: "Track the request in your payment history.", variant: "success" });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not request a refund."); }
    finally { setBusy(false); }
  }

  async function downloadRecord(payment: Payment) {
    setError("");
    try {
      const response = await memberApiFetch(`/commerce/payments/${payment.id}/receipt`);
      if (!response.ok) throw new Error("Could not download the payment receipt.");
      const url = URL.createObjectURL(await response.blob());
      const anchor = document.createElement("a");
      anchor.href = url; anchor.download = `${payment.receiptNumber ?? payment.id}.pdf`; anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not download the payment receipt."); }
  }

  const monthly = catalog.data?.plans.find((plan) => plan.interval === "monthly");
  const annual = catalog.data?.plans.find((plan) => plan.interval === "annual");
  const annualSaving = monthly && annual ? monthly.subtotalMinor * 12 - annual.subtotalMinor : 0;

  return <section className="flex flex-col gap-5" aria-label="Membership billing">
    {catalog.data?.checkoutAvailable && <Script src="https://checkout.razorpay.com/v1/checkout.js" onReady={() => setReady(true)} onError={() => setError("Secure checkout could not load. Refresh and try again.")} />}
    {error && <Alert variant="destructive"><CircleAlert /><AlertTitle>Payment needs attention</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}
    <State {...catalog}>{catalog.data && <>
      {outcome ? <Card role="status"><CardHeader>
        <div className="mb-2 flex size-12 items-center justify-center rounded-full bg-accent text-primary">
          {outcome.kind === "success" ? <CircleCheck /> : outcome.kind === "pending" ? <Clock3 /> : <CircleAlert />}
        </div>
        <CardTitle>{outcome.kind === "success" ? "Welcome to Premium" : outcome.kind === "pending" ? "Payment status pending" : "Checkout did not complete"}</CardTitle>
        <CardDescription>{outcome.message}</CardDescription>
      </CardHeader><CardContent className="grid gap-4">
        {outcome.payment && <PriceRows subtotal={outcome.payment.subtotalMinor} credit={outcome.payment.creditAppliedMinor} tax={outcome.payment.taxMinor} total={outcome.payment.totalMinor} taxPercent={outcome.payment.taxPercent} />}
        {outcome.payment?.receiptNumber && <p className="text-sm text-muted-foreground">Payment record {outcome.payment.receiptNumber}</p>}
      </CardContent><CardFooter className="flex flex-wrap gap-2">
        {outcome.payment?.status === "pending" && <Button disabled={busy} onClick={() => void checkStatus(outcome.payment!)}>{busy && <LoaderCircle data-icon="inline-start" className="animate-spin" />}Check payment status</Button>}
        <Button variant="outline" onClick={() => setOutcome(null)}>{outcome.kind === "success" ? "View membership and payments" : "Back to plans"}</Button>
      </CardFooter></Card> : review ? <Card><CardHeader><Badge variant="secondary" className="w-fit">Secure checkout</Badge><CardTitle>Review your {review.interval} membership</CardTitle><CardDescription>{preparedOrder ? "Confirm the exact order total, including any referral credit, before paying." : "Review the plan price before creating an order."}</CardDescription></CardHeader>
        <CardContent className="grid gap-5"><PriceRows subtotal={preparedOrder?.subtotalMinor ?? review.subtotalMinor} credit={preparedOrder?.creditAppliedMinor ?? 0} tax={preparedOrder?.taxMinor ?? review.taxMinor} total={preparedOrder?.totalMinor ?? review.totalMinor} taxPercent={preparedOrder?.taxPercent ?? catalog.data.taxPercent} />
          <p className="text-sm text-muted-foreground">One-time payment. No automatic renewal. You may request a refund within {preparedOrder?.refundDays ?? catalog.data.refundDays} days after confirmation. <Link href="/refund-policy" className="underline">Refund policy</Link></p>
          <p className="text-sm text-muted-foreground">Premium access starts only after the backend confirms a captured payment. Business verification requires separate staff review.</p>
        </CardContent><CardFooter className="flex flex-wrap gap-2"><Button disabled={busy || !ready} onClick={() => preparedOrder ? (setBusy(true), openCheckout(preparedOrder)) : void startPurchase(review)}>{busy && <LoaderCircle data-icon="inline-start" className="animate-spin" />}{preparedOrder ? "Pay with Razorpay" : "Prepare secure order"} <ArrowRight data-icon="inline-end" /></Button><Button variant="outline" disabled={busy} onClick={() => { setReview(null); setPreparedOrder(null); }}>Back to plans</Button></CardFooter></Card> : <>
        {!catalog.data.checkoutAvailable && <Alert><Clock3 /><AlertTitle>Paid membership is opening soon</AlertTitle><AlertDescription>Plans and prices are visible now. Secure checkout will appear here when payment testing is complete. Your free membership remains active.</AlertDescription></Alert>}
        <div className="grid gap-4 md:grid-cols-3">
          <Card><CardHeader><Badge variant="secondary" className="w-fit">Always available</Badge><CardTitle>Free</CardTitle><CardDescription>Keep building your HBN presence.</CardDescription></CardHeader><CardContent className="grid gap-3"><p className="text-3xl font-semibold">₹0</p><p className="text-sm">Business profile, public opportunities and community access.</p></CardContent><CardFooter><Badge variant="outline">Included with your account</Badge></CardFooter></Card>
          {catalog.data.plans.map((plan) => <Card key={plan.interval}><CardHeader><Badge variant={plan.interval === "annual" ? "default" : "secondary"} className="w-fit">{plan.interval === "annual" ? "Best value" : "Flexible"}</Badge><CardTitle>Premium · {plan.interval === "annual" ? "Annual" : "Monthly"}</CardTitle><CardDescription>{plan.interval === "annual" ? `${catalog.data!.annualDiscountPercent}% off 12 monthly payments` : "One month of Premium access"}</CardDescription></CardHeader><CardContent className="grid gap-4">
            <p className="text-3xl font-semibold">{money(plan.subtotalMinor)}<span className="ml-1 text-sm font-normal text-muted-foreground">before tax</span></p>
            {plan.interval === "annual" && annualSaving > 0 && <p className="text-sm font-medium text-primary">Save {money(annualSaving)} before tax</p>}
            <PriceRows subtotal={plan.subtotalMinor} credit={0} tax={plan.taxMinor} total={plan.totalMinor} taxPercent={catalog.data!.taxPercent} />
            <ul className="grid gap-2 text-sm">{catalog.data!.entitlements.map((item) => <li key={item} className="flex items-start gap-2"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{labels[item] ?? item}</li>)}<li className="flex items-start gap-2"><Crown className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />Premium member badge while active</li></ul>
          </CardContent><CardFooter><Button className="w-full" disabled={busy || !catalog.data!.checkoutAvailable} onClick={() => setReview(plan)}>Review {plan.interval} plan <ArrowRight data-icon="inline-end" /></Button></CardFooter></Card>)}
        </div>
        <p className="text-sm text-muted-foreground">Prices are shown before tax. No automatic renewal. Read the <Link href="/refund-policy" className="underline">refund policy</Link> before purchase.</p>
      </>}
    </>}</State>

    <Card><CardHeader><CardTitle>Payments & records</CardTitle><CardDescription>Check a pending order before starting another purchase.</CardDescription></CardHeader><CardContent className="grid gap-3"><State {...payments}>{payments.data?.items.length === 0 && <p className="text-sm text-muted-foreground">No payments yet. Your free membership remains available.</p>}{payments.data?.items.map((payment) => <Card key={payment.id}><CardHeader><div className="flex flex-wrap items-center justify-between gap-2"><CardTitle>{payment.interval === "annual" ? "Annual" : "Monthly"} Premium</CardTitle><Badge variant="secondary">{payment.status.replaceAll("_", " ")}</Badge></div><CardDescription>{payment.receiptNumber ?? `Order ${payment.id}`}</CardDescription></CardHeader><CardContent className="grid gap-3"><p className="text-lg font-semibold">{money(payment.totalMinor)}</p>{payment.creditAppliedMinor > 0 && <p className="text-sm text-muted-foreground">Referral credit applied: {money(payment.creditAppliedMinor)}</p>}
      {payment.status === "pending" && <div className="flex flex-wrap gap-2"><Button disabled={busy} onClick={() => void checkStatus(payment)}><RefreshCw data-icon="inline-start" />Check status</Button><Button variant="outline" disabled={busy || !ready || !catalog.data?.checkoutAvailable} onClick={() => { setBusy(true); openCheckout(payment); }}>Resume checkout</Button></div>}
      {payment.receiptNumber && <Button variant="outline" className="w-fit" onClick={() => void downloadRecord(payment)}><ReceiptText data-icon="inline-start" />Download payment receipt</Button>}
      {payment.status === "paid" && <form onSubmit={(event) => void requestRefund(payment, event)}><FieldGroup><Field><FieldLabel htmlFor={`reason-${payment.id}`}>Reason for refund</FieldLabel><textarea id={`reason-${payment.id}`} name="reason" className="min-h-24 w-full rounded-lg border bg-background p-3 text-sm" placeholder="Tell us why you are requesting a refund" required minLength={5} maxLength={500} disabled={busy} /></Field><Button type="submit" variant="outline" disabled={busy}>Request refund</Button></FieldGroup></form>}
    </CardContent></Card>)}</State></CardContent></Card>
  </section>;
}
