"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { ActivityIcon, AlertCircleIcon, BriefcaseBusinessIcon, FingerprintIcon, RefreshCwIcon, UsersRoundIcon } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { fetchAdminOverview, type AdminOverview } from "@/lib/admin-auth"

type Props = { accessToken: string }
type Period = 7 | 30 | 90

function RegistrationChart({ data }: { data: AdminOverview["memberRegistrations"] }) {
  const width = 720
  const height = 240
  const padding = { top: 16, right: 18, bottom: 32, left: 34 }
  const max = Math.max(1, ...data.map((item) => item.count))
  const points = data.map((item, index) => {
    const x = padding.left + (index / Math.max(1, data.length - 1)) * (width - padding.left - padding.right)
    const y = height - padding.bottom - (item.count / max) * (height - padding.top - padding.bottom)
    return { x, y, item }
  })
  const path = points.map(({ x, y }, index) => `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`).join(" ")
  const area = `${path} L ${points.at(-1)?.x ?? width - padding.right} ${height - padding.bottom} L ${points[0]?.x ?? padding.left} ${height - padding.bottom} Z`
  const total = data.reduce((sum, item) => sum + item.count, 0)
  const tickIndices = [0, Math.floor((data.length - 1) / 2), data.length - 1]

  return (
    <div>
      <div className="mb-3 flex items-end justify-between gap-4">
        <div><p className="text-3xl font-semibold tracking-tight">{total.toLocaleString()}</p><p className="text-xs text-muted-foreground">new members in this period</p></div>
        <Badge variant="outline" className="font-normal">{data.length} days</Badge>
      </div>
      <div className="w-full overflow-hidden">
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Member registrations over the last ${data.length} days. ${total} registrations.`} className="h-auto w-full overflow-visible">
          <defs><linearGradient id="member-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="var(--primary)" stopOpacity="0.24" /><stop offset="100%" stopColor="var(--primary)" stopOpacity="0.01" /></linearGradient></defs>
          {[0, 1, 2, 3].map((step) => { const y = padding.top + step * (height - padding.top - padding.bottom) / 3; return <g key={step}><line x1={padding.left} x2={width - padding.right} y1={y} y2={y} stroke="var(--border)" strokeDasharray="3 5" /><text x={padding.left - 8} y={y + 4} textAnchor="end" fill="var(--muted-foreground)" fontSize="10">{Math.round(max * (1 - step / 3))}</text></g> })}
          {total > 0 && <><path d={area} fill="url(#member-area)" /><path d={path} fill="none" stroke="var(--primary)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />{points.map(({ x, y, item }, index) => data.length <= 30 || index % Math.ceil(data.length / 14) === 0 || index === data.length - 1 ? <circle key={item.date} cx={x} cy={y} r="3.5" fill="var(--primary)" stroke="var(--card)" strokeWidth="2"><title>{item.date}: {item.count} registrations</title></circle> : null)}</>}
          {tickIndices.map((index) => { const point = points[index]; if (!point) return null; return <text key={point.item.date} x={point.x} y={height - 7} textAnchor={index === 0 ? "start" : index === data.length - 1 ? "end" : "middle"} fill="var(--muted-foreground)" fontSize="10">{new Date(`${point.item.date}T12:00:00Z`).toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: "UTC" })}</text> })}
        </svg>
        {total === 0 ? <p className="mt-2 text-center text-xs text-muted-foreground">No registrations during this period.</p> : null}
      </div>
    </div>
  )
}

function StatusBreakdown({ data }: { data: AdminOverview["memberStats"] }) {
  const entries = [
    { label: "Active", value: data.active, swatch: "bg-primary" },
    { label: "Pending verification", value: data.pendingVerification, swatch: "bg-chart-2" },
    { label: "Suspended", value: data.suspended, swatch: "bg-destructive" },
  ]
  const denominator = Math.max(1, data.total)
  let offset = 0
  const gradient = entries.map((entry) => {
    const start = offset
    offset += (entry.value / denominator) * 100
    return `${entry.swatch === "bg-primary" ? "var(--primary)" : entry.swatch === "bg-chart-2" ? "var(--chart-2)" : "var(--destructive)"} ${start}% ${offset}%`
  }).join(", ")

  return <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
    <div className="relative grid size-36 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(${gradient})` }} role="img" aria-label={`${data.active} active, ${data.pendingVerification} pending verification, ${data.suspended} suspended members`}>
      <div className="grid size-24 place-content-center rounded-full bg-card text-center"><span className="text-2xl font-semibold">{data.total.toLocaleString()}</span><span className="text-[10px] text-muted-foreground">members</span></div>
    </div>
    <ul className="w-full space-y-4">{entries.map(({ label, value, swatch }) => <li key={label} className="flex items-center gap-2.5"><span className={`size-2.5 rounded-full ${swatch}`} /><span className="flex-1 text-xs text-muted-foreground">{label}</span><span className="text-sm font-semibold tabular-nums">{value.toLocaleString()}</span></li>)}</ul>
  </div>
}

