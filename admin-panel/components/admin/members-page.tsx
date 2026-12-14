"use client"

import { useCallback, useEffect, useState } from "react"
import type { FormEvent } from "react"
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircle2Icon,
  LoaderCircleIcon,
  SearchIcon,
  ShieldAlertIcon,
  Trash2Icon,
  UsersRoundIcon,
} from "lucide-react"
import { useAdminAuth } from "@/components/admin-auth-provider"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { deleteAdminMember, fetchAdminMembers, type AdminMember } from "@/lib/admin-auth"

const statusOptions = ["all", "active", "pending_verification", "suspended"] as const
type StatusFilter = (typeof statusOptions)[number]

function formatStatus(status: AdminMember["status"]) {
  return status.replaceAll("_", " ")
}

function statusVariant(status: AdminMember["status"]): "default" | "secondary" | "outline" | "destructive" {
  if (status === "active") return "default"
  if (status === "suspended") return "destructive"
  return "secondary"
}

export function MembersPage() {
  const { accessToken, admin } = useAdminAuth()
  const [members, setMembers] = useState<AdminMember[]>([])
  const [total, setTotal] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [cursor, setCursor] = useState<string | undefined>()
  const [previousCursors, setPreviousCursors] = useState<Array<string | undefined>>([])
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState<StatusFilter>("all")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const loadMembers = useCallback(async (signal?: AbortSignal) => {
    if (!accessToken) return
    setLoading(true)
    setError("")
    try {
      const page = await fetchAdminMembers(accessToken, { search, status, cursor, limit: 25 }, signal)
      setMembers(page.items)
      setTotal(page.total)
      setHasMore(page.hasMore)
      setNextCursor(page.nextCursor)
    } catch (reason) {
      if (signal?.aborted) return
      setError(reason instanceof Error ? reason.message : "Could not load members.")
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [accessToken, cursor, search, status])

  useEffect(() => {
    const controller = new AbortController()
    // This effect starts an async request; its state updates happen after the network response.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadMembers(controller.signal)
    return () => controller.abort()
  }, [loadMembers])

  function applySearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPreviousCursors([])
    setCursor(undefined)
    setSearch(searchInput.trim())
    setNotice("")
  }

  function changeStatus(value: StatusFilter) {
    setStatus(value)
    setPreviousCursors([])
    setCursor(undefined)
  }

  async function removeMember(member: AdminMember) {
    const label = member.displayName || member.maskedEmail
    if (!window.confirm(`Delete ${label} and remove their access and profile data? This action cannot be undone.`)) return
    setDeletingId(member.id)
    setError("")
    setNotice("")
    try {
      await deleteAdminMember(accessToken, member.id)
      setNotice(`${label} was deleted. Their account data was removed and a privacy-safe audit record was retained.`)
      await loadMembers()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete this member.")
    } finally {
      setDeletingId(null)
    }
  }

  const canDelete = admin?.role === "super_admin"

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">Community</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">Members<span className="text-primary">.</span></h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">Search and manage member access using the staff directory.</p>
        </div>
        <Badge variant="outline" className="w-fit gap-1.5 font-normal"><UsersRoundIcon /> {loading ? "Loading directory" : `${total.toLocaleString()} members`}</Badge>
      </div>

      {notice ? <Alert><CheckCircle2Icon /><div><AlertTitle>Member action complete</AlertTitle><AlertDescription>{notice}</AlertDescription></div></Alert> : null}
      {error ? <Alert variant="destructive"><AlertCircleIcon /><div className="min-w-0"><AlertTitle>Directory request failed</AlertTitle><AlertDescription>{error}</AlertDescription></div><Button variant="outline" size="sm" className="absolute top-2 right-2" onClick={() => void loadMembers()}>Retry</Button></Alert> : null}

      <Card className="shadow-none">
        <CardHeader className="gap-1 border-b">
          <CardTitle className="text-sm">Member directory</CardTitle>
          <CardDescription className="text-xs">Email addresses are masked. Contact details and tax identifiers are never shown here.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 p-3 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <form onSubmit={applySearch} className="flex w-full gap-2 lg:max-w-lg">
              <InputGroup className="h-10 min-w-0 flex-1">
                <InputGroupAddon><SearchIcon /></InputGroupAddon>
                <InputGroupInput aria-label="Search members" placeholder="Search name or email…" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} />
              </InputGroup>
              <Button type="submit" variant="secondary" className="h-10 px-4">Search</Button>
            </form>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="shrink-0">Account status</span>
              <select value={status} onChange={(event) => changeStatus(event.target.value as StatusFilter)} className="h-10 min-w-44 rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/40">
                {statusOptions.map((value) => <option key={value} value={value}>{value === "all" ? "All members" : formatStatus(value as Exclude<StatusFilter, "all">)}</option>)}
              </select>
            </label>
          </div>

          <div className="overflow-hidden rounded-xl border">
            <div className="overflow-x-auto">
              <Table className="min-w-[760px]">
                <TableHeader><TableRow><TableHead>Member</TableHead><TableHead>Status</TableHead><TableHead>Joined</TableHead><TableHead>Business profile</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                <TableBody>
                  {loading ? Array.from({ length: 5 }, (_, index) => <TableRow key={index}><TableCell colSpan={5}><Skeleton className="h-10 w-full" /></TableCell></TableRow>) : null}
                  {!loading && members.map((member) => {
                    const name = member.displayName || "Member"
                    return <TableRow key={member.id}>
                      <TableCell><div className="flex items-center gap-3"><Avatar><AvatarFallback>{name.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar><div className="min-w-0"><p className="max-w-64 truncate text-sm font-medium">{name}</p><p className="mt-0.5 text-xs text-muted-foreground">{member.maskedEmail}</p></div></div></TableCell>
                      <TableCell><Badge variant={statusVariant(member.status)} className="capitalize">{formatStatus(member.status)}</Badge></TableCell>
                      <TableCell className="text-muted-foreground">{new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(member.joinedAt))}</TableCell>
                      <TableCell>{member.hasBusinessProfile ? <Badge variant="outline">Profile added</Badge> : <span className="text-muted-foreground">Not added</span>}</TableCell>
                      <TableCell className="text-right">{canDelete ? <Button variant="destructive" size="sm" disabled={deletingId === member.id} onClick={() => void removeMember(member)} aria-label={`Delete ${name}`} title="Delete member">{deletingId === member.id ? <LoaderCircleIcon className="animate-spin" /> : <Trash2Icon />}<span className="hidden sm:inline">Delete</span></Button> : <span title="Only super admins can delete members" className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground"><ShieldAlertIcon className="size-3.5" /> Super admin</span>}</TableCell>
                    </TableRow>
                  })}
                  {!loading && !error && members.length === 0 ? <TableRow><TableCell colSpan={5} className="h-56 text-center"><div className="mx-auto flex max-w-md flex-col items-center px-4 py-8"><span className="mb-3 flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary"><UsersRoundIcon className="size-[18px]" /></span><p className="text-sm font-medium">{search || status !== "all" ? "No matching members" : "No members yet"}</p><p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{search || status !== "all" ? "Try a different search or status filter." : "Member accounts will appear here when they join the network."}</p></div></TableCell></TableRow> : null}
                </TableBody>
              </Table>
            </div>
          </div>

          <div className="flex flex-col gap-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <span>{loading ? "Loading member records…" : `Showing ${members.length.toLocaleString()} of ${total.toLocaleString()} matching members`}</span>
            <div className="flex items-center gap-2 self-end sm:self-auto">
              <Button variant="outline" size="sm" disabled={loading || previousCursors.length === 0} onClick={() => { setCursor(previousCursors.at(-1)); setPreviousCursors((items) => items.slice(0, -1)) }}><ArrowLeftIcon data-icon="inline-start" /> Previous</Button>
              <Button variant="outline" size="sm" disabled={loading || !hasMore || !nextCursor} onClick={() => { setPreviousCursors((items) => [...items, cursor]); setCursor(nextCursor ?? undefined) }}>Next <ArrowRightIcon data-icon="inline-end" /></Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
