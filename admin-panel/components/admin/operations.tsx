"use client"
import { useState } from "react"
import {
  ChevronDown,
  Eye,
  Flag,
  ShieldCheck,
  Trash2,
  UserMinus,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { FieldGroup, Field, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { date, Heading, Results, usePages, useRequest, type Page } from "./data"

type Report = { id: string; kind: string; reason: string; createdAt: string }
type Decision = "remove" | "dismiss"
function ReportCard({
  report,
  done,
}: {
  report: Report
  done: (message: string) => void
}) {
  const request = useRequest()
  const [evidence, setEvidence] = useState<{ text: string | null }>()
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [reason, setReason] = useState("")
  const [choice, setChoice] = useState<Decision>()
  const path = "reports/" + report.id
  async function review(action?: Decision) {
    setBusy(true)
    setError("")
    try {
      if (action) {
        await request(path, undefined, { action, reason: reason.trim() })
        done(
          action === "remove"
            ? "Content removed and report closed."
            : "Report dismissed."
        )
      } else setEvidence(await request<{ text: string | null }>(path))
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not process this report. Refresh the queue to check its status."
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <Card>
      <CardContent className="grid gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="secondary" className="capitalize">
            <Flag />
            {report.kind}
          </Badge>
          <span className="text-xs text-muted-foreground">
            {date(report.createdAt)}
          </span>
        </div>
        <p className="text-sm wrap-anywhere whitespace-pre-wrap">
          {report.reason}
        </p>
        {!evidence ? (
          <div className="flex flex-wrap items-center gap-3">
            <Button
              disabled={busy}
              variant="outline"
              onClick={() => void review()}
            >
              <Eye data-icon="inline-start" />
              {busy ? "Opening…" : "View reported content"}
            </Button>
            <span className="text-xs text-muted-foreground">
              Opening a report is logged.
            </span>
          </div>
        ) : (
          <>
            <div className="rounded-xl bg-muted p-4">
              <h2 className="mb-2 text-xs font-medium text-muted-foreground">
                Reported {report.kind}
              </h2>
              <p className="max-h-64 overflow-auto text-sm wrap-anywhere whitespace-pre-wrap">
                {evidence.text ?? "This content is no longer available."}
              </p>
            </div>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor={report.id}>Reason for decision</FieldLabel>
                <Textarea
                  id={report.id}
                  disabled={busy || !!choice}
                  maxLength={500}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Explain your decision for the record"
                />
              </Field>
            </FieldGroup>
            {choice ? (
              <Alert>
                <AlertTitle>
                  {choice === "remove"
                    ? "Remove this " + report.kind + " and close the report?"
                    : "Close this report without removing content?"}
                </AlertTitle>
                <AlertDescription>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      disabled={busy}
                      onClick={() => setChoice(undefined)}
                    >
                      Cancel
                    </Button>
                    <Button
                      variant={choice === "remove" ? "destructive" : "default"}
                      disabled={busy}
                      onClick={() => void review(choice)}
                    >
                      {busy
                        ? "Saving…"
                        : choice === "remove"
                          ? "Confirm removal"
                          : "Confirm dismissal"}
                    </Button>
                  </div>
                </AlertDescription>
              </Alert>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Button
                  disabled={!reason.trim()}
                  onClick={() => setChoice("dismiss")}
                >
                  Dismiss report
                </Button>
                <Button
                  variant="destructive"
                  disabled={!reason.trim() || evidence.text === null}
                  onClick={() => setChoice("remove")}
                >
                  <Trash2 data-icon="inline-start" />
                  Remove content
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setEvidence(undefined)
                    setReason("")
                    setError("")
                  }}
                >
                  Close
                </Button>
              </div>
            )}
          </>
        )}
        {error && (
          <Alert variant="destructive">
            <AlertTitle>Review unsuccessful</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  )
}
export function ContentReview() {
  const result = usePages<Page<Report>>("reports")
  const [message, setMessage] = useState("")
  return (
    <div className="grid gap-5">
      <Heading
        title="Content review"
        subtitle="Open reports from members, newest first."
        {...result}
      />
      {message && (
        <Alert>
          <ShieldCheck />
          <AlertTitle>{message}</AlertTitle>
        </Alert>
      )}
      <Results
        {...result}
        empty={result.data?.items.length ? undefined : "No open reports."}
      >
        {result.data?.items.map((report) => (
          <ReportCard
            key={report.id}
            report={report}
            done={(m) => {
              setMessage(m)
              result.first()
              result.refresh()
            }}
          />
        ))}
      </Results>
      {result.pager}
    </div>
  )
}
const actions = {
  "account.suspended": { label: "Account suspended", icon: ShieldCheck },
  "account.restored": { label: "Account restored", icon: ShieldCheck },
  "account.sessions_revoked": { label: "Sessions revoked", icon: ShieldCheck },
  "business.approved": { label: "Business approved", icon: ShieldCheck },
  "business.rejected": { label: "Business rejected", icon: ShieldCheck },
  "business.revoked": {
    label: "Business verification revoked",
    icon: ShieldCheck,
  },
  "campaign.approved": { label: "Campaign approved", icon: ShieldCheck },
  "campaign.rejected": { label: "Campaign rejected", icon: ShieldCheck },
  "campaign.paused": { label: "Campaign paused", icon: ShieldCheck },
  "campaign.resumed": { label: "Campaign resumed", icon: ShieldCheck },
  "member.added": { label: "Member added", icon: ShieldCheck },
  "post.added": { label: "Post added", icon: ShieldCheck },
  "post.deleted": { label: "Post deleted", icon: Trash2 },
  "comment.added": { label: "Comment added", icon: ShieldCheck },
  "comment.deleted": { label: "Comment deleted", icon: Trash2 },
  "review.viewed": { label: "Review viewed", icon: Eye },
  "review.added": { label: "Review added", icon: ShieldCheck },
  "review.deleted": { label: "Review deleted", icon: Trash2 },
  "draft.added": { label: "Draft added", icon: ShieldCheck },
  "draft.deleted": { label: "Draft deleted", icon: Trash2 },
  "member.deleted": { label: "Member deleted", icon: UserMinus },
  "report.viewed": { label: "Report opened", icon: Eye },
  "report.dismissed": { label: "Report dismissed", icon: ShieldCheck },
  "report.removed": { label: "Content removed", icon: Trash2 },
}
type AuditEvent = {
  id: string
  actorId: string
  targetId: string
  action: keyof typeof actions
  createdAt: string
}
export function ActivityLog() {
  const result = usePages<Page<AuditEvent>>("audit")
  return (
    <div className="grid gap-5">
      <Heading
        title="Activity log"
        subtitle="Member deletions, report access and moderation decisions."
        {...result}
      />
      <Results
        {...result}
        empty={
          result.data?.items.length
            ? undefined
            : "No staff activity recorded yet."
        }
      >
        <Card>
          <CardContent className="divide-y">
            {result.data?.items.map((item) => {
              const { label, icon: Icon } = actions[item.action] ?? {
                label: item.action,
                icon: ShieldCheck,
              }
              return (
                <details
                  key={item.id}
                  className="group py-4 first:pt-0 last:pb-0"
                >
                  <summary className="flex cursor-pointer list-none items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="size-5" />
                    </span>
                    <span className="flex flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                      <span className="text-sm font-medium">{label}</span>
                      <time
                        className="text-xs text-muted-foreground"
                        dateTime={item.createdAt}
                      >
                        {date(item.createdAt)}
                      </time>
                    </span>
                    <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
                  </summary>
                  <dl className="mt-4 grid gap-3 rounded-xl bg-muted p-4 text-xs sm:grid-cols-2 xl:grid-cols-3">
                    {[
                      ["Staff ID", item.actorId],
                      [
                        item.action.charAt(0).toUpperCase() +
                          item.action.split(".")[0].slice(1) +
                          " ID",
                        item.targetId,
                      ],
                      ["Event ID", item.id],
                    ].map(([title, id]) => (
                      <div key={title}>
                        <dt className="text-muted-foreground">{title}</dt>
                        <dd className="mt-1 font-mono wrap-anywhere">{id}</dd>
                      </div>
                    ))}
                  </dl>
                </details>
              )
            })}
          </CardContent>
        </Card>
      </Results>
      {result.pager}
    </div>
  )
}
