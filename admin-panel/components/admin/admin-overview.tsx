"use client"

import { useId, useState, type ReactNode } from "react"
import {
  ArrowUpRight,
  BriefcaseBusiness,
  UsersRound,
  Fingerprint,
  KeyRound,
  MessagesSquare,
  Newspaper,
  Star,
  Megaphone,
  CalendarDays,
  ChevronDown,
  RefreshCw,
  type LucideIcon,
} from "lucide-react"
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { AdminOverview as Overview } from "@/lib/admin-auth"
import { date, Results, useData } from "./data"
import { cn } from "@/lib/utils"

const sum = (values: number[]) => values.reduce((n, v) => n + v, 0)
const format = (n: number) => n.toLocaleString()
const rate = (n: number, base: number) =>
  base
    ? ((100 * n) / base).toLocaleString(undefined, {
        maximumFractionDigits: 1,
      }) + "%"
    : "—"
const shortDay = (iso: string) =>
  new Date(iso + "T00:00:00Z").toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  })

type Row = [label: string, count: number]
function Bars({
  rows,
  base,
  stars = false,
}: {
  rows: Row[]
  base: number
  stars?: boolean
}) {
  return (
    <ul className="grid gap-3">
      {rows.map(([label, n]) => (
        <li key={label} className="grid gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-x-2 text-xs">
            <span className="flex items-center gap-1 text-muted-foreground">
              {stars && (
                <Star
                  className="size-3.5 fill-primary text-primary"
                  aria-hidden
                />
              )}
              {label}
            </span>
            <span className="font-semibold tabular-nums">{format(n)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className={cn(
                "h-full rounded-full",
                stars ? "bg-primary" : "bg-chart-2"
              )}
              style={{ width: (base ? (100 * n) / base : 0) + "%" }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}

function Trend({
  values,
  dates,
  title,
  bars = false,
}: {
  values: number[]
  dates: string[]
  title: string
  bars?: boolean
}) {
  const fill = useId()
  const peak = Math.max(1, ...values)
  const [point, setPoint] = useState<number | null>(null)
  const index = point ?? values.length - 1
  const step = 100 / values.length
  const x = (i: number) =>
    bars ? (i + 0.5) * step : (100 * i) / (values.length - 1)
  const y = (v: number) => 98 - (94 * v) / peak
  const line = values
    .map((v, i) => (i ? "L" : "M") + x(i) + " " + y(v))
    .join(" ")
  const empty = !values.some(Boolean)
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap justify-between gap-x-2 text-xs text-muted-foreground">
        <span>
          {shortDay(dates[index])} ·{" "}
          <strong className="text-foreground tabular-nums">
            {format(values[index])}
          </strong>
        </span>
        <span>{empty ? "No activity" : "Daily peak " + format(peak)}</span>
      </div>
      <div className="relative h-28">
        <svg
          className="size-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity=".26" />
              <stop
                offset="100%"
                stopColor="var(--primary)"
                stopOpacity=".02"
              />
            </linearGradient>
          </defs>
          {[4, 51, 98].map((n) => (
            <path
              key={n}
              d={"M0 " + n + " H100"}
              stroke="var(--border)"
              strokeDasharray="3 4"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {bars ? (
            values.map((v, i) => (
              <rect
                key={i}
                x={i * step + step * 0.12}
                width={step * 0.76}
                y={y(v)}
                height={98 - y(v)}
                fill="var(--chart-2)"
                opacity={index === i ? 1 : 0.65}
              />
            ))
          ) : (
            <>
              <path d={line + " L100 98 H0 Z"} fill={"url(#" + fill + ")"} />
              <path
                d={line}
                fill="none"
                stroke="var(--primary)"
                strokeWidth="2.5"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </>
          )}
        </svg>
        <div
          className="pointer-events-none absolute inset-y-0 w-px bg-foreground/20"
          style={{ left: x(index) + "%" }}
        >
          <span
            className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground ring-2 ring-card"
            style={{ top: y(values[index]) + "%" }}
          />
        </div>
        <input
          aria-label={title + " by day"}
          aria-valuetext={dates[index] + ", " + values[index]}
          type="range"
          min={0}
          max={values.length - 1}
          value={index}
          onChange={(e) => setPoint(Number(e.target.value))}
          onPointerMove={(e) => {
            if (e.pointerType === "mouse") {
              const r = e.currentTarget.getBoundingClientRect()
              setPoint(
                Math.min(
                  values.length - 1,
                  Math.max(
                    0,
                    Math.round(
                      ((e.clientX - r.left) / r.width) * (values.length - 1)
                    )
                  )
                )
              )
            }
          }}
          className="peer absolute inset-0 m-0 size-full cursor-crosshair opacity-0"
        />
        <div className="pointer-events-none absolute inset-0 rounded-md peer-focus-visible:ring-2 peer-focus-visible:ring-ring" />
      </div>
      <div className="flex justify-between text-xs text-muted-foreground">
        {[0, Math.floor(dates.length / 2), dates.length - 1].map((i) => (
          <span key={i}>{shortDay(dates[i])}</span>
        ))}
      </div>
    </div>
  )
}

function Panel({
  title,
  subtitle,
  href,
  icon: Icon,
  children,
}: {
  title: string
  subtitle: string
  href: string
  icon: LucideIcon
  children: ReactNode
}) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>
          <a
            href={href}
            className="flex items-center gap-2 rounded-lg hover:text-primary focus-visible:outline-ring"
          >
            <Icon className="size-5 shrink-0 text-primary" />
            {title}
            <ArrowUpRight className="ml-auto size-4 shrink-0 text-muted-foreground" />
          </a>
        </CardTitle>
        <CardDescription>{subtitle}</CardDescription>
      </CardHeader>
      <CardContent className="flex min-w-0 flex-1 flex-col justify-between gap-5">
        {children}
      </CardContent>
    </Card>
  )
}
function Numbers({ rows }: { rows: Row[] }) {
  return (
    <dl className="flex flex-wrap gap-x-6 gap-y-3">
      {rows.map(([label, n]) => (
        <div className="min-w-0" key={label}>
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="text-xl font-semibold tracking-tight wrap-anywhere tabular-nums">
            {format(n)}
          </dd>
        </div>
      ))}
    </dl>
  )
}

function DashboardCharts({ data }: { data: Overview }) {
  const {
    memberStats: members,
    businessStats: business,
    memberships: plans,
    memberRegistrations: registrations,
  } = data
  const statuses = [
    { label: "Active", n: members.active, color: "bg-chart-2" },
    { label: "Pending", n: members.pendingVerification, color: "bg-primary" },
    { label: "Suspended", n: members.suspended, color: "bg-destructive" },
  ]
  const dates = registrations.map((d) => d.date)
  const posts = data.engagement.daily,
    messages = data.messaging.daily,
    drafts = data.adDrafts.daily
  const sent = sum(messages.map((d) => d.sent)),
    read = sum(messages.map((d) => d.read)),
    delivered = sum(messages.map((d) => d.delivered))
  const scores = [1, 2, 3, 4, 5].map((star) =>
    sum(data.reviews.daily.map((d) => d.ratings[star - 1]))
  )
  const reviews = sum(scores)
  const average = reviews
    ? (sum(scores.map((n, i) => n * (i + 1))) / reviews).toFixed(2)
    : "—"
  const created = sum(drafts.map((d) => d.created)),
    edited = sum(drafts.map((d) => d.edited))
  const totals = [
    {
      label: "Members",
      n: members.total,
      sub: format(members.active) + " active",
      href: "#members",
      icon: UsersRound,
    },
    {
      label: "Businesses",
      n: business.total,
      sub: format(business.verified) + " verified",
      href: "#businesses",
      icon: BriefcaseBusiness,
    },
    {
      label: "Pending checks",
      n: business.pending,
      sub: "Business verification",
      href: "#verification",
      icon: Fingerprint,
    },
    {
      label: "Premium",
      n: plans.premium,
      sub: members.active
        ? rate(plans.premium, members.active) + " of active members"
        : "No active members",
      href: "#memberships",
      icon: KeyRound,
    },
  ]
  return (
    <>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {totals.map(({ label, n, sub, href, icon: Icon }) => (
          <a
            key={label}
            href={href}
            className="group min-w-0 rounded-xl focus-visible:outline-ring"
          >
            <Card className="h-full transition-shadow hover:shadow-md hover:ring-primary/50">
              <CardContent className="grid gap-2">
                <div className="flex items-center justify-between">
                  <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="size-4" />
                  </span>
                  <ArrowUpRight className="size-4 text-muted-foreground group-hover:text-primary" />
                </div>
                <p className="text-sm font-medium">{label}</p>
                <p className="text-2xl font-semibold tracking-tight wrap-anywhere tabular-nums sm:text-3xl">
                  {format(n)}
                </p>
                <p className="text-xs text-muted-foreground">{sub}</p>
              </CardContent>
            </Card>
          </a>
        ))}
      </div>
      <section
        className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3"
        aria-label="Network activity"
      >
        <Panel
          title="Member registrations"
          subtitle="New members in this period"
          icon={UsersRound}
          href="#members"
        >
          <Numbers
            rows={[["Signups", sum(registrations.map((d) => d.count))]]}
          />
          <Trend
            title="Member registrations"
            values={registrations.map((d) => d.count)}
            dates={dates}
          />
          <div className="grid gap-2 border-t pt-3">
            <p className="text-xs font-medium">Account status now</p>
            <div
              aria-hidden
              className="flex h-2 overflow-hidden rounded-full bg-muted"
            >
              {statuses.map(({ n, color }) => (
                <span
                  key={color}
                  className={color}
                  style={{
                    width:
                      (members.total ? (100 * n) / members.total : 0) + "%",
                  }}
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {statuses.map(({ label, n, color }) => (
                <span key={label} className="flex items-center gap-1.5">
                  <span className={cn("size-2 rounded-full", color)} />
                  {label} {n.toLocaleString()}
                </span>
              ))}
            </div>
          </div>
        </Panel>
        <Panel
          title="Messaging & read receipts"
          subtitle="Messages sent in this period"
          icon={MessagesSquare}
          href="#messaging"
        >
          <Numbers
            rows={[
              ["Sent", sent],
              ["Delivered", delivered],
              ["Read", read],
            ]}
          />
          <div className="grid gap-3">
            <p className="text-sm font-medium">
              {sent ? rate(read, sent) + " read" : "No messages sent"}
            </p>
            <Bars
              rows={[
                ["Read", read],
                ["Delivered, unread", delivered - read],
                ["Awaiting delivery", sent - delivered],
              ]}
              base={sent}
            />
          </div>
        </Panel>
        <Panel
          title="Posts & engagement"
          subtitle="Public activity in this period"
          icon={Newspaper}
          href="#posts"
        >
          <Numbers
            rows={[
              ["Posts", sum(posts.map((d) => d.posts))],
              ["Comments", sum(posts.map((d) => d.comments))],
              ["Likes", sum(posts.map((d) => d.likes))],
            ]}
          />
          <div className="grid gap-2">
            <p className="text-xs font-medium">Comments and likes per day</p>
            <Trend
              title="Comments and likes"
              dates={dates}
              values={posts.map((d) => d.comments + d.likes)}
              bars
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Also published for members only ·{" "}
            {format(sum(posts.map((d) => d.membersOnly)))}
          </p>
        </Panel>
        <Panel
          title="Reviews & ratings"
          subtitle="Reviews submitted in this period"
          icon={Star}
          href="#reviews"
        >
          <p className="flex flex-wrap items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums">
              {average}
            </span>
            <span className="text-xs text-muted-foreground">
              out of 5 · {format(reviews)} reviews
            </span>
          </p>
          <Bars
            rows={[5, 4, 3, 2, 1].map((n) => [
              n + (n === 1 ? " star" : " stars"),
              scores[n - 1],
            ])}
            base={reviews}
            stars
          />
        </Panel>
        <Panel
          title="Membership entitlements"
          subtitle="Current plans of active members"
          icon={KeyRound}
          href="#memberships"
        >
          <div className="grid gap-3">
            <Numbers
              rows={[
                ["Free", Math.max(0, members.active - plans.premium)],
                ["Premium", plans.premium],
              ]}
            />
            <div
              aria-hidden
              className="h-3 overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-full bg-primary"
                style={{
                  width:
                    (members.active
                      ? (100 * plans.premium) / members.active
                      : 0) + "%",
                }}
              />
            </div>
          </div>
          <div className="grid gap-3">
            <p className="text-xs font-medium">Premium members with access</p>
            <Bars
              base={plans.premium}
              rows={[
                ["Messaging", plans.chat],
                ["Advanced filters", plans.filters],
                ["Premium contacts", plans.contacts],
              ]}
            />
          </div>
        </Panel>
        <Panel
          title="Advertisement drafts"
          subtitle="Saved drafts by creation date"
          icon={Megaphone}
          href="#ad-drafts"
        >
          <Numbers
            rows={[
              ["Saved now", data.adDrafts.total],
              ["New in period", created],
              ["Later edited", edited],
            ]}
          />
          <Trend
            title="New drafts"
            dates={dates}
            values={drafts.map((d) => d.created)}
            bars
          />
        </Panel>
      </section>
    </>
  )
}
export function AdminOverview() {
  const [days, setDays] = useState(30)
  const result = useData<Overview>("overview?days=" + days)
  const { data } = result
  return (
    <div className="grid min-w-0 grid-cols-1 gap-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Network overview
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            {data
              ? "Updated " + date(data.generatedAt) + " · Daily activity in UTC"
              : "Daily activity in UTC"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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
          <Button onClick={result.refresh} disabled={result.loading}>
            <RefreshCw
              data-icon="inline-start"
              className={
                result.loading ? "animate-spin motion-reduce:animate-none" : ""
              }
            />
            Refresh
          </Button>
        </div>
      </header>
      <Results {...result}>
        {data && <DashboardCharts key={days} data={data} />}
      </Results>
    </div>
  )
}
