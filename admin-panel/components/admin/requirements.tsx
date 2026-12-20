"use client"
import { useState } from "react"
import { Heading, Results, usePages, type Page, date } from "./data"
import { Decision } from "./decision"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

type Requirement = { id: string; ownerId: string; kind: string; title: string; description: string; city: string; state: string; status: string; createdAt: string }
export function RequirementsReview() {
  const [status, setStatus] = useState("pending")
  const records = usePages<Page<Requirement>>(`requirements?status=${status}`)
  return <div className="grid gap-5">
    <Heading title="Business requirements" subtitle="Review member opportunities before they appear publicly." {...records} />
    <div className="flex flex-wrap gap-2" role="group" aria-label="Review status">{["pending", "approved", "rejected", "closed"].map(value => <Button key={value} size="sm" variant={status === value ? "default" : "outline"} onClick={() => setStatus(value)}>{value}</Button>)}</div>
    <Results {...records} empty={records.data?.items.length === 0 ? `No ${status} requirements` : undefined}>
      <div className="grid gap-4">{records.data?.items.map(record => <Card key={record.id}><CardHeader><div className="flex flex-wrap items-start justify-between gap-2"><CardTitle>{record.title}</CardTitle><Badge variant="secondary">{record.kind}</Badge></div><CardDescription>{record.city}, {record.state} · {date(record.createdAt)} · Member {record.ownerId}</CardDescription></CardHeader><CardContent className="grid gap-3"><p className="whitespace-pre-wrap break-words text-sm leading-6">{record.description}</p>{record.status === "pending" && <div className="flex flex-wrap gap-2"><Decision label="Approve" description="Approve this requirement for public display. Record why it meets the listing rules." path={`requirements/${record.id}/review`} body={{ decision: "approved" }} method="POST" changed={records.refresh} /><Decision label="Reject" description="Reject this requirement and record the reason for staff review." path={`requirements/${record.id}/review`} body={{ decision: "rejected" }} method="POST" changed={records.refresh} /></div>}</CardContent></Card>)}</div>
    </Results>{records.pager}
  </div>
}
