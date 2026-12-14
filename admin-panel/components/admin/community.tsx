"use client"
import { CreateRecord, DeleteRecord } from "./controls"
import { useState } from "react"
import {
  Heart,
  MessageCircle,
  Search,
  ChevronDown,
  KeyRound,
  UserRound,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupInput,
  InputGroupAddon,
} from "@/components/ui/input-group"
import { Heading, Results, date, usePages, useData, type Page } from "./data"

function SearchBox({
  initial = "",
  label,
  search,
}: {
  initial?: string
  label: string
  search: (text: string) => void
}) {
  const [value, setValue] = useState(initial)
  return (
    <form
      className="flex max-w-lg items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        search(value.trim())
      }}
    >
      <FieldGroup className="min-w-0 flex-1">
        <Field>
          <FieldLabel htmlFor="directory-query">{label}</FieldLabel>
          <InputGroup className="h-10">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              id="directory-query"
              type="search"
              value={value}
              maxLength={100}
              onChange={(event) => {
                setValue(event.target.value)
                if (!event.target.value) search("")
              }}
            />
          </InputGroup>
        </Field>
      </FieldGroup>
      <Button type="submit">Search</Button>
    </form>
  )
}
type Reply = {
  id: string
  createdAt: string
  content: string
  staffAuthored: boolean
}
type Post = Reply & { comments: number; likes: number }
function Comments({
  id,
  changed,
}: {
  id: string
  changed: (delta: number) => void
}) {
  const replies = usePages<Page<Reply>>("posts/" + id + "/comments?limit=5")
  return (
    <div className="grid gap-4 border-t pt-4">
      <CreateRecord
        kind="comment"
        path={"posts/" + id + "/comments"}
        changed={() => {
          replies.first()
          replies.refresh()
          changed(1)
        }}
      />
      <Results
        {...replies}
        empty={replies.data?.items.length ? undefined : "No public comments."}
      >
        {replies.data?.items.map((r) => (
          <div key={r.id} className="grid gap-2 rounded-xl bg-muted p-4">
            <time className="text-xs text-muted-foreground">
              {date(r.createdAt)} {r.staffAuthored && <Badge>HBN staff</Badge>}
            </time>
            <p className="text-sm wrap-anywhere whitespace-pre-wrap">
              {r.content}
            </p>
            <DeleteRecord
              kind="comment"
              path={"posts/" + id + "/comments/" + r.id}
              changed={() => {
                replies.refresh()
                changed(-1)
              }}
            />
          </div>
        ))}
      </Results>
      {replies.pager}
    </div>
  )
}
function PostCard({ post, changed }: { post: Post; changed: () => void }) {
  const [count, setCount] = useState(post.comments)
  const [open, toggle] = useState(false)
  return (
    <Card>
      <CardContent className="grid gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="secondary">Public</Badge>
          {post.staffAuthored && <Badge>HBN staff</Badge>}
          <time className="text-xs text-muted-foreground">
            {date(post.createdAt)}
          </time>
        </div>
        <p className="max-h-64 overflow-y-auto wrap-anywhere whitespace-pre-wrap">
          {post.content}
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-2 text-sm">
            <Heart className="size-4 text-primary" />
            {post.likes.toLocaleString()} {post.likes === 1 ? "like" : "likes"}
          </span>
          <Button
            variant="outline"
            size="sm"
            aria-expanded={open}
            onClick={() => toggle(!open)}
          >
            <MessageCircle data-icon="inline-start" />
            {open
              ? "Hide comments"
              : count.toLocaleString() +
                (count === 1 ? " comment" : " comments")}
            <ChevronDown
              data-icon="inline-end"
              className={open ? "rotate-180" : ""}
            />
          </Button>
          <DeleteRecord
            kind="post"
            path={"posts/" + post.id}
            changed={changed}
          />
        </div>
        {open && (
          <Comments
            id={post.id}
            changed={(delta) => setCount((n) => Math.max(0, n + delta))}
          />
        )}
      </CardContent>
    </Card>
  )
}
export function Posts() {
  const [query, setQuery] = useState("")
  const result = usePages<Page<Post> & { total: number; membersOnly: number }>(
    "posts?limit=10&q=" + encodeURIComponent(query)
  )
  return (
    <div className="grid grid-cols-1 gap-5">
      <Heading
        title="Posts & engagement"
        subtitle="Search public posts and expand their comments. Likes are counted per post."
        {...result}
      />
      <CreateRecord
        kind="post"
        path="posts"
        changed={() => {
          setQuery("")
          result.first()
          result.refresh()
        }}
      />
      <SearchBox
        key={query}
        initial={query}
        label="Search public posts"
        search={(value) => {
          result.first()
          setQuery(value)
        }}
      />
      {result.data && (
        <div className="flex flex-wrap gap-2">
          <Badge>
            {result.data.total} {query ? "matching" : "public"} posts
          </Badge>
          <Badge variant="outline">
            {result.data.membersOnly} members-only posts across the network
          </Badge>
        </div>
      )}
      <Results
        {...result}
        empty={
          result.data?.items.length
            ? undefined
            : query
              ? "No matching public posts."
              : "No public posts yet."
        }
      >
        {result.data?.items.map((post) => (
          <PostCard post={post} key={post.id} changed={result.refresh} />
        ))}
      </Results>
      {result.pager}
    </div>
  )
}
type Member = { id: string; displayName: string; email: string }
type Access = {
  tier: string
  subscriptionStatus: string
  planCode: string
  planVersion: number
  currentPeriodEnd: string | null
  entitlements: string[]
  accountStatus: string
}
const features: Record<string, string> = {
  "chat.send": "Send messages",
  "contact.view.premium": "View premium contacts",
  "directory.advanced_filters": "Advanced directory filters",
}
export function Entitlements({ member }: { member: Member }) {
  const result = useData<Access>("members/" + member.id + "/entitlements")
  const record = result.data
  return (
    <Card>
      <CardHeader>
        <CardTitle className="wrap-anywhere">{member.displayName}</CardTitle>
        <CardDescription className="wrap-anywhere">
          {member.email}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Results {...result}>
          {record && (
            <div className="grid gap-5">
              <div className="flex flex-wrap gap-2">
                <Badge className="capitalize">{record.tier} tier</Badge>
                <Badge variant="outline" className="capitalize">
                  {record.accountStatus.replaceAll("_", " ")} account
                </Badge>
              </div>
              <dl className="grid gap-3 text-sm">
                {[
                  [
                    "Subscription",
                    record.subscriptionStatus.replaceAll("_", " "),
                  ],
                  [
                    "Plan on record",
                    record.planCode + " · v" + record.planVersion,
                  ],
                  [
                    "Period end",
                    record.currentPeriodEnd
                      ? date(record.currentPeriodEnd)
                      : "No end date",
                  ],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex flex-wrap justify-between gap-2"
                  >
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="wrap-anywhere capitalize">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="grid gap-3 border-t pt-4">
                <h3 className="font-medium">Current plan entitlements</h3>
                {record.entitlements.length ? (
                  record.entitlements.map((key) => (
                    <div
                      className="flex items-center gap-3 text-sm wrap-anywhere"
                      key={key}
                    >
                      <KeyRound className="size-4 text-primary" />
                      {features[key] ?? key}
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No premium entitlements.
                  </p>
                )}
                {record.accountStatus !== "active" && (
                  <p className="text-sm text-muted-foreground">
                    This account cannot use plan features until it is active.
                  </p>
                )}
              </div>
            </div>
          )}
        </Results>
      </CardContent>
    </Card>
  )
}
export function Memberships() {
  const [query, setQuery] = useState("")
  const [page, setPage] = useState(1)
  const [selected, select] = useState("")
  const result = useData<{
    items: Member[]
    totalPages: number
    total: number
  }>("members?limit=8&page=" + page + "&q=" + encodeURIComponent(query))
  const current = result.data?.items.find((m) => m.id === selected)
  function go(n: number) {
    select("")
    setPage(n)
  }
  return (
    <div className="grid grid-cols-1 gap-5">
      <Heading
        {...result}
        title="Membership entitlements"
        subtitle="Select a member to inspect their plan and current premium features."
      />
      <SearchBox
        label="Search by name or email"
        search={(text) => {
          go(1)
          setQuery(text)
        }}
      />
      <Results
        {...result}
        empty={result.data?.items.length ? undefined : "No members found."}
      >
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Members ({result.data?.total})</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2">
              {result.data?.items.map((member) => (
                <div key={member.id} className="grid min-w-0 gap-2">
                  <Button
                    variant={current?.id === member.id ? "secondary" : "ghost"}
                    className="h-auto w-full min-w-0 justify-start gap-3 py-3"
                    aria-pressed={current?.id === member.id}
                    onClick={() => {
                      select(member.id === selected ? "" : member.id)
                      if (!window.matchMedia("(min-width:1280px)").matches)
                        window.scrollTo(0, 0)
                    }}
                  >
                    <UserRound data-icon="inline-start" />
                    <span className="grid min-w-0 flex-1 gap-1 text-left">
                      <span className="truncate">{member.displayName}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        {member.email}
                      </span>
                    </span>
                    <ChevronDown data-icon="inline-end" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
          <div className="row-start-1 xl:col-start-2">
            {current ? (
              <Entitlements key={current.id} member={current} />
            ) : (
              <div className="hidden xl:block">
                <Card>
                  <CardContent className="flex min-h-60 flex-col items-center justify-center gap-3 text-center">
                    <KeyRound className="size-8 text-primary" />
                    <p>Select a member to view entitlements.</p>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </div>
      </Results>
      {(page > 1 || (result.data?.totalPages ?? 0) > 1) && (
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            disabled={page === 1}
            onClick={() => go(page - 1)}
          >
            Previous
          </Button>
          <span className="text-sm">Page {page}</span>
          <Button
            variant="outline"
            disabled={page >= (result.data?.totalPages ?? 0)}
            onClick={() => go(page + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  )
}
