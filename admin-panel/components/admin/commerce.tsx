"use client"
import { useState, type FormEvent } from "react"
import { useAdminAuth } from "@/components/admin-auth-provider"
import { Heading, Results, useData, useRequest, usePages, type Page } from "./data"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel, FieldDescription } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Spinner } from "@/components/ui/spinner"

type Settings = {
  revision: number; monthlyAmountMinor: number; annualDiscountPercent: number;
  taxPercent: number; refundDays: number; whatsappNumber: string;
  checkoutEnabled: boolean; checkoutAvailable: boolean;
  providerReady: boolean; provider: string;
  supplierLegalName: string; supplierAddress: string; supplierGstin: string; supplierSac: string;
}
type Payment = {
  id: string; userId: string; interval: string; totalMinor: number;
  status: string; receiptNumber: string | null; refundReason: string | null;
}
type ReferralCredit = { id: string; referrerId: string; referredUserId: string; sourceOrderId: string; appliedOrderId: string | null; amountMinor: number; status: string; eligibleAt: string }
const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(value / 100)

function SettingsForm({ initial, saved }: { initial: Settings; saved: () => void }) {
  const request = useRequest()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true); setError("")
    try {
      await request("commerce/settings", undefined, {
        revision: initial.revision,
        monthlyAmountMinor: Math.round(Number(form.get("monthly")) * 100),
        annualDiscountPercent: Number(form.get("discount")),
        taxPercent: Number(form.get("tax")),
        refundDays: Number(form.get("refund")),
        whatsappNumber: String(form.get("whatsapp")).trim(),
        checkoutEnabled: initial.providerReady ? form.get("enabled") === "on" : initial.checkoutEnabled,
        supplierLegalName: String(form.get("supplierName") ?? "").trim(),
        supplierAddress: String(form.get("supplierAddress") ?? "").trim(),
        supplierGstin: String(form.get("supplierGstin") ?? "").trim().toUpperCase(),
        supplierSac: String(form.get("supplierSac") ?? "").trim(),
      })
      saved()
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save settings.") }
    finally { setBusy(false) }
  }
  return <form onSubmit={submit}>
    <FieldGroup>
      {error && <Alert variant="destructive"><AlertTitle>Settings were not saved</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}
      <Field><FieldLabel htmlFor="monthly">Monthly price before tax (₹)</FieldLabel><Input id="monthly" name="monthly" type="number" min="1" max="100000" step="0.01" required defaultValue={initial.monthlyAmountMinor / 100} disabled={busy} /></Field>
      <Field><FieldLabel htmlFor="discount">Annual discount (%)</FieldLabel><Input id="discount" name="discount" type="number" min="0" max="90" step="1" required defaultValue={initial.annualDiscountPercent} disabled={busy} /><FieldDescription>Applied to 12 months before tax.</FieldDescription></Field>
      <Field><FieldLabel htmlFor="tax">Tax (%)</FieldLabel><Input id="tax" name="tax" type="number" min="0" max="50" step="1" required defaultValue={initial.taxPercent} disabled={busy} /></Field>
      <Field><FieldLabel htmlFor="refund">Refund request window (days)</FieldLabel><Input id="refund" name="refund" type="number" min="0" max="180" step="1" required defaultValue={initial.refundDays} disabled={busy} /><FieldDescription>New prices and terms apply to new orders. Existing payments retain their original terms.</FieldDescription></Field>
      <Field><FieldLabel htmlFor="whatsapp">Official WhatsApp number</FieldLabel><Input id="whatsapp" name="whatsapp" type="tel" inputMode="tel" maxLength={15} pattern="[1-9][0-9]{7,14}" placeholder="Country code and number, without +" defaultValue={initial.whatsappNumber} disabled={busy} /><FieldDescription>Leave empty to hide public WhatsApp contact buttons.</FieldDescription></Field>
      <div className="rounded-xl border bg-muted/30 p-4"><h3 className="font-semibold">Billing supplier details</h3><p className="mt-1 text-sm text-muted-foreground">These details are saved with new payment orders. Existing records keep their original snapshot. Receipts remain payment records; tax invoices require a separate GST review.</p></div>
      <Field><FieldLabel htmlFor="supplierName">Registered legal name</FieldLabel><Input id="supplierName" name="supplierName" maxLength={120} placeholder="Registered business or organization name" defaultValue={initial.supplierLegalName} disabled={busy} /></Field>
      <Field><FieldLabel htmlFor="supplierAddress">Registered billing address</FieldLabel><Input id="supplierAddress" name="supplierAddress" maxLength={300} placeholder="Street, city, state and postal code" defaultValue={initial.supplierAddress} disabled={busy} /></Field>
      <Field><FieldLabel htmlFor="supplierGstin">GSTIN</FieldLabel><Input id="supplierGstin" name="supplierGstin" maxLength={15} pattern="[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]" placeholder="Leave blank if not registered" defaultValue={initial.supplierGstin} disabled={busy} /></Field>
      <Field><FieldLabel htmlFor="supplierSac">Service accounting code</FieldLabel><Input id="supplierSac" name="supplierSac" inputMode="numeric" maxLength={8} pattern="[0-9]{4,8}" placeholder="4 to 8 digits" defaultValue={initial.supplierSac} disabled={busy} /></Field>
      <Field><div className="flex items-center gap-3"><input id="enabled" name="enabled" type="checkbox" className="size-5 accent-primary" defaultChecked={initial.checkoutEnabled} disabled={busy || !initial.providerReady} /><FieldLabel htmlFor="enabled">Enable paid checkout</FieldLabel></div></Field>
      {!initial.providerReady && <Alert><AlertTitle>Payment setup incomplete</AlertTitle><AlertDescription>Checkout remains off until the server has matching provider credentials and a webhook secret. Never enter payment secrets here.</AlertDescription></Alert>}
      {initial.providerReady && <FieldDescription>Provider credentials are present. Complete supplier tax fields for taxable checkout, then verify test checkout and webhook delivery before enabling member purchases.</FieldDescription>}
      <Button disabled={busy} type="submit">{busy && <Spinner data-icon="inline-start" />}Save settings</Button>
    </FieldGroup>
  </form>
}
export function Commerce() {
  const { admin } = useAdminAuth()
  return admin?.role === "super_admin" ? <CommerceContent /> : <Alert><AlertTitle>Super admin access required</AlertTitle><AlertDescription>Only super admins can change prices or review payments.</AlertDescription></Alert>
}
function CommerceContent() {
  const result = useData<Settings>("commerce/settings")
  const referrals = useData<{ pending: number; available: number; reserved: number; redeemed: number; revoked: number; creditPerReferralMinor: number }>("commerce/referrals")
  const credits = usePages<Page<ReferralCredit>>("commerce/referrals/list")
  const payments = usePages<Page<Payment>>("commerce/payments")
  const request = useRequest()
  const [refundBusy, setRefundBusy] = useState<string | null>(null)
  const [refundError, setRefundError] = useState("")
  async function processRefund(id: string) {
    if (!window.confirm("Process this member's refund through the payment provider?")) return
    setRefundBusy(id); setRefundError("")
    try {
      await request(`commerce/payments/${id}/refund`, undefined, {}, "POST")
      payments.refresh()
    } catch (e) { setRefundError(e instanceof Error ? e.message : "Could not confirm refund status.") }
    finally { setRefundBusy(null) }
  }
  return <div className="flex flex-col gap-6">
    <Heading title="Billing & contact" subtitle="Manage membership prices, refund terms and public WhatsApp contact." {...result} />
    <Results {...result}>{result.data && <Card><CardHeader><CardTitle>Commercial settings</CardTitle><CardDescription>Changes are versioned and recorded. Checkout is {result.data.checkoutAvailable ? "available" : "disabled"}.</CardDescription></CardHeader><CardContent><SettingsForm key={result.data.revision} initial={result.data} saved={result.refresh} /></CardContent></Card>}</Results>
    <Card><CardHeader><CardTitle>Direct referral credits</CardTitle><CardDescription>₹100 is reserved for an eligible paid referral after the original refund window closes.</CardDescription></CardHeader><CardContent><Results {...referrals}>{referrals.data && <div className="grid gap-3 sm:grid-cols-4">{[["Awaiting eligibility", referrals.data.pending], ["Available", referrals.data.available], ["In checkout", referrals.data.reserved], ["Redeemed", referrals.data.redeemed]].map(([label, count]) => <div key={String(label)} className="rounded-xl border bg-muted/40 p-4"><p className="text-sm text-muted-foreground">{label}</p><p className="text-2xl font-semibold">{count}</p></div>)}</div>}</Results></CardContent></Card>
    <Card><CardHeader><CardTitle>Referral credit records</CardTitle><CardDescription>Each record links one direct referred member to one verified source payment.</CardDescription></CardHeader><CardContent className="grid gap-3"><Results {...credits} empty={credits.data?.items.length === 0 ? "No referral credits yet" : undefined}>{credits.data?.items.map(credit => <div key={credit.id} className="rounded-xl border p-4 text-sm"><div className="flex flex-wrap items-center justify-between gap-2"><strong>{money(credit.amountMinor)} credit</strong><Badge variant="secondary">{credit.status}</Badge></div><p className="mt-2 break-all text-muted-foreground">Referrer {credit.referrerId} · Referred member {credit.referredUserId}</p><p className="break-all text-muted-foreground">Source payment {credit.sourceOrderId}</p><p className="text-muted-foreground">Eligible {new Date(credit.eligibleAt).toLocaleDateString("en-IN")}</p></div>)}</Results>{credits.pager}</CardContent></Card>
    <Card><CardHeader><CardTitle>Payments and refund requests</CardTitle><CardDescription>Confirmed provider payments only. A requested refund is not a completed refund.</CardDescription></CardHeader><CardContent className="flex flex-col gap-4">
      {refundError && <Alert variant="destructive"><AlertTitle>Refund needs attention</AlertTitle><AlertDescription>{refundError}</AlertDescription></Alert>}
      <Results {...payments} empty={payments.data?.items.length === 0 ? "No payments yet" : undefined}>
        {payments.data?.items.map(payment => <Card key={payment.id}><CardHeader><CardTitle className="break-all">{payment.receiptNumber ?? payment.id}</CardTitle><CardDescription className="break-all">Member {payment.userId}</CardDescription></CardHeader><CardContent className="flex flex-col gap-2"><Badge variant="secondary" className="w-fit">{payment.status}</Badge><p>{money(payment.totalMinor)} · {payment.interval}</p>{payment.refundReason && <p className="break-words">Refund reason: {payment.refundReason}</p>}{["refund_requested", "refunding"].includes(payment.status) && <Button variant="outline" className="w-fit" disabled={refundBusy !== null} onClick={() => void processRefund(payment.id)}>{refundBusy === payment.id && <Spinner data-icon="inline-start" />}{payment.status === "refunding" ? "Check refund status" : "Process refund"}</Button>}</CardContent></Card>)}
      </Results>{payments.pager}
    </CardContent></Card>
  </div>
}
