"use client";
import { useEffect, useState, type FormEvent } from "react";
import { api, State, Title, useData, type Page, type Profile } from "./shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Alert, AlertDescription } from "@/components/ui/alert";

type Meeting = { id: string; initiatorId: string; peerId: string; topic: string; happenedAt: string; status: string };
type Deal = { id: string; leadId: string; sellerId: string; referrerId: string; amountMinor: number; occurredAt: string; status: string };
type Lead = { id: string; title: string; status: string };
type Connection = { otherMemberId: string };

function id() { return crypto.randomUUID().replaceAll("-", ""); }
function day(value: string) { return new Date(value).toLocaleDateString("en-IN"); }
function amountMinor(value: string) {
  if (!/^\d{1,10}(?:\.\d{1,2})?$/.test(value)) throw new Error("Enter an amount in rupees with at most two decimal places.");
  const [whole, fraction = ""] = value.split(".");
  const minor = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (minor < 100 || minor > 1_000_000_000_000) throw new Error("Enter an amount between ₹1 and ₹10,000,000,000.");
  return minor;
}

export function NetworkingActivity({ meId }: { meId: string }) {
  const [meetingBefore, setMeetingBefore] = useState("");
  const [dealBefore, setDealBefore] = useState("");
  const [meetingRequestId, setMeetingRequestId] = useState("");
  const [dealRequestId, setDealRequestId] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [names, setNames] = useState<Record<string, string>>({});
  const meetings = useData<Page<Meeting>>(`/networking/meetings${meetingBefore ? `?before=${meetingBefore}` : ""}`);
  const deals = useData<Page<Deal>>(`/networking/deals${dealBefore ? `?before=${dealBefore}` : ""}`);
  const stats = useData<{ confirmedMeetings: number; confirmedDeals: number; confirmedAmountMinor: number }>("/networking/stats");
  const connections = useData<Page<Connection>>("/connections?limit=50");
  const leads = useData<Page<Lead>>("/business-leads/received");
  useEffect(() => {
    let active = true;
    void Promise.all((connections.data?.items ?? []).map(async row => {
      try { const profile = await api<Profile>(`/members/${row.otherMemberId}/profile`); return [row.otherMemberId, profile.displayName] as const; }
      catch { return [row.otherMemberId, "Connected member"] as const; }
    })).then(entries => { if (active) setNames(Object.fromEntries(entries)); });
    return () => { active = false; };
  }, [connections.data]);
  async function createMeeting(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const form = event.currentTarget, data = new FormData(form);
    try {
      const clientId = meetingRequestId || id(); setMeetingRequestId(clientId);
      await api("/networking/meetings", "POST", { clientId, peerId: data.get("peerId"), topic: String(data.get("topic") ?? "").trim(), happenedAt: new Date(`${data.get("happenedAt")}T12:00:00`).toISOString() });
      form.reset(); setMeetingRequestId(""); meetings.refresh(); setMessage("Meeting sent for confirmation.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not record meeting."); }
    finally { setBusy(false); }
  }
  async function createDeal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const form = event.currentTarget, data = new FormData(form);
    try {
      const clientId = dealRequestId || id(); setDealRequestId(clientId);
      await api("/networking/deals", "POST", { clientId, leadId: data.get("leadId"), amountMinor: amountMinor(String(data.get("amount") ?? "")), occurredAt: new Date(`${data.get("occurredAt")}T12:00:00`).toISOString() });
      form.reset(); setDealRequestId(""); deals.refresh(); setMessage("Closed-business record sent for confirmation.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not record closed business."); }
    finally { setBusy(false); }
  }
  async function act(path: string, body: unknown, success: string) {
    setBusy(true); setMessage("");
    try { await api(path, path.endsWith("/reverse") ? "POST" : "PATCH", body); meetings.refresh(); deals.refresh(); stats.refresh(); setMessage(success); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not update activity."); }
    finally { setBusy(false); }
  }
  return <section className="grid gap-6">
    <Title title="Networking activity" description="Log one-to-one meetings and confirm closed business with the other member. Amounts are private to both members and staff." refresh={() => { meetings.refresh(); deals.refresh(); stats.refresh(); }} />
    {message && <Alert><AlertDescription>{message}</AlertDescription></Alert>}
    {stats.data && <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{([['Confirmed meetings', stats.data.confirmedMeetings], ['Confirmed deals', stats.data.confirmedDeals], ['Your confirmed revenue', `₹${(stats.data.confirmedAmountMinor / 100).toLocaleString("en-IN")}`]] as const).map(([label, value]) => <Card key={label}><CardContent className="p-4"><p className="text-sm text-muted-foreground">{label}</p><p className="text-xl font-semibold">{value}</p></CardContent></Card>)}</div>}
    <Card><CardHeader><CardTitle>Record a one-to-one meeting</CardTitle><CardDescription>The other connected member must confirm it before it counts.</CardDescription></CardHeader><CardContent><form onChange={() => setMeetingRequestId("")} onSubmit={event => void createMeeting(event)}><FieldGroup>
      <Field><FieldLabel htmlFor="meeting-peer">Connected member</FieldLabel><select id="meeting-peer" name="peerId" required className="h-10 rounded-lg border bg-background px-3"><option value="">Choose a member</option>{connections.data?.items.map(row => <option key={row.otherMemberId} value={row.otherMemberId}>{names[row.otherMemberId] ?? "Connected member"}</option>)}</select></Field>
      <Field><FieldLabel htmlFor="meeting-topic">Discussion topic</FieldLabel><Input id="meeting-topic" name="topic" minLength={8} maxLength={160} required placeholder="What did you discuss?" /></Field>
      <Field><FieldLabel htmlFor="meeting-date">Meeting date</FieldLabel><Input id="meeting-date" name="happenedAt" type="date" max={new Date().toISOString().slice(0, 10)} required /></Field>
      <Button disabled={busy || !connections.data?.items.length}>Request confirmation</Button>
    </FieldGroup></form></CardContent></Card>
    <div className="grid gap-3"><h2 className="text-lg font-semibold">One-to-one meetings</h2><State {...meetings} empty="No meetings recorded yet.">{meetings.data?.items.map(row => <Card key={row.id}><CardHeader><div className="flex justify-between gap-2"><CardTitle>{row.topic}</CardTitle><Badge variant="secondary">{row.status}</Badge></div><CardDescription>{day(row.happenedAt)}</CardDescription></CardHeader><CardContent className="flex flex-wrap gap-2">{row.status === "pending" && (row.peerId === meId ? <><Button size="sm" disabled={busy} onClick={() => void act(`/networking/meetings/${row.id}/status`, { status: "confirmed" }, "Meeting confirmed.")}>Confirm</Button><Button size="sm" variant="outline" disabled={busy} onClick={() => void act(`/networking/meetings/${row.id}/status`, { status: "declined" }, "Meeting declined.")}>Decline</Button></> : <Button size="sm" variant="outline" disabled={busy} onClick={() => void act(`/networking/meetings/${row.id}/status`, { status: "withdrawn" }, "Meeting withdrawn.")}>Withdraw</Button>)}</CardContent></Card>)}</State>{meetings.data?.nextCursor && <Button variant="outline" onClick={() => setMeetingBefore(meetings.data!.nextCursor!)}>More meetings</Button>}</div>
    <Card><CardHeader><CardTitle>Record closed business</CardTitle><CardDescription>Select a lead you marked won. Enter the revenue before tax in rupees. The referrer must confirm the amount before it counts. A reversal removes it from totals and lets you submit a corrected record.</CardDescription></CardHeader><CardContent><form onChange={() => setDealRequestId("")} onSubmit={event => void createDeal(event)}><FieldGroup>
      <Field><FieldLabel htmlFor="deal-lead">Won lead</FieldLabel><select id="deal-lead" name="leadId" required className="h-10 rounded-lg border bg-background px-3"><option value="">Choose a lead</option>{leads.data?.items.filter(row => row.status === "won").map(row => <option key={row.id} value={row.id}>{row.title}</option>)}</select></Field>
      <Field><FieldLabel htmlFor="deal-amount">Revenue before tax (₹)</FieldLabel><Input id="deal-amount" name="amount" inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,2})?" required placeholder="e.g. 5000.00" /></Field>
      <Field><FieldLabel htmlFor="deal-date">Deal date</FieldLabel><Input id="deal-date" name="occurredAt" type="date" max={new Date().toISOString().slice(0, 10)} required /></Field>
      <Button disabled={busy || !leads.data?.items.some(row => row.status === "won")}>Request confirmation</Button>
    </FieldGroup></form></CardContent></Card>
    <div className="grid gap-3"><h2 className="text-lg font-semibold">Closed-business records</h2><State {...deals} empty="No closed-business records yet.">{deals.data?.items.map(row => <Card key={row.id}><CardHeader><div className="flex justify-between gap-2"><CardTitle>₹{(row.amountMinor / 100).toLocaleString("en-IN")}</CardTitle><Badge variant="secondary">{row.status}</Badge></div><CardDescription>{day(row.occurredAt)} · Private to both members and staff</CardDescription></CardHeader><CardContent className="grid gap-3">{row.status === "pending" && <div className="flex flex-wrap gap-2">{row.referrerId === meId ? <><Button size="sm" disabled={busy} onClick={() => void act(`/networking/deals/${row.id}/status`, { status: "confirmed" }, "Deal confirmed.")}>Confirm amount</Button><Button size="sm" variant="outline" disabled={busy} onClick={() => void act(`/networking/deals/${row.id}/status`, { status: "declined" }, "Deal declined.")}>Decline</Button></> : <Button size="sm" variant="outline" disabled={busy} onClick={() => void act(`/networking/deals/${row.id}/status`, { status: "withdrawn" }, "Deal withdrawn.")}>Withdraw</Button>}</div>}{row.status === "confirmed" && <form onSubmit={event => { event.preventDefault(); const form = event.currentTarget; void act(`/networking/deals/${row.id}/reverse`, { reason: String(new FormData(form).get("reason") ?? "").trim() }, "Deal reversed. It no longer counts in totals."); }} className="grid gap-2"><Field><FieldLabel htmlFor={`reverse-${row.id}`}>Reverse this record</FieldLabel><Input id={`reverse-${row.id}`} name="reason" minLength={8} maxLength={500} required placeholder="Reason for reversal or correction" /></Field><Button size="sm" variant="outline" className="w-fit" disabled={busy}>Reverse record</Button></form>}</CardContent></Card>)}</State>{deals.data?.nextCursor && <Button variant="outline" onClick={() => setDealBefore(deals.data!.nextCursor!)}>More records</Button>}</div>
  </section>;
}