export function AdminOverview({ accessToken }: Props) {
  const [period, setPeriod] = useState<Period>(30)
  const [data, setData] = useState<AdminOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true)
    setError("")
    try { setData(await fetchAdminOverview(accessToken, period, signal)) }
    catch (reason) { if (!signal?.aborted) setError(reason instanceof Error ? reason.message : "Could not load dashboard data.") }
    finally { if (!signal?.aborted) setLoading(false) }
  }, [accessToken, period])
  useEffect(() => { const controller = new AbortController(); // This effect starts an async request; its state updates happen after the network response.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load(controller.signal); return () => controller.abort() }, [load])

  const cards = useMemo(() => data ? [
    { label: "Total members", value: data.memberStats.total, hint: `${data.memberStats.active.toLocaleString()} active accounts`, icon: UsersRoundIcon },
    { label: "Pending verification", value: data.memberStats.pendingVerification, hint: "Accounts awaiting review", icon: FingerprintIcon },
    { label: "Businesses", value: data.businessStats.total, hint: `${data.businessStats.verified.toLocaleString()} verified`, icon: BriefcaseBusinessIcon },
  ] : [], [data])

  return <section aria-label="Platform overview" className="space-y-5">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-lg font-semibold tracking-tight">Platform overview</h2><p className="mt-1 text-xs text-muted-foreground">Live account and business data from the admin service.</p></div>{data ? <p className="text-[11px] text-muted-foreground">Updated {new Date(data.generatedAt).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</p> : null}</div>
    {error ? <Alert variant="destructive"><AlertCircleIcon /><div><AlertTitle>Dashboard data unavailable</AlertTitle><AlertDescription>{error}</AlertDescription></div><Button variant="outline" size="sm" className="absolute top-2 right-2" onClick={() => void load()}><RefreshCwIcon />Retry</Button></Alert> : null}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{loading ? [0, 1, 2].map((item) => <Card key={item}><CardContent className="space-y-3 p-5"><Skeleton className="h-4 w-32" /><Skeleton className="h-8 w-20" /><Skeleton className="h-3 w-40" /></CardContent></Card>) : cards.map(({ label, value, hint, icon: Icon }) => <Card key={label} className="shadow-none transition-all hover:-translate-y-0.5 hover:shadow-sm"><CardContent className="p-5"><div className="flex items-start justify-between"><p className="text-xs font-medium text-muted-foreground">{label}</p><span className="grid size-9 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-4" /></span></div><p className="mt-4 text-3xl font-semibold tracking-tight tabular-nums">{value.toLocaleString()}</p><p className="mt-1 text-xs text-muted-foreground">{hint}</p></CardContent></Card>)}</div>
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.85fr)]">
      <Card className="shadow-none"><CardHeader className="gap-3 border-b sm:flex-row sm:items-center sm:justify-between"><div><CardTitle className="text-sm">Member registrations</CardTitle><CardDescription className="mt-1 text-xs">Daily signup trend</CardDescription></div><div className="flex gap-1 rounded-lg bg-muted p-1" aria-label="Registration chart period">{([7, 30, 90] as const).map((value) => <Button key={value} variant={period === value ? "secondary" : "ghost"} size="sm" className="h-7 px-2.5 text-xs" aria-pressed={period === value} onClick={() => setPeriod(value)}>{value}d</Button>)}</div></CardHeader><CardContent className="p-4 sm:p-5">{loading ? <Skeleton className="h-64 w-full" /> : data ? <RegistrationChart data={data.memberRegistrations} /> : <p className="grid h-64 place-items-center text-center text-sm text-muted-foreground">Dashboard chart is unavailable. Use retry above to load it again.</p>}</CardContent></Card>
      <Card className="shadow-none"><CardHeader className="border-b"><CardTitle className="text-sm">Member account status</CardTitle><CardDescription className="text-xs">Current distribution across member accounts</CardDescription></CardHeader><CardContent className="p-5">{loading ? <Skeleton className="mx-auto h-36 w-36 rounded-full" /> : data ? <StatusBreakdown data={data.memberStats} /> : <p className="grid min-h-36 place-items-center text-center text-sm text-muted-foreground">Status data is unavailable.</p>}</CardContent></Card>
    </div>
    <Card className="shadow-none"><CardHeader><CardTitle className="flex items-center gap-2 text-sm"><ActivityIcon className="size-4 text-primary" />Business snapshot</CardTitle><CardDescription className="text-xs">Business profiles are read from the platform database.</CardDescription></CardHeader><CardContent className="grid gap-3 sm:grid-cols-2"><div className="rounded-lg border bg-muted/20 p-4"><p className="text-xs text-muted-foreground">Profiles on file</p><p className="mt-2 text-2xl font-semibold tabular-nums">{loading || !data ? "—" : data.businessStats.total.toLocaleString()}</p></div><div className="rounded-lg border bg-muted/20 p-4"><p className="text-xs text-muted-foreground">Verified profiles</p><p className="mt-2 text-2xl font-semibold tabular-nums">{loading || !data ? "—" : data.businessStats.verified.toLocaleString()}</p></div></CardContent></Card>
  </section>
}
