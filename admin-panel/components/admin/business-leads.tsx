"use client";
import { Heading, Results, usePages, type Page, date } from "./data";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Decision } from "./decision";

type Lead = { id: string; senderId: string; recipientId: string; title: string; summary: string; status: string; staffFlagged: boolean; createdAt: string; history: { status: string; at: string }[] };
export function BusinessLeadsAdmin() {
  const leads = usePages<Page<Lead>>("business-leads");
  return <div className="grid gap-5">
    <Heading title="Business leads" subtitle="View member introductions and their progress. Financial outcomes are reported by members and are not payment records." {...leads} />
    <Results {...leads} empty="No business leads yet."><div className="grid gap-4">{leads.data?.items.map(row => <Card key={row.id}><CardHeader><div className="flex items-start justify-between gap-2"><CardTitle>{row.title}</CardTitle><div className="flex gap-2"><Badge variant="secondary">{row.status}</Badge>{row.staffFlagged && <Badge variant="destructive">Flagged</Badge>}</div></div><CardDescription>{date(row.createdAt)} · Sender {row.senderId} · Recipient {row.recipientId}</CardDescription></CardHeader><CardContent className="grid gap-2"><p className="whitespace-pre-wrap break-words text-sm">{row.summary}</p><p className="text-xs text-muted-foreground">{row.history.map(event => event.status).join(" → ")}</p><Decision label={row.staffFlagged ? "Clear flag" : "Flag for review"} description="Record why staff changed the review flag. This does not change the members' reported outcome." path={`business-leads/${row.id}/review`} body={{ flagged: !row.staffFlagged }} method="POST" changed={leads.refresh} /></CardContent></Card>)}</div></Results>{leads.pager}
  </div>;
}
