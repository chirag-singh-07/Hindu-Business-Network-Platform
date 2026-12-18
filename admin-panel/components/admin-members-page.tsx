"use client"
import { CreateRecord } from "./admin/controls"
import { Entitlements } from "./admin/community"
import { MemberAccess } from "./admin/access"

import { useEffect, useState } from "react"
import {
  AlertCircleIcon,
  BriefcaseBusinessIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  SearchIcon,
  UsersRoundIcon,
} from "lucide-react"
import { useAdminAuth } from "@/components/admin-auth-provider"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Heading } from "./admin/data"
import { Skeleton } from "@/components/ui/skeleton"
import { API_BASE, CLIENT_HEADERS, getApiMessage } from "@/lib/admin-auth"

type MemberStatus = "active" | "pending_verification" | "suspended"
type StatusFilter = "all" | MemberStatus

type AdminMember = {
  id: string
  email: string
  displayName: string
  status: MemberStatus
  joinedAt: string
  businessName: string | null
  verificationStatus:
    "not_submitted" | "pending" | "verified" | "rejected" | null
}

type MemberDirectoryResponse = {
  items: AdminMember[]
  page: number
  limit: number
  total: number
  totalPages: number
  summary: { total: number; active: number; pending: number; suspended: number }
}

const filters: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All members" },
  { value: "active", label: "Active" },
  { value: "pending_verification", label: "Pending" },
  { value: "suspended", label: "Suspended" },
]

function formatDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(date)
}

function statusLabel(status: MemberStatus) {
  return status === "pending_verification"
    ? "Pending"
    : status[0].toUpperCase() + status.slice(1)
}

function statusVariant(
  status: MemberStatus
): "default" | "secondary" | "outline" {
  if (status === "active") return "default"
  if (status === "pending_verification") return "secondary"
  return "outline"
}

