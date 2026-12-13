"use client"

import { useState } from "react"
import {
  ArrowUpRight,
  BriefcaseBusiness,
  UsersRound,
  UserCheck,
  Fingerprint,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "@/components/ui/card"
import { type AdminOverview as Overview } from "@/lib/admin-auth"
import { Heading, Results, useData, date } from "./data"
function RegistrationChart({
  data,
}: {
  data: Overview["memberRegistrations"]
}) {
  const width = 720
  const height = 240
  const padding = { top: 16, right: 18, bottom: 32, left: 34 }
  const max = 3 * Math.ceil(Math.max(1, ...data.map((item) => item.count)) / 3)
  const points = data.map((item, index) => {
    const x =
      padding.left +
      (index / Math.max(1, data.length - 1)) *
        (width - padding.left - padding.right)
    const y =
      height -
      padding.bottom -
      (item.count / max) * (height - padding.top - padding.bottom)
    return { x, y, item }
  })
  const path = points
    .map(
      ({ x, y }, index) =>
        `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`
    )
    .join(" ")
  const area = `${path} L ${points.at(-1)?.x ?? width - padding.right} ${height - padding.bottom} L ${points[0]?.x ?? padding.left} ${height - padding.bottom} Z`
  const total = data.reduce((sum, item) => sum + item.count, 0)
  const tickIndices = [0, Math.floor((data.length - 1) / 2), data.length - 1]

  return (
    <div>
      <div className="mb-3 flex items-end justify-between gap-4">
        <div>
          <p className="text-3xl font-semibold tracking-tight">
            {total.toLocaleString()}
          </p>
          <p className="text-xs text-muted-foreground">
            new members in this period
          </p>
        </div>
        <Badge variant="outline" className="font-normal">
          {data.length} days
        </Badge>
      </div>
      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Member registrations over the last ${data.length} days. ${total} registrations.`}
          className="h-auto w-full overflow-visible"
        >
          <defs>
            <linearGradient id="member-area" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.24" />
              <stop
                offset="100%"
                stopColor="var(--primary)"
                stopOpacity="0.01"
              />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3].map((step) => {
            const y =
              padding.top + (step * (height - padding.top - padding.bottom)) / 3
            return (
              <g key={step}>
                <line
                  x1={padding.left}
                  x2={width - padding.right}
                  y1={y}
                  y2={y}
                  stroke="var(--border)"
                  strokeDasharray="3 5"
                />
                <text
                  x={padding.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="var(--muted-foreground)"
                  fontSize="14"
                >
                  {Math.round(max * (1 - step / 3))}
                </text>
              </g>
            )
          })}
          {total > 0 && (
            <>
              <path d={area} fill="url(#member-area)" />
              <path
                d={path}
                fill="none"
                stroke="var(--primary)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
              {points.map(({ x, y, item }, index) =>
                data.length <= 30 ||
                index % Math.ceil(data.length / 14) === 0 ||
                index === data.length - 1 ? (
                  <circle
                    key={item.date}
                    cx={x}
                    cy={y}
                    r="3.5"
                    fill="var(--primary)"
                    stroke="var(--card)"
                    strokeWidth="2"
                  >
                    <title>
                      {item.date}: {item.count} registrations
                    </title>
                  </circle>
                ) : null
              )}
            </>
          )}
          {tickIndices.map((index) => {
            const point = points[index]
            if (!point) return null
            return (
              <text
                key={point.item.date}
                x={point.x}
                y={height - 7}
                textAnchor={
                  index === 0
                    ? "start"
                    : index === data.length - 1
                      ? "end"
                      : "middle"
                }
                fill="var(--muted-foreground)"
                fontSize="14"
              >
                {new Date(`${point.item.date}T12:00:00Z`).toLocaleDateString(
                  undefined,
                  { month: "short", day: "numeric", timeZone: "UTC" }
                )}
              </text>
            )
          })}
        </svg>
        {total === 0 ? (
          <p className="mt-2 text-center text-xs text-muted-foreground">
            No registrations during this period.
          </p>
        ) : null}
      </div>
    </div>
  )
}

function StatusBreakdown({ data }: { data: Overview["memberStats"] }) {
  const entries = [
    { label: "Active", value: data.active, swatch: "bg-primary" },
    {
      label: "Pending verification",
      value: data.pendingVerification,
      swatch: "bg-chart-2",
    },
    { label: "Suspended", value: data.suspended, swatch: "bg-destructive" },
  ]
  const denominator = Math.max(1, data.total)
  let offset = 0
  const gradient = entries
    .map((entry) => {
      const start = offset
      offset += (entry.value / denominator) * 100
      return `${entry.swatch === "bg-primary" ? "var(--primary)" : entry.swatch === "bg-chart-2" ? "var(--chart-2)" : "var(--destructive)"} ${start}% ${offset}%`
    })
    .join(", ")

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
      <div
        className="relative grid size-36 shrink-0 place-items-center rounded-full"
        style={{
          background: !data.total
            ? "var(--muted)"
            : `conic-gradient(${gradient})`,
        }}
        role="img"
        aria-label={`${data.active} active, ${data.pendingVerification} pending verification, ${data.suspended} suspended members`}
      >
        <div className="grid size-24 place-content-center rounded-full bg-card text-center">
          <span className="text-2xl font-semibold">
            {data.total.toLocaleString()}
          </span>
          <span className="text-[10px] text-muted-foreground">members</span>
        </div>
      </div>
      <ul className="grid w-full gap-4">
        {entries.map(({ label, value, swatch }) => (
          <li key={label} className="flex items-center gap-2.5">
            <span className={`size-2.5 rounded-full ${swatch}`} />
            <span className="flex-1 text-xs text-muted-foreground">
              {label}
            </span>
            <span className="text-sm font-semibold tabular-nums">
              {value.toLocaleString()}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function AdminOverview() {
  const [period, setPeriod] = useState<7 | 30 | 90>(30)
  const result = useData<Overview>("overview?days=" + period)
  const { data } = result
  const metrics = data
    ? [
        {
          name: "Total members",
          value: data.memberStats.total,
          icon: UsersRound,
          href: "#members",
          hint:
            data.memberStats.pendingVerification.toLocaleString() +
            " awaiting verification",
        },
        {
          name: "Active accounts",
          value: data.memberStats.active,
          icon: UserCheck,
          href: "#members",
          hint: data.memberStats.suspended.toLocaleString() + " suspended",
        },
        {
          name: "Businesses",
          value: data.businessStats.total,
          icon: BriefcaseBusiness,
          href: "#businesses",
          hint: data.businessStats.verified.toLocaleString() + " verified",
        },
        {
          name: "Pending checks",
          value: data.businessStats.pending,
          icon: Fingerprint,
          href: "#verification",
          hint: "Business verification",
        },
      ]
    : []
  return (
    <div className="grid min-w-0 gap-6">
      <Heading
        {...result}
        title="Network overview"
        subtitle={
          data
            ? "Updated " + date(data.generatedAt)
            : "Member activity and business profiles"
        }
      />
      <Results {...result}>
        <div className="grid gap-3 min-[480px]:grid-cols-2 xl:grid-cols-4">
          {metrics.map(({ name, value, icon: Icon, href, hint }) => (
            <a
              href={href}
              key={name}
              className="group rounded-2xl focus-visible:outline-ring"
            >
              <Card className="h-full transition-shadow hover:shadow-md hover:ring-primary/50">
                <CardContent className="grid gap-4">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <span className="grid size-9 place-items-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="size-5" />
                    </span>
                    {name}
                    <ArrowUpRight className="ml-auto size-4 text-muted-foreground group-hover:text-primary" />
                  </div>
                  <div>
                    <p className="text-4xl font-semibold tracking-tight tabular-nums">
                      {value.toLocaleString()}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
                  </div>
                </CardContent>
              </Card>
            </a>
          ))}
        </div>
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(360px,1fr)]">
          <Card>
            <CardHeader className="flex flex-wrap items-center justify-between gap-3 border-b">
              <div>
                <CardTitle>Member registrations</CardTitle>
                <CardDescription>Daily signups in UTC</CardDescription>
              </div>
              <div
                role="group"
                aria-label="Registration history"
                className="flex gap-1 rounded-xl bg-muted p-1"
              >
                {([7, 30, 90] as const).map((d) => (
                  <Button
                    size="sm"
                    key={d}
                    variant={period === d ? "default" : "ghost"}
                    onClick={() => setPeriod(d)}
                    aria-pressed={period === d}
                  >
                    {d}d
                  </Button>
                ))}
              </div>
            </CardHeader>
            <CardContent>
              {data && <RegistrationChart data={data.memberRegistrations} />}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="border-b">
              <CardTitle>Account status</CardTitle>
              <CardDescription>All member accounts</CardDescription>
            </CardHeader>
            <CardContent className="grid flex-1 items-center">
              {data && <StatusBreakdown data={data.memberStats} />}
            </CardContent>
          </Card>
        </div>
      </Results>
    </div>
  )
}
