"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { Bell, Check, Compass, LoaderCircle, MessageCircle, Search, ShieldCheck, UserRoundCheck, Users, X } from "lucide-react"
import { memberApiFetch } from "@/lib/member-session"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

type Connection = { id: string; otherMemberId: string; status: string; requestedAt: string }
type MemberProfile = { displayName: string; headline?: string; bio?: string; city?: string; state?: string }
type PageResult = { items?: Connection[] }

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "H"
}

export function ConnectionsPage() {
  const [tab, setTab] = useState<"connections" | "incoming" | "outgoing">("connections")
  const [rows, setRows] = useState<Array<{ connection: Connection; profile: MemberProfile | null }>>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [busyId, setBusyId] = useState("")

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const path = tab === "connections" ? "/connections?limit=50" : `/connections/requests?direction=${tab}&limit=50`
      const response = await memberApiFetch(path)
      const payload = await response.json().catch(() => ({})) as PageResult & { message?: string }
      if (!response.ok) throw new Error(payload.message ?? "Your connections could not be loaded.")
      const items = payload.items ?? []
      const resolved = await Promise.all(items.map(async (connection) => {
        try {
          const profileResponse = await memberApiFetch(`/members/${encodeURIComponent(connection.otherMemberId)}/profile`)
          if (!profileResponse.ok) return { connection, profile: null }
          return { connection, profile: await profileResponse.json() as MemberProfile }
        } catch { return { connection, profile: null } }
      }))
      setRows(resolved)
    } catch (cause) {
      setRows([])
      setError(cause instanceof Error ? cause.message : "Your connections could not be loaded.")
    } finally { setLoading(false) }
  }, [tab])

  useEffect(() => {
    const timer = window.setTimeout(() => { void load() }, 0)
    return () => window.clearTimeout(timer)
  }, [load])

  async function act(row: Connection, action: "accept" | "reject" | "withdraw" | "remove") {
    setBusyId(row.id)
    setError("")
    try {
      const method = action === "withdraw" || action === "remove" ? "DELETE" : "POST"
      const suffix = action === "withdraw" ? "/request" : action === "remove" ? "" : `/${action}`
      const response = await memberApiFetch(`/connections/${encodeURIComponent(row.id)}${suffix}`, { method })
      const payload = await response.json().catch(() => ({})) as { message?: string }
      if (!response.ok) throw new Error(payload.message ?? "That connection update could not be completed.")
      await load()
    } catch (cause) { setError(cause instanceof Error ? cause.message : "That connection update could not be completed.") }
    finally { setBusyId("") }
  }

  return <div className="mx-auto w-full max-w-3xl pb-10">
    <header className="mb-6"><p className="text-[11px] font-semibold tracking-[0.16em] text-primary uppercase">Your network</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">Connections</h1><p className="mt-2 text-sm leading-6 text-muted-foreground">Manage accepted connections and the requests waiting for you.</p></header>
    <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Connection lists">
      {([ ["connections", "Your connections"], ["incoming", "Received"], ["outgoing", "Sent"] ] as const).map(([key, label]) => <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`rounded-full px-4 py-2 text-sm font-medium transition ${tab === key ? "bg-primary text-primary-foreground" : "border border-border bg-card text-muted-foreground hover:bg-muted"}`}>{label}</button>)}
    </div>
    {error && <div role="alert" className="mb-4 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}{error.toLowerCase().includes("sign") && <Link href="/login" className="ml-2 font-semibold underline">Sign in</Link>}</div>}
    {loading ? <Card><CardContent className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" />Loading your network…</CardContent></Card> : rows.length === 0 ? <Card className="border-border/70 shadow-sm"><CardContent className="flex flex-col items-center px-6 py-14 text-center"><span className="grid size-16 place-items-center rounded-2xl bg-accent text-primary"><Users className="size-7" /></span><h2 className="mt-5 text-lg font-semibold">{error ? "Couldn’t load this list" : tab === "incoming" ? "No requests waiting" : tab === "outgoing" ? "No requests sent" : "Your network is just getting started"}</h2><p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">{error ? "Check your member session and try again." : "Connections appear here after you connect with members. Explore will open when HBN member discovery is ready."}</p>{error ? <Button variant="outline" onClick={() => void load()} className="mt-5">Try again</Button> : <Link href="/member/explore" className="mt-5 inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"><Compass className="size-4" /> Explore HBN</Link>}</CardContent></Card> : <div className="space-y-3">{rows.map(({ connection, profile }) => <Card key={connection.id} className="border-border/70 shadow-sm"><CardContent className="flex flex-wrap items-center gap-3 p-4 sm:p-5"><span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary/10 font-semibold text-primary">{profile ? initials(profile.displayName) : <Users className="size-5" />}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{profile?.displayName ?? "Member profile unavailable"}</p><p className="mt-0.5 truncate text-xs text-muted-foreground">{profile?.headline || [profile?.city, profile?.state].filter(Boolean).join(", ") || (profile ? "HBN member" : "This profile is private or unavailable")}</p><p className="mt-1 text-[11px] text-muted-foreground">{tab === "connections" ? "Connected" : `${tab === "incoming" ? "Received" : "Sent"} ${new Date(connection.requestedAt).toLocaleDateString()}`}</p></div><div className="flex gap-2">{tab === "incoming" && <><Button size="sm" disabled={busyId === connection.id} onClick={() => void act(connection, "accept")}><Check data-icon="inline-start" />Accept</Button><Button size="sm" variant="outline" aria-label="Decline request" disabled={busyId === connection.id} onClick={() => void act(connection, "reject")}><X /></Button></>}{tab === "outgoing" && <Button size="sm" variant="outline" disabled={busyId === connection.id} onClick={() => void act(connection, "withdraw")}>Withdraw</Button>}{tab === "connections" && <Button size="sm" variant="outline" disabled={busyId === connection.id} onClick={() => void act(connection, "remove")}>Remove</Button>}</div></CardContent></Card>)}</div>}
    <p className="mt-5 rounded-xl border border-dashed border-border p-4 text-xs leading-5 text-muted-foreground">Member names and headlines are loaded from the API’s privacy-filtered profiles. Contact details and account identifiers are never shown here.</p>
  </div>
}

const infoPages = {
  explore: { eyebrow: "Find your people", title: "Explore HBN", description: "Discover members whose experience and interests can help your business grow.", icon: Search, status: "Member discovery is being prepared", detail: "Search and recommendations will appear here after HBN completes the member directory privacy and discoverability rules. Until then, profiles remain visible only through approved member connections." },
  notifications: { eyebrow: "Stay in the loop", title: "Notifications", description: "Keep track of connection requests and community activity.", icon: Bell, status: "Notifications are not connected yet", detail: "The current backend does not provide a notifications inbox. We’ll show real updates here once notification preferences and delivery are available." },
  messages: { eyebrow: "Member conversations", title: "Messages", description: "Continue conversations with people in your HBN network.", icon: MessageCircle, status: "Member messaging is coming later", detail: "Private messaging and conversation history are not part of the current member API. Your conversations will appear here once that feature is ready." },
} as const

export function MemberInfoPage({ page }: { page: keyof typeof infoPages }) {
  const info = infoPages[page]
  const Icon = info.icon
  return <div className="mx-auto w-full max-w-3xl pb-10"><header className="mb-6"><p className="text-[11px] font-semibold tracking-[0.16em] text-primary uppercase">{info.eyebrow}</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">{info.title}</h1><p className="mt-2 text-sm leading-6 text-muted-foreground">{info.description}</p></header><Card className="overflow-hidden border-border/70 shadow-sm"><div className="h-2 bg-gradient-to-r from-orange-300 via-amber-200 to-orange-100" /><CardContent className="flex flex-col items-center px-6 py-14 text-center"><span className="grid size-16 place-items-center rounded-2xl bg-accent text-primary"><Icon className="size-7" /></span><span className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-accent/60 px-3 py-1 text-xs font-medium text-primary"><ShieldCheck className="size-3.5" />Thoughtful by design</span><h2 className="mt-4 text-lg font-semibold">{info.status}</h2><p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">{info.detail}</p><div className="mt-6 flex flex-wrap justify-center gap-3"><Link href="/member/connections" className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"><UserRoundCheck className="size-4" />Manage connections</Link><Link href="/member" className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-4 text-sm font-medium hover:bg-muted"><Compass className="size-4" />Back to feed</Link></div></CardContent></Card></div>
}