export function AdminMembersPage() {
  const { admin, accessToken, refreshAccessToken } = useAdminAuth()
  const [selected, select] = useState("")
  const [deleting, setDeleting] = useState("")
  const [notice, setNotice] = useState("")
  async function remove(member: AdminMember) {
    if (
      deleting ||
      !window.confirm(
        "Permanently delete " +
          member.displayName +
          " (" +
          member.email +
          ", ID " +
          member.id +
          ")? This revokes access and removes their profiles, posts, messages, reviews, connections and ad drafts. This cannot be undone."
      )
    )
      return
    setDeleting(member.id)
    setNotice("")
    try {
      const send = (token: string) =>
        fetch(API_BASE + "/admin/members/" + member.id, {
          method: "DELETE",
          credentials: "include",
          headers: { ...CLIENT_HEADERS, Authorization: "Bearer " + token },
        })
      let response = await send(accessToken)
      if (response.status === 401) {
        const token = await refreshAccessToken()
        if (token) response = await send(token)
      }
      if (!response.ok) throw new Error(await getApiMessage(response))
      setNotice("Member deleted.")
      setResult(null)
      setPage(1)
      setReloadKey((key) => key + 1)
    } catch (e) {
      setNotice(
        e instanceof Error ? e.message : "Unable to delete this member."
      )
    } finally {
      setDeleting("")
    }
  }
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState<StatusFilter>("all")
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [result, setResult] = useState<MemberDirectoryResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      async function loadMembers() {
        setLoading(true)
        setError("")
        const params = new URLSearchParams({
          page: String(page),
          limit: "10",
          status,
        })
        if (query.trim()) params.set("q", query.trim())
        try {
          const url = `${API_BASE}/admin/members?${params}`
          const requestOptions = (token: string): RequestInit => ({
            headers: { ...CLIENT_HEADERS, Authorization: `Bearer ${token}` },
            credentials: "include",
            signal: controller.signal,
          })
          let response = await fetch(url, requestOptions(accessToken))
          if (response.status === 401) {
            const refreshedToken = await refreshAccessToken()
            if (!refreshedToken) {
              throw new Error(
                "The member request was rejected and the refresh cookie could not restore your session. Select Check session to retry; if the session has expired, you’ll be returned to sign in."
              )
            }
            if (controller.signal.aborted) return
            response = await fetch(url, requestOptions(refreshedToken))
          }
          if (!response.ok) throw new Error(await getApiMessage(response))
          setResult((await response.json()) as MemberDirectoryResponse)
        } catch (cause) {
          if (controller.signal.aborted) return
          setError(
            cause instanceof Error
              ? cause.message
              : "Could not load member accounts."
          )
        } finally {
          if (!controller.signal.aborted) setLoading(false)
        }
      }
      void loadMembers()
    }, 250)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [accessToken, page, query, refreshAccessToken, reloadKey, status])

  function updateFilter(next: StatusFilter) {
    setStatus(next)
    setPage(1)
  }

  const summary = result?.summary
  const stats = [
    { label: "Total members", value: summary?.total, icon: UsersRoundIcon },
    { label: "Active", value: summary?.active, icon: UsersRoundIcon },
    {
      label: "Pending verification",
      value: summary?.pending,
      icon: AlertCircleIcon,
    },
    { label: "Suspended", value: summary?.suspended, icon: UsersRoundIcon },
  ]

  return (
    <section className="flex flex-col gap-6" aria-label="Members">
      <Heading
        title="Members"
        subtitle="Search accounts and check business profile status."
        loading={loading}
        refresh={() => setReloadKey((key) => key + 1)}
      />
      <CreateRecord
        kind="member"
        path="members"
        changed={() => {
          setNotice("")
          select("")
          setStatus("pending_verification")
          setQuery("")
          setPage(1)
          setReloadKey((k) => k + 1)
        }}
      />
      {notice && (
        <Alert>
          <AlertTitle>{notice}</AlertTitle>
        </Alert>
      )}
      <div
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Member account totals"
      >
        {stats.map(({ label, value, icon: Icon }) => (
          <Card key={label} className="shadow-none">
            <CardContent className="flex items-start justify-between p-4">
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  {label}
                </p>
                <p className="mt-2 text-2xl font-semibold">
                  {value === undefined ? "—" : value.toLocaleString()}
                </p>
              </div>
              <span className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary">
                <Icon />
              </span>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="shadow-none">
        <CardHeader className="flex flex-col gap-4 border-b sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">Member directory</CardTitle>
            <CardDescription>
              Email addresses are masked for privacy.
            </CardDescription>
          </div>
          <InputGroup className="h-10 sm:max-w-xs">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              aria-label="Search members"
              placeholder="Search name or email"
              type="search"
              maxLength={80}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setPage(1)
              }}
            />
          </InputGroup>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Filter members by account status"
          >
            {filters.map((item) => (
              <Button
                key={item.value}
                type="button"
                size="sm"
                variant={status === item.value ? "default" : "outline"}
                aria-pressed={status === item.value}
                onClick={() => updateFilter(item.value)}
              >
                {item.label}
              </Button>
            ))}
          </div>

          {error ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Alert variant="destructive">
                <AlertTitle>Member list could not load</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setReloadKey((key) => key + 1)}
              >
                Try again
              </Button>
            </div>
          ) : loading && !result ? (
            <div className="flex flex-col gap-3" aria-label="Loading members">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-[76px] w-full rounded-xl" />
              ))}
            </div>
          ) : result?.items.length ? (
            <div className="flex flex-col gap-2">
              {result.items.map((member) => {
                const initials = member.displayName
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((part) => part[0])
                  .join("")
                  .toUpperCase()
                return (
                  <article
                    key={member.id}
                    className="grid min-w-0 grid-cols-1 gap-4 rounded-xl border bg-card p-4 transition-colors hover:border-primary/30"
                  >
                    <div className="flex min-w-0 flex-col gap-3 xl:flex-row xl:items-center xl:gap-4">
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <Avatar>
                          <AvatarFallback>{initials || "HB"}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="truncate text-sm font-semibold">
                              {member.displayName}
                            </h2>
                            <Badge variant={statusVariant(member.status)}>
                              {statusLabel(member.status)}
                            </Badge>
                          </div>
                          <p className="mt-1 truncate text-xs text-muted-foreground">
                            {member.email}
                          </p>
                        </div>
                      </div>
                      <div className="min-w-0 xl:w-44">
                        <div className="flex items-center gap-2 text-xs">
                          <BriefcaseBusinessIcon className="size-3.5 shrink-0 text-muted-foreground" />
                          <span className="truncate">
                            {member.businessName || "No business profile"}
                          </span>
                        </div>
                        {member.verificationStatus ? (
                          <p className="mt-1 pl-5 text-[11px] text-muted-foreground capitalize">
                            Business:{" "}
                            {member.verificationStatus.replaceAll("_", " ")}
                          </p>
                        ) : null}
                      </div>
                      <p className="shrink-0 text-xs text-muted-foreground xl:w-32 xl:text-right">
                        Joined {formatDate(member.joinedAt)}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          aria-expanded={selected === member.id}
                          onClick={() =>
                            select(selected === member.id ? "" : member.id)
                          }
                        >
                          {selected === member.id
                            ? "Hide details"
                            : "View member"}
                        </Button>
                        {admin?.role === "super_admin" && (
                          <Button
                            variant="destructive"
                            size="sm"
                            disabled={!!deleting || loading}
                            onClick={() => void remove(member)}
                          >
                            {deleting === member.id ? "Deleting…" : "Delete"}
                          </Button>
                        )}
                      </div>
                    </div>
                    {selected === member.id && (
                      <div className="grid min-w-0 grid-cols-1 gap-4 border-t pt-4">
                        <p className="text-xs wrap-anywhere text-muted-foreground">
                          Member ID {member.id}
                        </p>
                        <Entitlements member={member} />
                        {admin?.role === "super_admin" && (
                          <MemberAccess
                            id={member.id}
                            changed={() => setReloadKey((key) => key + 1)}
                          />
                        )}
                        {member.status === "active" && (
                          <CreateRecord
                            kind="review"
                            path={"members/" + member.id + "/reviews"}
                            changed={() => setNotice("")}
                          />
                        )}
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          ) : !loading ? (
            <div className="flex min-h-44 flex-col items-center justify-center rounded-xl border border-dashed px-5 py-8 text-center">
              <span className="grid size-10 place-items-center rounded-full bg-muted text-muted-foreground">
                <UsersRoundIcon />
              </span>
              <p className="mt-3 text-sm font-medium">No members found</p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                Try another name or email, or change the account status filter.
              </p>
            </div>
          ) : null}

          {result ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs text-muted-foreground">
              <span>
                Showing{" "}
                {result.total === 0 ? 0 : (result.page - 1) * result.limit + 1}–
                {Math.min(result.page * result.limit, result.total)} of{" "}
                {result.total}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="Previous page"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  <ChevronLeftIcon data-icon="inline-start" />
                </Button>
                <span>
                  Page {result.page} of {Math.max(result.totalPages, 1)}
                </span>
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="Next page"
                  disabled={page >= result.totalPages || loading}
                  onClick={() => setPage((current) => current + 1)}
                >
                  <ChevronRightIcon data-icon="inline-end" />
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground">
        Only super admins can add or delete accounts. Both actions are logged.
      </p>
    </section>
  )
}
