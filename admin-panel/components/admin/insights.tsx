"use client"
import { useAdminAuth } from "@/components/admin-auth-provider"
import { ReviewRecords, DraftRecords } from "./records"
import type { AdminReports as Reports } from "@/lib/admin-auth"
import { useState } from "react"
import {
  CalendarDays,
  ChevronDown,
  Star,
  CheckCheck,
  FilePenLine,
  MessagesSquare,
  Send,
  ChartColumn,
  PenLine,
  Archive,
  type LucideIcon,
} from "lucide-react"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { Heading, Results, useData } from "./data"

type Stat = [label: string, value: string | number, icon: LucideIcon]
function Stats({ items }: { items: Stat[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map(([title, value, Icon]) => (
        <Card key={title}>
          <CardContent className="grid gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">{title}</p>
              <Icon className="size-5 text-primary" />
            </div>
            <p className="text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">
              {value.toLocaleString()}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
const total = (values: number[]) => values.reduce((a, b) => a + b, 0)
const percent = (a: number, b: number) =>
  b ? ((a * 100) / b).toFixed(1) + "%" : "—"
const shortDate = (iso: string) =>
  new Date(iso + "T00:00:00Z").toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  })
type Day = { date: string; value: number; detail: string }
function Timeline({
  data,
  title,
  description,
}: {
  data: Day[]
  title: string
  description: string
}) {
  const [selected, select] = useState("")
  const current =
    data.find((row) => row.date === selected) ??
    data
      .slice()
      .reverse()
      .find((row) => row.value > 0) ??
    data[data.length - 1]
  const high = Math.max(1, ...data.map((d) => d.value))
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="flex flex-wrap items-center gap-2" aria-live="polite">
          <Badge variant="secondary">{shortDate(current.date)}</Badge>
          <span className="text-sm font-medium tabular-nums">
            {current.detail}
          </span>
        </div>
        <div className="overflow-x-auto">
          <div style={{ minWidth: data.length * 19 }}>
            <div className="relative flex h-44 items-end border-b">
              {[0, 50].map((p) => (
                <div
                  key={p}
                  className="pointer-events-none absolute w-full border-t border-dashed"
                  style={{ top: p + "%" }}
                />
              ))}
              {data.map((d) => (
                <button
                  type="button"
                  key={d.date}
                  title={d.date + " · " + d.detail}
                  aria-label={d.date + " · " + d.detail}
                  aria-pressed={current.date === d.date}
                  className="group relative flex h-full flex-1 cursor-pointer items-end justify-center rounded-sm px-0.5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                  onClick={() => select(d.date)}
                >
                  <span
                    className={cn(
                      "w-full max-w-12 rounded-t-md transition-colors group-hover:bg-primary",
                      current.date === d.date
                        ? "bg-primary"
                        : d.value
                          ? "bg-primary/45"
                          : "bg-muted-foreground/25"
                    )}
                    style={{
                      height: d.value
                        ? Math.max(3, (100 * d.value) / high) + "%"
                        : "2px",
                    }}
                  />
                </button>
              ))}
            </div>
            <div className="mt-2 flex justify-between text-xs text-muted-foreground">
              {[0, Math.floor(data.length / 2), data.length - 1].map((i) => (
                <span key={i}>{shortDate(data[i].date)}</span>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
function Breakdown({
  title,
  items,
  base,
}: {
  title: string
  items: [string, number][]
  base: number
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-5">
        {items.map(([label, value]) => (
          <div key={label} className="grid gap-2">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span>{label}</span>
              <span className="font-medium tabular-nums">
                {value.toLocaleString()}{" "}
                <span className="text-xs text-muted-foreground">
                  ({percent(value, base)})
                </span>
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-chart-2"
                style={{ width: (base ? (value / base) * 100 : 0) + "%" }}
              />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

const config = {
  messaging: [
    "Messaging & read receipts",
    "Current delivery and read status for messages sent during this period.",
  ],
  reviews: [
    "Reviews & ratings",
    "Ratings on retained peer reviews, grouped by the day members submitted them.",
  ],
  "ad-drafts": [
    "Advertisement drafts",
    "Creation and editing activity for drafts that owners still have saved.",
  ],
}
function summarize(
  key: keyof Reports,
  report: Reports[keyof Reports]
): {
  stats: Stat[]
  rows: Day[]
  title: string
  description: string
  breakdown: string
  items: [string, number][]
  base: number
  empty: string
} {
  if (key === "messaging") {
    const { daily } = report as Reports["messaging"]
    const sent = total(daily.map((d) => d.sent)),
      delivered = total(daily.map((d) => d.delivered)),
      read = total(daily.map((d) => d.read))
    return {
      stats: [
        ["Sent", sent, Send],
        ["Delivered", delivered, MessagesSquare],
        ["Read", read, CheckCheck],
        ["Read rate", percent(read, sent), ChartColumn],
      ],
      base: sent,
      title: "Messages sent",
      description:
        "Select a day to see receipts. Read messages count as delivered.",
      rows: daily.map((d) => ({
        date: d.date,
        value: d.sent,
        detail:
          d.sent +
          " sent · " +
          d.delivered +
          " delivered · " +
          d.read +
          " read",
      })),
      breakdown: "Receipt status",
      items: [
        ["Read", read],
        ["Delivered, unread", delivered - read],
        ["Awaiting delivery", sent - delivered],
      ],
      empty: "No messages in this period.",
    }
  }
  if (key === "reviews") {
    const { daily } = report as Reports["reviews"]
    const counts = [1, 2, 3, 4, 5].map((n) =>
      total(daily.map((d) => d.ratings[n - 1]))
    )
    const count = total(counts)
    function avg(values: number[]) {
      return total(values)
        ? (total(values.map((n, i) => n * (i + 1))) / total(values)).toFixed(2)
        : "—"
    }
    return {
      stats: [
        ["Reviews", count, MessagesSquare],
        ["Average out of 5", avg(counts), Star],
        ["4 or 5 stars", counts[3] + counts[4], Star],
        ["1 or 2 stars", counts[0] + counts[1], Star],
      ],
      base: count,
      title: "Review volume",
      description: "Select a day to see its average rating.",
      rows: daily.map((d) => ({
        date: d.date,
        value: total(d.ratings),
        detail: total(d.ratings) + " reviews · " + avg(d.ratings) + " average",
      })),
      breakdown: "Rating distribution",
      items: [5, 4, 3, 2, 1].map((n) => [
        n + (n === 1 ? " star" : " stars"),
        counts[n - 1],
      ]),
      empty: "No reviews in this period.",
    }
  }
  const { daily, total: all } = report as Reports["ad-drafts"]
  const created = total(daily.map((d) => d.created)),
    edited = total(daily.map((d) => d.edited))
  return {
    stats: [
      ["All saved drafts", all, Archive],
      ["Created in period", created, FilePenLine],
      ["Later edited", edited, PenLine],
      ["Edit rate", percent(edited, created), ChartColumn],
    ],
    base: created,
    title: "New drafts",
    description:
      "Select a creation date to see how many drafts were later edited.",
    rows: daily.map((d) => ({
      date: d.date,
      value: d.created,
      detail: d.created + " created · " + d.edited + " later edited",
    })),
    breakdown: "Draft activity",
    items: [
      ["Edited after creation", edited],
      ["Original version", created - edited],
    ],
    empty: "No saved drafts created in this period.",
  }
}
export function Insights({ kind }: { kind: keyof Reports }) {
  const { admin } = useAdminAuth()
  const [days, setDays] = useState(30)
  const result = useData<Reports[typeof kind]>(kind + "?days=" + days)
  const model = result.data && summarize(kind, result.data)
  const [title, subtitle] = config[kind]
  return (
    <div className="grid min-w-0 grid-cols-1 gap-5">
      <Heading {...result} title={title} subtitle={subtitle} />
      <div className="flex flex-wrap items-center gap-3">
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" />}>
            <CalendarDays data-icon="inline-start" />
            Last {days} days
            <ChevronDown data-icon="inline-end" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            {[7, 30, 90].map((n) => (
              <DropdownMenuItem key={n} onClick={() => setDays(n)}>
                Last {n} days
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <span className="text-xs text-muted-foreground">
          Daily totals in UTC
        </span>
      </div>
      <Results {...result}>
        {model && (
          <>
            <Stats items={model.stats} />
            {model.base ? (
              <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)]">
                <Timeline
                  data={model.rows}
                  title={model.title}
                  description={model.description}
                />
                <Breakdown
                  title={model.breakdown}
                  items={model.items}
                  base={model.base}
                />
              </div>
            ) : (
              <Results {...result} empty={model.empty}>
                {null}
              </Results>
            )}
          </>
        )}
      </Results>
      {admin?.role === "super_admin" && kind === "reviews" && (
        <ReviewRecords changed={result.refresh} />
      )}
      {admin?.role === "super_admin" && kind === "ad-drafts" && (
        <DraftRecords changed={result.refresh} />
      )}
    </div>
  )
}
