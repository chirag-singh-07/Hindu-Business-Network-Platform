"use client";
import Script from "next/script";
import Link from "next/link";
import { useState, useRef, type FormEvent } from "react";
import { api, State, useData } from "./shared";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast-provider";

type Quote = { interval: "monthly" | "annual"; subtotalMinor: number; taxMinor: number; totalMinor: number };
type Catalog = { revision: number; checkoutAvailable: boolean; taxPercent: number; refundDays: number; annualDiscountPercent: number; plans: Quote[] };
type Payment = Quote & { id: string; status: string; providerOrderId: string | null; publicKey: string | null; receiptNumber: string | null; paidAt: string | null; refundDays: number; creditAppliedMinor: number };
type RazorpayOptions = { key: string; order_id: string; amount: number; currency: string; name: string; description: string; handler: (result: { razorpay_payment_id: string; razorpay_signature: string; razorpay_order_id: string }) => void; modal: { ondismiss: () => void } };
declare global { interface Window { Razorpay?: new (options: RazorpayOptions) => { open: () => void }; } }
const money = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(n / 100);

export function Billing({ onPaid }: { onPaid: () => void }) {
  const catalog = useData<Catalog>("/commerce/catalog");
  const payments = useData<{ items: Payment[]; nextCursor: string | null }>("/commerce/payments");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const key = useRef<{ interval: string; value: string } | null>(null);
  const { toast } = useToast();
  async function sync(payment: Payment) {
    setBusy(true); setError("");
    try {
      const confirmed = await api<Payment>("/commerce/payments/" + payment.id + "/sync", "POST");
      payments.refresh(); onPaid();
      toast({ title: confirmed.status === "paid" ? "Payment confirmed" : "Payment is still pending", description: confirmed.status === "paid" ? "Your membership and receipt are ready." : "No access is granted until the provider confirms payment.", variant: "success" });
    } catch (e) { setError(e instanceof Error ? e.message : "Could not check payment."); }
    finally { setBusy(false); }
  }
  function open(payment: Payment) {
    if (!window.Razorpay || !payment.providerOrderId || !payment.publicKey) {
      setError("Checkout is not ready. Refresh and try again."); setBusy(false); return;
    }
    new window.Razorpay({
      key: payment.publicKey, order_id: payment.providerOrderId,
      amount: payment.totalMinor, currency: "INR", name: "Hindu Business Network",
      description: "HBN Premium · " + payment.interval,
      handler: (result) => {
        if (result.razorpay_order_id !== payment.providerOrderId) {
          setError('Checkout returned an unexpected order. Check payment status before retrying.'); setBusy(false); return;
        }
        void (async () => {
          try {
            const confirmed = await api<Payment>('/commerce/payments/' + payment.id + '/confirm', 'POST', {
              paymentId: result.razorpay_payment_id, signature: result.razorpay_signature,
            });
            payments.refresh(); onPaid();
            if (confirmed.status !== 'paid') setError('Payment is processing. Use Check payment status shortly.');
            else toast({ title: 'Payment confirmed', description: 'Your membership and receipt are ready.', variant: 'success' });
          } catch (e) { setError(e instanceof Error ? e.message : 'Could not confirm payment. Check payment status.'); }
          finally { setBusy(false); }
        })();
      },
      modal: { ondismiss: () => { setBusy(false); payments.refresh(); } },
    }).open();
  }
  async function buy(interval: "monthly" | "annual") {
    if (!catalog.data || busy) return;
    setBusy(true); setError("");
    if (key.current?.interval !== interval) key.current = { interval, value: crypto.randomUUID() };
    try {
      const payment = await api<Payment>("/commerce/checkout", "POST", {
        interval, requestKey: key.current.value, settingsRevision: catalog.data.revision,
      });
      if (payment.status === "pending") {
        const agreed = window.confirm(`Confirm ${payment.interval} HBN Premium: ${money(payment.subtotalMinor + payment.creditAppliedMinor)} before credit, ${money(payment.creditAppliedMinor)} referral credit, ${money(payment.taxMinor)} tax, ${money(payment.totalMinor)} to pay. ${payment.refundDays}-day refund request window.`);
        if (agreed) open(payment); else { setBusy(false); payments.refresh(); }
      }
      else {
        setBusy(false); payments.refresh();
        if (payment.status === "failed") { key.current = null; setError("Checkout could not be created. Please try again."); }
        else if (payment.status === "creating") setError("Your checkout is being prepared. Please wait, then refresh.");
        else { key.current = null; onPaid(); }
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Could not start checkout."); setBusy(false); catalog.refresh(); }
  }
  async function refund(payment: Payment, event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const reason = new FormData(event.currentTarget).get("reason");
    try {
      await api("/commerce/payments/" + payment.id + "/refund", "POST", { reason });
      payments.refresh(); toast({ title: "Refund requested", description: "You can track its status here.", variant: "success" });
    } catch (e) { setError(e instanceof Error ? e.message : "Could not request refund."); }
    finally { setBusy(false); }
  }
  function receipt(payment: Payment) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(payment, null, 2)], { type: "application/json" }));
    const anchor = document.createElement("a"); anchor.href = url;
    anchor.download = payment.receiptNumber + ".json"; anchor.click(); URL.revokeObjectURL(url);
  }
  return <section className="flex flex-col gap-5" aria-label="Membership billing">
    {catalog.data?.checkoutAvailable && <Script src="https://checkout.razorpay.com/v1/checkout.js" onReady={() => setReady(true)} onError={() => setError("Could not load secure checkout. Refresh to retry.")} />}
    {error && <Alert variant="destructive"><AlertTitle>Billing needs attention</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}
    <State {...catalog}>{catalog.data && <>
      <div className="grid gap-4 sm:grid-cols-2">
        {catalog.data.plans.map(plan => <Card key={plan.interval}><CardHeader><CardTitle>Premium · {plan.interval}</CardTitle><CardDescription>{plan.interval === "annual" ? catalog.data!.annualDiscountPercent + "% off 12 monthly payments" : "One month of premium access"}</CardDescription></CardHeader><CardContent className="flex flex-col gap-3">
          <p className="text-3xl font-semibold">{money(plan.subtotalMinor)}<span className="text-sm font-normal"> before tax</span></p>
          <p className="text-sm text-muted-foreground">{catalog.data!.taxPercent}% tax: {money(plan.taxMinor)} · Total: {money(plan.totalMinor)}</p>
          <p className="text-sm">Direct messaging and premium directory tools. Business verification remains subject to review.</p>
          <Button disabled={busy || !ready || !catalog.data!.checkoutAvailable} onClick={() => void buy(plan.interval)}>{catalog.data!.checkoutAvailable ? "Continue to secure checkout" : "Checkout not available yet"}</Button>
        </CardContent></Card>)}
      </div>
      <p className="text-sm text-muted-foreground">One-time payment. No automatic renewal. Request a refund within {catalog.data.refundDays} days of payment confirmation. Your receipt retains the terms accepted at purchase. <Link href="/refund-policy" className="underline">Read the refund policy</Link>.</p>
    </>}</State>
    <Card><CardHeader><CardTitle>Payments & receipts</CardTitle><CardDescription>Check pending payments here if you closed checkout.</CardDescription></CardHeader><CardContent className="flex flex-col gap-4">
      <State {...payments}>{payments.data?.items.length === 0 && <p>No payments yet. Your free membership remains available.</p>}
        {payments.data?.items.map(payment => <Card key={payment.id}><CardHeader><CardTitle>{money(payment.totalMinor)} · {payment.interval}</CardTitle><CardDescription className="break-all">{payment.receiptNumber ?? payment.id}</CardDescription></CardHeader><CardContent className="flex flex-col gap-3">
          <Badge variant="secondary" className="w-fit">{payment.status.replaceAll("_", " ")}</Badge>
          {payment.creditAppliedMinor > 0 && <p className="text-sm">Referral credit applied: {money(payment.creditAppliedMinor)} · Tax: {money(payment.taxMinor)}</p>}
          {payment.status === "pending" && <div className="flex flex-wrap gap-2"><Button disabled={busy} onClick={() => void sync(payment)}>Check payment status</Button><Button variant="outline" disabled={busy || !ready} onClick={() => { setBusy(true); open(payment); }}>Resume checkout</Button></div>}
          {payment.receiptNumber && <Button variant="outline" onClick={() => receipt(payment)}>Download receipt</Button>}
          {payment.status === "paid" && <form onSubmit={event => void refund(payment, event)}><FieldGroup><Field><FieldLabel htmlFor={"reason-" + payment.id}>Reason for refund</FieldLabel><textarea id={"reason-" + payment.id} name="reason" className="min-h-24 w-full rounded-lg border bg-background p-3 text-sm" placeholder="Tell us why you are requesting a refund" required minLength={5} maxLength={500} disabled={busy} /></Field><Button type="submit" variant="outline" disabled={busy}>Request refund</Button></FieldGroup></form>}
        </CardContent></Card>)}
      </State>
    </CardContent></Card>
  </section>;
}
