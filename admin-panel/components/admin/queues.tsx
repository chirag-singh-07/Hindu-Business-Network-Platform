"use client"
import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"
import { ChevronDown, ExternalLink } from "lucide-react"
import { Decision } from "./decision"
import { date, Heading, Results, usePages, type Page } from "./data"

function Filter({
  value,
  options,
  change,
}: {
  value: string
  options: string[]
  change: (value: string) => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="outline" className="w-fit" />}
      >
        Status · {value}
        <ChevronDown data-icon="inline-end" />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuGroup>
          {options.map((o) => (
            <DropdownMenuItem key={o} onClick={() => change(o)}>
              {o}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
export function Website({ url }: { url: string }) {
  let safe = false
  try {
    safe = ["https:", "http:"].includes(new URL(url).protocol)
  } catch {}
  return safe ? (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 text-sm break-all text-primary underline underline-offset-4"
    >
      {url}
      <ExternalLink className="size-4 shrink-0" />
    </a>
  ) : (
    <p className="text-sm text-muted-foreground">No website supplied</p>
  )
}
type Review = {
  reviewId: string
  status: string
  submittedAt: string | null
  reason: string | null
  businessName: string
  businessType: string
  industry: string
  category: string
  description: string
  website: string
  productsAndServices: string[]
  city: string
  state: string
  countryCode: string
}
export function Verification() {
  const [status, setStatus] = useState("pending")
  const result = usePages<Page<Review>>("verifications?status=" + status)
  return (
    <div className="grid gap-6">
      <Heading
        title="Business verification"
        subtitle="Review business profiles, explain decisions and manage reviewed badges."
        {...result}
      />
      <Filter
        value={status}
        options={["pending", "verified", "rejected"]}
        change={(v) => {
          result.first()
          setStatus(v)
        }}
      />
      <Results
        {...result}
        empty={
          result.data?.items.length
            ? undefined
            : "No " + status + " submissions."
        }
      >
        <div className="grid items-start gap-4 xl:grid-cols-2">
          {result.data?.items.map((r) => (
            <Card key={r.reviewId} className="min-w-0">
              <CardHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{r.status}</Badge>
                  <span className="text-xs text-muted-foreground">
                    {r.submittedAt ? date(r.submittedAt) : ""}
                  </span>
                </div>
                <CardTitle className="wrap-anywhere">
                  {r.businessName}
                </CardTitle>
                <CardDescription>
                  {r.businessType.replaceAll("_", " ")} · {r.industry}
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4">
                <p className="wrap-anywhere whitespace-pre-wrap">
                  {r.description || "No description supplied."}
                </p>
                <Website url={r.website} />
                <p className="text-sm text-muted-foreground">
                  {[r.city, r.state, r.countryCode].filter(Boolean).join(", ")}
                </p>
                <div className="flex flex-wrap gap-2">
                  {r.productsAndServices.map((v) => (
                    <Badge key={v} variant="outline">
                      {v}
                    </Badge>
                  ))}
                </div>
                {r.reason && (
                  <p className="text-sm wrap-anywhere whitespace-pre-wrap">
                    Previous decision · {r.reason}
                  </p>
                )}
              </CardContent>
              <CardFooter className="flex flex-wrap gap-2">
                {(r.status === "pending"
                  ? ["approve", "reject"]
                  : r.status === "verified"
                    ? ["revoke"]
                    : []
                ).map((action) => (
                  <Decision
                    key={action}
                    label={
                      action === "approve"
                        ? "Approve profile"
                        : action === "reject"
                          ? "Reject profile"
                          : "Revoke verification"
                    }
                    description={
                      "Review " +
                      r.businessName +
                      ". Your reason will be visible to the applicant. The badge means Business profile reviewed."
                    }
                    path={"verifications/" + r.reviewId}
                    body={{ action }}
                    destructive={action !== "approve"}
                    changed={result.refresh}
                  />
                ))}
              </CardFooter>
            </Card>
          ))}
        </div>
      </Results>
      {result.pager}
    </div>
  )
}
type Campaign = {
  id: string
  title: string
  copy: string
  url: string
  startsAt: string
  endsAt: string
  status: string
  reason: string
  revision: number
  served: number
  impressions: number
  clicks: number
}
export function Campaigns() {
  const [status, setStatus] = useState("all")
  const result = usePages<Page<Campaign>>(
    "ads/campaigns" + (status === "all" ? "" : "?status=" + status)
  )
  return (
    <div className="grid gap-6">
      <Heading
        title="Sponsored campaigns"
        subtitle="Moderate the free pilot and review delivery performance."
        {...result}
      />
      <Filter
        value={status}
        options={["all", "pending", "approved", "paused"]}
        change={(v) => {
          result.first()
          setStatus(v)
        }}
      />
      <Results
        {...result}
        empty={
          result.data?.items.length
            ? undefined
            : "No campaigns match this status."
        }
      >
        <div className="grid items-start gap-4 xl:grid-cols-2">
          {result.data?.items.map((c) => (
            <Card key={c.id} className="min-w-0">
              <CardHeader>
                <div className="flex flex-wrap gap-2">
                  <Badge>{c.status}</Badge>
                  <Badge variant="outline">Free pilot</Badge>
                </div>
                <CardTitle className="wrap-anywhere">{c.title}</CardTitle>
                <CardDescription>
                  {date(c.startsAt)} – {date(c.endsAt)}
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4">
                <p className="wrap-anywhere whitespace-pre-wrap">{c.copy}</p>
                <Website url={c.url} />
                <dl className="grid grid-cols-3 gap-3 rounded-xl bg-muted p-4">
                  {[
                    ["Served", c.served],
                    ["Impressions", c.impressions],
                    ["Clicks", c.clicks],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-xs text-muted-foreground">{label}</dt>
                      <dd className="mt-1 text-xl font-semibold tabular-nums">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
                {c.reason && (
                  <p className="text-sm wrap-anywhere whitespace-pre-wrap">
                    Decision · {c.reason}
                  </p>
                )}
              </CardContent>
              <CardFooter className="flex flex-wrap gap-2">
                {(c.status === "pending"
                  ? ["approve", "reject"]
                  : ["active", "scheduled"].includes(c.status)
                    ? ["pause"]
                    : c.status === "paused"
                      ? ["resume"]
                      : []
                ).map((action) => (
                  <Decision
                    key={c.id + action + c.revision}
                    label={
                      action[0].toUpperCase() + action.slice(1) + " campaign"
                    }
                    description={
                      "Confirm the decision for " +
                      c.title +
                      ". The advertiser can read your reason."
                    }
                    path={"ads/campaigns/" + c.id}
                    body={{ action, revision: c.revision }}
                    destructive={["reject", "pause"].includes(action)}
                    changed={result.refresh}
                  />
                ))}
              </CardFooter>
            </Card>
          ))}
        </div>
      </Results>
      {result.pager}
      <p className="text-xs text-muted-foreground">
        Counts are reported by clients. Approved campaigns follow their
        scheduled dates and daily limits.
      </p>
    </div>
  )
}
