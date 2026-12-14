"use client"
import { CheckedForm, CheckedField } from "@/components/checked-form"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardTitle, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { FieldGroup, FieldLabel } from "@/components/ui/field"
import {
  api,
  Action,
  Editor,
  Report,
  Person,
  Title,
  Jump,
  State,
  useList,
  useData,
  date,
  type Page,
  type Profile,
} from "./shared"

type Peer = {
  userId: string
  displayName: string
  headline?: string
  following: boolean
  connection: "incoming" | "outgoing" | "accepted" | null
}
type Relation = { id: string; otherMemberId: string; requestedAt: string }
type Review = {
  id: string
  rating: number
  text: string
  mine: boolean
  staffAuthored: boolean
  createdAt: string
}
type Business = {
  businessName: string
  industry: string
  description: string
  website: string
  contactEmail?: string
  contactPhone?: string
}
export function Reviews({
  subject,
  own = false,
  connected = false,
}: {
  subject: string
  own?: boolean
  connected?: boolean
}) {
  const path = "/reviews/" + subject
  const r = useList<
    Review,
    Page<Review> & { average: number | null; count: number }
  >(path)
  const [open, set] = useState(false)
  return (
    <section className="grid min-w-0 grid-cols-1 gap-4">
      <Title title={own ? "My reviews" : "Reviews"} refresh={r.refresh} />
      {r.data && (
        <p className="text-sm text-muted-foreground">
          {r.data.average?.toFixed(1) ?? "No rating yet"} · {r.data.count} peer
          reviews
        </p>
      )}
      {connected && !r.data?.items.some((v) => v.mine) && (
        <>
          <Button
            className="justify-self-start"
            variant="outline"
            onClick={() => set(!open)}
          >
            {open ? "Cancel" : "Write review"}
          </Button>
          {open && (
            <Editor
              fields={[
                ["rating", "Stars (1 to 5)", 5, "number"],
                ["text", "Your review", 1000, "textarea"],
              ]}
              submit="Publish review"
              save={async (data) => {
                await api(path, "POST", {
                  ...data,
                  rating: Number(data.rating),
                })
                set(false)
                r.first()
              }}
            />
          )}
        </>
      )}
      <State
        {...r}
        empty={r.data?.items.length ? undefined : "No reviews yet."}
      >
        {r.data?.items.map((v) => (
          <Card key={v.id}>
            <CardContent className="grid gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>{v.rating} / 5</Badge>
                <Badge variant="secondary">
                  {v.staffAuthored ? "HBN staff" : v.mine ? "You" : "Peer"}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {date(v.createdAt)}
                </span>
              </div>
              <p className="whitespace-pre-wrap wrap-anywhere">{v.text}</p>
              {v.mine && (
                <Action
                  path={"/reviews/" + v.id}
                  after={r.refresh}
                  destructive
                  confirm="Withdraw your review? You cannot post a replacement."
                >
                  Withdraw
                </Action>
              )}
              {own && <Report kind="review" id={v.id} />}
            </CardContent>
          </Card>
        ))}
      </State>
      {r.pager}
    </section>
  )
}
export function PeerDetail({
  id,
  connected = false,
  changed,
}: {
  id: string
  connected?: boolean
  changed?: () => void
}) {
  const router = useRouter()
  const profile = useData<Profile>("/members/" + id + "/profile")
  const business = useData<Business>("/members/" + id + "/business-profile")
  const b = business.data
  const p = profile.data
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 border-t pt-4">
      <State {...profile}>
        {p && (
          <div className="grid gap-2 wrap-anywhere">
            <Person name={p.displayName} info={p.headline} />
            <p>{p.bio}</p>
            <p className="text-sm text-muted-foreground">
              {[p.city, p.state, p.countryCode].filter(Boolean).join(", ")}
            </p>
          </div>
        )}
      </State>
      {b && (
        <Card>
          <CardHeader>
            <CardTitle>{b.businessName}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm wrap-anywhere">
            <p>{b.industry}</p>
            <p>{b.description}</p>
            <p>
              {[b.website, b.contactEmail, b.contactPhone]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </CardContent>
        </Card>
      )}
      {p && <Reviews subject={id} connected={connected} />}
      <div>
        <Action
          path={"/blocks/" + id}
          method="PUT"
          confirm="Block this member? Connections and follows will be removed."
          destructive
          after={changed ?? (() => router.replace("/member/explore"))}
          success="Member blocked"
        >
          Block member
        </Action>
      </div>
    </div>
  )
}
function People({ path }: { path: string }) {
  const r = useList<Peer>(path)
  const [open, toggle] = useState("")
  return (
    <>
      <State
        {...r}
        empty={r.data?.items.length ? undefined : "No members here yet."}
      >
        {r.data?.items.map((p) => (
          <Card key={p.userId}>
            <CardContent className="grid grid-cols-1 gap-4">
              <Person name={p.displayName} info={p.headline} />
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  onClick={() => toggle(open === p.userId ? "" : p.userId)}
                >
                  {open === p.userId ? "Close profile" : "View profile"}
                </Button>
                <Action
                  path={"/following/" + p.userId}
                  method={p.following ? "DELETE" : "PUT"}
                  after={r.refresh}
                >
                  {p.following ? "Unfollow" : "Follow"}
                </Action>
                {!p.connection ? (
                  <Action
                    path="/connections/requests"
                    method="POST"
                    body={{ targetUserId: p.userId }}
                    after={r.refresh}
                    success="Request sent"
                  >
                    Connect
                  </Action>
                ) : (
                  <Jump
                    href={
                      "/member/connections" +
                      (p.connection === "accepted"
                        ? ""
                        : "?tab=" + p.connection)
                    }
                  >
                    {p.connection === "accepted"
                      ? "Connected"
                      : p.connection === "incoming"
                        ? "Review request"
                        : "Request sent"}
                  </Jump>
                )}
              </div>
              {open === p.userId && (
                <PeerDetail
                  id={p.userId}
                  changed={r.refresh}
                  connected={p.connection === "accepted"}
                />
              )}
            </CardContent>
          </Card>
        ))}
      </State>
      {r.pager}
    </>
  )
}
export function Explore({ peer }: { peer?: string }) {
  const [query, search] = useState("")
  if (peer)
    return (
      <>
        <Jump href="/member/explore">Back to Explore</Jump>
        <PeerDetail id={peer} />
      </>
    )
  return (
    <>
      <Title title="Explore" description="Find members by display name." />
      <CheckedForm
        onSubmit={(e) => {
          e.preventDefault()
          search(String(new FormData(e.currentTarget).get("q")).trim())
        }}
        className="flex items-end gap-2"
      >
        <FieldGroup className="min-w-0 flex-1">
          <CheckedField name="q">
            <FieldLabel htmlFor="query" className="sr-only">
              Search members
            </FieldLabel>
            <Input
              id="query"
              name="q"
              type="search"
              maxLength={80}
              placeholder="Search by display name"
              onChange={(e) => {
                if (!e.target.value) search("")
              }}
            />
          </CheckedField>
        </FieldGroup>
        <Button type="submit">Search</Button>
      </CheckedForm>
      <People key={query} path={"/directory?q=" + encodeURIComponent(query)} />
    </>
  )
}
export function Followers() {
  const [tab, change] = useState("followers")
  return (
    <>
      <Title title="Followers" />
      <div className="flex flex-wrap gap-2">
        {["followers", "following"].map((t) => (
          <Button
            key={t}
            variant={tab === t ? "default" : "outline"}
            aria-pressed={tab === t}
            onClick={() => change(t)}
          >
            {t === "followers" ? "Followers" : "Following"}
          </Button>
        ))}
      </div>
      <People key={tab} path={"/" + tab} />
    </>
  )
}
function Relationship({
  row,
  tab,
  changed,
}: {
  row: Relation
  tab: string
  changed: () => void
}) {
  const peer = row.otherMemberId
  const { data } = useData<Profile>("/members/" + peer + "/profile")
  const [open, toggle] = useState(false)
  const path = "/connections/" + row.id
  return (
    <Card>
      <CardContent className="grid grid-cols-1 gap-4">
        <Person
          name={data?.displayName ?? "Member " + peer.slice(-6)}
          info={data?.headline || date(row.requestedAt)}
        />
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => toggle(!open)}>
            {open ? "Close" : "Details"}
          </Button>
          {tab === "incoming" ? (
            <>
              <Action method="POST" path={path + "/accept"} after={changed}>
                Accept
              </Action>
              <Action
                method="POST"
                path={path + "/reject"}
                after={changed}
                destructive
              >
                Decline
              </Action>
            </>
          ) : tab === "outgoing" ? (
            <Action path={path + "/request"} after={changed}>
              Cancel request
            </Action>
          ) : (
            <>
              <Jump href={"/member/messages?peer=" + peer}>Message</Jump>
              <Action
                path={path}
                confirm="Remove this connection?"
                after={changed}
                destructive
              >
                Remove
              </Action>
            </>
          )}
        </div>
        {open && (
          <PeerDetail
            id={peer}
            connected={tab === "connections"}
            changed={changed}
          />
        )}
      </CardContent>
    </Card>
  )
}
function Relations({ tab }: { tab: string }) {
  const r = useList<Relation>(
    tab === "connections"
      ? "/connections"
      : "/connections/requests?direction=" + tab,
    "cursor"
  )
  return (
    <>
      <State
        {...r}
        empty={
          r.data?.items.length
            ? undefined
            : tab === "connections"
              ? "No connections yet. Find people in Explore."
              : "No requests here."
        }
      >
        {r.data?.items.map((row) => (
          <Relationship key={row.id} row={row} tab={tab} changed={r.refresh} />
        ))}
      </State>
      {r.pager}
    </>
  )
}
export function ConnectionsPage({ initial }: { initial: string }) {
  const [tab, set] = useState(
    ["incoming", "outgoing"].includes(initial) ? initial : "connections"
  )
  return (
    <>
      <Title title="Connections" />
      <div className="flex flex-wrap gap-2">
        {[
          ["connections", "Connected"],
          ["incoming", "Received"],
          ["outgoing", "Sent"],
        ].map(([t, label]) => (
          <Button
            key={t}
            size="sm"
            variant={tab === t ? "default" : "outline"}
            aria-pressed={tab === t}
            onClick={() => set(t)}
          >
            {label}
          </Button>
        ))}
      </div>
      <Relations key={tab} tab={tab} />
      <Jump href="/member/explore">Find members</Jump>
    </>
  )
}
