"use client";
import { useEffect, useState, type FormEvent } from "react";
import { api, State, Title, useData, type Page, type Profile } from "./shared";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

type Lead = { id: string; senderId: string; recipientId: string; title: string; summary: string; status: string; createdAt: string; history: { status: string; at: string }[] };
type Connection = { otherMemberId: string };

export function BusinessLeads() {
  const [side, setSide] = useState<"sent" | "received">("received");
  const [before, setBefore] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [names, setNames] = useState<Record<string, string>>({});
  const [clientId, setClientId] = useState("");
  const connections = useData<Page<Connection>>("/connections?limit=50");
  const path = `/business-leads/${side}${before ? `?before=${before}` : ""}`;
  const list = useData<Page<Lead>>(path);
  const stats = useData<{ sent: number; received: number; wonReported: number }>("/business-leads/stats");
  useEffect(() => {
    const peers = connections.data?.items ?? [];
    let active = true;
    void Promise.all(peers.map(async ({ otherMemberId }) => {
      try {
        const profile = await api<Profile>(`/members/${otherMemberId}/profile`);
        return [otherMemberId, profile.displayName] as const;
      } catch { return [otherMemberId, "Connected member"] as const; }
    })).then(entries => { if (active) setNames(Object.fromEntries(entries)); });
    return () => { active = false; };
  }, [connections.data]);
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      const id = clientId || crypto.randomUUID().replaceAll("-", "");
      if (!clientId) setClientId(id);
      await api("/business-leads", "POST", { ...Object.fromEntries(["recipientId", "title", "summary"].map(key => [key, String(data.get(key) ?? "").trim()])), clientId: id });
      form.reset(); setClientId(""); setSide("sent"); setBefore(""); list.refresh(); setMessage("Lead sent to your connection.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not send lead."); }
    finally { setBusy(false); }
  }
  async function change(id: string, status: string) {
    setBusy(true); setMessage("");
    try { await api(`/business-leads/${id}/status`, "PATCH", { status }); list.refresh(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not update lead."); }
    finally { setBusy(false); }
  }
  return <section className="grid gap-5">
    <Title title="Business leads" description="Introduce an opportunity to a connected member and track its progress. Keep third-party contact details out of the summary." refresh={list.refresh} />
    {stats.data && <div className="grid grid-cols-3 gap-2">{([['Sent', stats.data.sent], ['Received', stats.data.received], ['Won (reported)', stats.data.wonReported]] as const).map(([label, value]) => <Card key={label}><CardContent className="p-4"><p className="text-sm text-muted-foreground">{label}</p><p className="text-2xl font-semibold tabular-nums">{value}</p></CardContent></Card>)}</div>}
    {message && <Alert><AlertDescription>{message}</AlertDescription></Alert>}
    <Card><CardHeader><CardTitle>Send a lead</CardTitle><CardDescription>Only accepted connections can receive a lead. Share contact details separately after the person agrees.</CardDescription></CardHeader><CardContent>
      <form onChange={() => setClientId("")} onSubmit={event => void create(event)}><FieldGroup>
        <Field><FieldLabel htmlFor="lead-recipient">Connected member</FieldLabel><select id="lead-recipient" name="recipientId" required className="h-10 rounded-lg border bg-background px-3"><option value="">Choose a member</option>{connections.data?.items.map(row => <option key={row.otherMemberId} value={row.otherMemberId}>{names[row.otherMemberId] ?? "Loading member…"}</option>)}</select></Field>
        <Field><FieldLabel htmlFor="lead-title">Opportunity title</FieldLabel><Input id="lead-title" name="title" minLength={8} maxLength={120} required placeholder="e.g. Retail packaging supply opportunity" /></Field>
        <Field><FieldLabel htmlFor="lead-summary">Details</FieldLabel><textarea id="lead-summary" name="summary" minLength={20} maxLength={1500} required placeholder="Describe the need, location and timing without private contact details" className="min-h-28 rounded-lg border bg-background p-3" /></Field>
        <Button type="submit" disabled={busy || !connections.data?.items.length}>Send lead</Button>
      </FieldGroup></form>
      {connections.data?.items.length === 0 && <p className="mt-3 text-sm text-muted-foreground">Connect with another member before sending a lead.</p>}
    </CardContent></Card>
    <div className="flex gap-2"><Button variant={side === "received" ? "default" : "outline"} onClick={() => { setSide("received"); setBefore(""); }}>Received</Button><Button variant={side === "sent" ? "default" : "outline"} onClick={() => { setSide("sent"); setBefore(""); }}>Sent</Button></div>
    <State {...list} empty="No business leads yet.">{list.data?.items.map(row => <Card key={row.id}><CardHeader><div className="flex items-start justify-between gap-2"><CardTitle>{row.title}</CardTitle><Badge variant="secondary">{row.status}</Badge></div><CardDescription>{new Date(row.createdAt).toLocaleDateString("en-IN")}</CardDescription></CardHeader><CardContent className="grid gap-3"><p className="whitespace-pre-wrap break-words text-sm">{row.summary}</p><p className="text-xs text-muted-foreground">{row.history.map(event => event.status).join(" → ")}</p><div className="flex flex-wrap gap-2">{(side === "sent" && row.status === "sent" ? ["withdrawn"] : side === "received" ? ({ sent: ["accepted", "declined"], accepted: ["contacted", "lost"], contacted: ["won", "lost"] }[row.status] ?? []) : []).map(status => <Button key={status} size="sm" variant={status === "won" ? "default" : "outline"} disabled={busy} onClick={() => void change(row.id, status)}>{status}</Button>)}</div></CardContent></Card>)}</State>
    {list.data?.nextCursor && <Button variant="outline" onClick={() => setBefore(list.data!.nextCursor!)}>More leads</Button>}
  </section>;
}
