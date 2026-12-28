"use client";
import { useState } from "react";
import { Heading, Results, usePages, type Page, date } from "./data";
import { Decision } from "./decision";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

type Meeting = { id: string; initiatorId: string; peerId: string; topic: string; happenedAt: string; status: string };
type Deal = { id: string; leadId: string; sellerId: string; referrerId: string; amountMinor: number; occurredAt: string; status: string; staffFlagged: boolean };

export function NetworkingReview() {
  const [tab, setTab] = useState<"meetings" | "deals">("deals");
  const records = usePages<Page<Meeting | Deal>>(`networking/${tab}`);
  return <div className="grid gap-5">
    <Heading title="Networking activity" subtitle="Review private one-to-one and closed-business records. Amounts are member confirmed, not payment transactions." {...records} />
    <div className="flex gap-2"><Button variant={tab === "deals" ? "default" : "outline"} onClick={() => setTab("deals")}>Closed business</Button><Button variant={tab === "meetings" ? "default" : "outline"} onClick={() => setTab("meetings")}>One-to-ones</Button></div>
    <Results {...records} empty="No networking activity yet."><div className="grid gap-3">{records.data?.items.map(row => tab === "meetings" ? (() => { const meeting = row as Meeting; return <Card key={row.id}><CardHeader><div className="flex justify-between gap-2"><CardTitle>{meeting.topic}</CardTitle><Badge variant="secondary">{meeting.status}</Badge></div><CardDescription>{date(meeting.happenedAt)} · {meeting.initiatorId} and {meeting.peerId}</CardDescription></CardHeader></Card>; })() : (() => { const deal = row as Deal; return <Card key={row.id}><CardHeader><div className="flex justify-between gap-2"><CardTitle>₹{(deal.amountMinor / 100).toLocaleString("en-IN")}</CardTitle><div className="flex gap-2"><Badge variant="secondary">{deal.status}</Badge>{deal.staffFlagged && <Badge variant="destructive">Flagged</Badge>}</div></div><CardDescription>{date(deal.occurredAt)} · Seller {deal.sellerId} · Referrer {deal.referrerId} · Lead {deal.leadId}</CardDescription></CardHeader><CardContent><Decision label={deal.staffFlagged ? "Clear flag" : "Flag for review"} description="Record why staff changed the review flag. This does not alter the members' confirmation or amount." path={`networking/deals/${deal.id}/review`} body={{ flagged: !deal.staffFlagged }} method="POST" changed={records.refresh} /></CardContent></Card>; })())}</div></Results>{records.pager}
  </div>;
}
