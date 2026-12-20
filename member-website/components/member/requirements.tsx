"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { api, State, Title, useData } from "./shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

type Requirement = { id: string; kind: "buy" | "sell" | "supplier"; title: string; description: string; city: string; state: string; status: string; createdAt: string };
type Page<T> = { items: T[]; nextCursor: string | null };
type Response = { id: string; senderId: string; message: string; createdAt: string };

export function Requirements() {
  const [kind, setKind] = useState("");
  const [mine, setMine] = useState(false);
  const [before, setBefore] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const path = mine ? "/requirements/mine" : "/requirements/public" + (kind ? `?kind=${kind}` : "");
  const list = useData<Page<Requirement>>(path + (before ? `${path.includes("?") ? "&" : "?"}before=${before}` : ""));
  const responses = useData<Page<Response>>(selected ? `/requirements/${selected}/responses` : "/requirements/mine");
  function change(mineValue: boolean, kindValue = "") { setMine(mineValue); setKind(kindValue); setBefore(""); setSelected(null); }
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      await api("/requirements", "POST", Object.fromEntries(["kind", "title", "description", "city", "state"].map(key => [key, String(data.get(key) ?? "").trim()])));
      form.reset(); change(true); list.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not submit requirement."); }
    finally { setBusy(false); }
  }
  async function respond(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault(); setBusy(true); setError("");
    const form = event.currentTarget;
    try {
      await api(`/requirements/${id}/responses`, "POST", { message: String(new FormData(form).get("message") ?? "").trim() });
      form.reset(); setError("Your response was sent privately to the member.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not send response."); }
    finally { setBusy(false); }
  }
  async function close(id: string) {
    if (!window.confirm("Close this requirement? It will no longer appear publicly.")) return;
    setBusy(true); setError("");
    try { await api(`/requirements/${id}/close`, "PATCH"); list.refresh(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not close requirement."); }
    finally { setBusy(false); }
  }
  return <section className="grid gap-5">
    <Title title="Business requirements" description="Find buy requirements, sell offers, and supplier needs from HBN members." refresh={list.refresh} />
    {error && <Alert><AlertTitle>Requirements update</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}
    <Card><CardHeader><CardTitle>Post a requirement</CardTitle><CardDescription>Staff review new listings before they appear publicly. Do not include private contact details in the description.</CardDescription></CardHeader><CardContent>
      <form onSubmit={event => void create(event)}><FieldGroup>
        <Field><FieldLabel htmlFor="req-kind">Type</FieldLabel><select id="req-kind" name="kind" className="h-10 rounded-lg border bg-background px-3" required><option value="buy">Buy requirement</option><option value="sell">Sell offer</option><option value="supplier">Supplier requirement</option></select></Field>
        <Field><FieldLabel htmlFor="req-title">Title</FieldLabel><Input id="req-title" name="title" placeholder="What are you looking for or offering?" minLength={8} maxLength={120} required /></Field>
        <Field><FieldLabel htmlFor="req-description">Details</FieldLabel><textarea id="req-description" name="description" placeholder="Describe quantity, specifications, and timing without personal contact details" minLength={20} maxLength={3000} required className="min-h-28 rounded-lg border bg-background p-3" /></Field>
        <div className="grid gap-3 sm:grid-cols-2"><Field><FieldLabel htmlFor="req-city">City</FieldLabel><Input id="req-city" name="city" placeholder="e.g. Jaipur" minLength={2} maxLength={80} required /></Field><Field><FieldLabel htmlFor="req-state">State</FieldLabel><Input id="req-state" name="state" placeholder="e.g. Rajasthan" minLength={2} maxLength={80} required /></Field></div>
        <Button disabled={busy} type="submit">Submit for review</Button>
      </FieldGroup></form>
    </CardContent></Card>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Requirement filters"><Button variant={mine ? "outline" : "default"} onClick={() => change(false)}>Public</Button><Button variant={mine ? "default" : "outline"} onClick={() => change(true)}>My requirements</Button>{!mine && <select value={kind} onChange={event => change(false, event.target.value)} aria-label="Filter by type" className="h-10 rounded-lg border bg-background px-3"><option value="">All types</option><option value="buy">Buy</option><option value="sell">Sell</option><option value="supplier">Supplier</option></select>}</div>
    <State {...list} empty="No requirements here yet.">{list.data?.items.map(item => <Card key={item.id}><CardHeader><div className="flex flex-wrap items-start justify-between gap-2"><CardTitle>{item.title}</CardTitle><Badge variant="secondary">{mine ? item.status : item.kind}</Badge></div><CardDescription>{item.kind} · {item.city}, {item.state} · {new Date(item.createdAt).toLocaleDateString("en-IN")}</CardDescription></CardHeader><CardContent className="grid gap-3"><p className="whitespace-pre-wrap break-words text-sm leading-6">{item.description}</p><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => { const url = new URL(`/requirements/${item.id}`, "https://hindubusinessnetwork.in"); window.open(`https://wa.me/?text=${encodeURIComponent(`${item.title} — ${url}`)}`, "_blank", "noopener,noreferrer"); }}>Share</Button>{mine ? <><Button variant="outline" onClick={() => setSelected(selected === item.id ? null : item.id)}>Responses</Button>{item.status !== "closed" && <Button variant="outline" disabled={busy} onClick={() => void close(item.id)}>Close</Button>}</> : <form className="grid w-full gap-2" onSubmit={event => void respond(event, item.id)}><Field><FieldLabel htmlFor={`response-${item.id}`}>Private response</FieldLabel><textarea id={`response-${item.id}`} name="message" minLength={10} maxLength={2000} required placeholder="Tell the member how you can help" className="min-h-20 w-full rounded-lg border bg-background p-3" /></Field><Button className="w-fit" disabled={busy}>Send response</Button></form>}</div>{selected === item.id && <State {...responses} empty="No responses yet.">{responses.data?.items.map(response => <div key={response.id} className="rounded-xl border p-3 text-sm"><p className="whitespace-pre-wrap break-words">{response.message}</p><Link href={`/member/explore?peer=${response.senderId}`} className="mt-2 inline-block text-primary underline">View member</Link></div>)}</State>}</CardContent></Card>)}</State>
    {list.data?.nextCursor && <Button variant="outline" onClick={() => setBefore(list.data!.nextCursor!)}>More requirements</Button>}
  </section>;
}
