"use client";
import { useState } from "react";
import { Results, usePages, useRequest, type Page } from "./data";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";

type Entry = { id: string; memberId: string; title: string; courseDate: string; hours: number; proofUrl: string | null; status: "pending" | "approved" | "rejected"; reviewReason: string | null; createdAt: string };
type Filter = "pending" | "approved" | "rejected" | "all";

function EducationQueue({ filter }: { filter: Filter }) {
  const request = useRequest();
  const entries = usePages<Page<Entry>>(`education?status=${filter}`);
  const [selected, setSelected] = useState<Entry>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [reason, setReason] = useState("");
  async function review(status: "approved" | "rejected") {
    if (!selected) return;
    if (status === "rejected" && reason.trim().length < 8) { setMessage("Give a reason of at least eight characters."); return; }
    setBusy(true); setMessage("");
    try { await request(`education/${selected.id}/review`, undefined, { status, ...(reason.trim() ? { reason: reason.trim() } : {}) }, "PATCH");
      setSelected(undefined); setReason(""); entries.refresh(); setMessage(status === "approved" ? "Learning credits approved." : "Submission rejected or credits reversed."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not review this submission."); }
    finally { setBusy(false); }
  }
  return <div className="grid gap-4">
    <Button variant="outline" className="w-fit" onClick={entries.refresh}>Refresh submissions</Button>
    {message && <Alert><AlertDescription>{message}</AlertDescription></Alert>}
    <Results {...entries} empty={entries.data?.items.length === 0 ? "No learning submissions in this view." : undefined}><div className="grid gap-3">{entries.data?.items.map(item => <Card key={item.id}><CardHeader><div className="flex flex-wrap justify-between gap-2"><CardTitle>{item.title}</CardTitle><Badge variant={item.status === "rejected" ? "destructive" : "secondary"}>{item.status}</Badge></div><CardDescription>Member {item.memberId} · {new Date(item.courseDate).toLocaleDateString("en-IN")} · {item.hours} hour{item.hours === 1 ? "" : "s"}</CardDescription></CardHeader><CardContent className="grid gap-2 text-sm">{item.proofUrl && <a href={item.proofUrl} target="_blank" rel="noopener noreferrer" className="w-fit text-primary underline underline-offset-4">Open submitted proof ↗</a>}{item.reviewReason && <p>Staff note: {item.reviewReason}</p>}{item.status !== "rejected" && <Button variant="outline" className="w-fit" onClick={() => setSelected(item)}>{item.status === "approved" ? "Review or reverse" : "Review submission"}</Button>}</CardContent></Card>)}</div></Results>{entries.pager}
    {selected && <Card><CardHeader><CardTitle>Review {selected.title}</CardTitle><CardDescription>One internal HBN credit per approved hour. Reversing approved credits immediately updates the member total.</CardDescription></CardHeader><CardContent className="grid gap-4"><FieldGroup><Field><FieldLabel htmlFor="education-reason">Reason for rejection or reversal</FieldLabel><Input id="education-reason" value={reason} onChange={event => setReason(event.target.value)} minLength={8} maxLength={500} placeholder="Describe the review decision" /></Field></FieldGroup><div className="flex flex-wrap gap-2">{selected.status === "pending" && <Button disabled={busy} onClick={() => void review("approved")}>Approve {selected.hours} credit{selected.hours === 1 ? "" : "s"}</Button>}<Button variant="destructive" disabled={busy} onClick={() => void review("rejected")}>Reject or reverse</Button><Button variant="outline" onClick={() => { setSelected(undefined); setReason(""); }}>Cancel</Button></div></CardContent></Card>}
  </div>;
}
export function EducationAdmin() {
  const [filter, setFilter] = useState<Filter>("pending");
  return <div className="grid gap-5"><div><h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Learning credits</h1><p className="mt-2 text-sm text-muted-foreground">Review member course attendance. Pending courses do not award credits.</p></div><div className="flex flex-wrap gap-2" role="group" aria-label="Submission status">{(["pending", "approved", "rejected", "all"] as const).map(value => <Button key={value} variant={filter === value ? "default" : "outline"} onClick={() => setFilter(value)}>{value[0].toUpperCase() + value.slice(1)}</Button>)}</div><EducationQueue key={filter} filter={filter} /></div>;
}
