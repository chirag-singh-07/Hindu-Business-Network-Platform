"use client"
import { useState } from "react"
import { useAdminAuth } from "@/components/admin-auth-provider"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card"
import { Decision } from "./decision"
import { date, Heading, Results, useData, usePages, type Page } from "./data"

type Account = {
  id: string
  status: string
  role?: string
  email: string
  createdAt: string
}
type Member = Account & {
  profile: { displayName: string; visibility: string } | null
  business: { name: string; industry: string; status: string } | null
}
export function AccountAccess({
  account,
  changed,
}: {
  account: Pick<Account, "id" | "status" | "role">
  changed: () => void
}) {
  const { admin } = useAdminAuth()
  const result = usePages<Page<{ id: string; expiresAt: string }>>(
    "accounts/" + account.id + "/sessions"
  )
  const mutable =
    admin?.id !== account.id &&
    account.role !== "super_admin" &&
    ["active", "suspended"].includes(account.status)
  const reload = () => {
    result.refresh()
    changed()
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Account access</CardTitle>
        <CardDescription>
          Current sessions and sign-in controls. Access changes are recorded.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <Results
          {...result}
          empty={result.data?.items.length ? undefined : "No active sessions."}
        >
          {result.data?.items.map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap justify-between gap-2 rounded-lg bg-muted p-3 text-sm"
            >
              <span className="font-mono break-all">{s.id}</span>
              <span>Expires {date(s.expiresAt)}</span>
            </div>
          ))}
        </Results>
        {result.pager}
        {mutable ? (
          <div className="flex flex-wrap gap-2">
            <Decision
              label={
                account.status === "active"
                  ? "Suspend account"
                  : "Restore account"
              }
              description={
                account.status === "active"
                  ? "This account will lose access immediately. Its sessions will be revoked."
                  : "This account will need to sign in again after access is restored."
              }
              path={"accounts/" + account.id + "/status"}
              body={{
                status: account.status === "active" ? "suspended" : "active",
              }}
              destructive={account.status === "active"}
              changed={reload}
            />
            <Decision
              label="Revoke sessions"
              description="Sign this account out of every device. A fresh sign-in will be required."
              path={"accounts/" + account.id + "/revoke-sessions"}
              method="POST"
              destructive
              changed={reload}
            />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            This account is protected from staff access changes.
          </p>
        )}
      </CardContent>
    </Card>
  )
}
export function MemberAccess({
  id,
  changed,
}: {
  id: string
  changed: () => void
}) {
  const result = useData<Member>("members/" + id)
  return (
    <Results {...result}>
      {result.data && (
        <div className="grid gap-4">
          <Card>
            <CardHeader>
              <CardTitle>
                {result.data.profile?.displayName || "Member account"}
              </CardTitle>
              <CardDescription>{result.data.email}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Badge>{result.data.status}</Badge>
              <Badge variant="outline">
                {result.data.business?.name || "No business profile"}
              </Badge>
            </CardContent>
          </Card>
          <AccountAccess
            account={result.data}
            changed={() => {
              result.refresh()
              changed()
            }}
          />
        </div>
      )}
    </Results>
  )
}
export function Staff() {
  const result = usePages<Page<Account>>("staff"),
    [selected, select] = useState("")
  return (
    <div className="grid gap-6">
      <Heading
        title="Staff access"
        subtitle="Review staff accounts and manage administrator sessions."
        {...result}
      />
      <Results
        {...result}
        empty={result.data?.items.length ? undefined : "No staff accounts."}
      >
        {result.data?.items.map((account) => (
          <Card key={account.id}>
            <CardHeader>
              <CardTitle className="wrap-anywhere">{account.email}</CardTitle>
              <CardDescription>
                Joined {date(account.createdAt)}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>{account.role?.replaceAll("_", " ")}</Badge>
                <Badge variant="outline">{account.status}</Badge>
                <Button
                  variant="outline"
                  aria-expanded={selected === account.id}
                  onClick={() =>
                    select(selected === account.id ? "" : account.id)
                  }
                >
                  View sessions
                </Button>
              </div>
              {selected === account.id && (
                <AccountAccess account={account} changed={result.refresh} />
              )}
            </CardContent>
          </Card>
        ))}
      </Results>
      {result.pager}
    </div>
  )
}
type Deletion = { userId: string; reason: string; requestedAt: string }
export function DeletionRequests() {
  const result = usePages<Page<Deletion>>("deletion-requests")
  return (
    <div className="grid gap-6">
      <Heading
        title="Deletion requests"
        subtitle="Review member requests before permanently removing their account."
        {...result}
      />
      <Results
        {...result}
        empty={
          result.data?.items.length
            ? undefined
            : "No pending deletion requests."
        }
      >
        {result.data?.items.map((r) => (
          <Card key={r.userId}>
            <CardHeader>
              <CardTitle>Account deletion request</CardTitle>
              <CardDescription>Requested {date(r.requestedAt)}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              <p className="wrap-anywhere whitespace-pre-wrap">{r.reason}</p>
              <MemberAccess id={r.userId} changed={result.refresh} />
              <Decision
                label="Delete member"
                description="Permanently delete this member and their account data. This cannot be undone."
                path={"members/" + r.userId}
                method="DELETE"
                requireReason={false}
                destructive
                changed={result.refresh}
              />
            </CardContent>
          </Card>
        ))}
      </Results>
      {result.pager}
    </div>
  )
}
