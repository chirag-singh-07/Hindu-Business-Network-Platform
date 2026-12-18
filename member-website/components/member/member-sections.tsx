"use client";
import { CheckedForm, CheckedField } from "@/components/checked-form";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardTitle, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FieldGroup, FieldLabel } from "@/components/ui/field";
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
  type Plan,
} from "./shared";
import { Story, type Post } from "./story";

type Peer = {
  userId: string;
  displayName: string;
  headline?: string;
  following: boolean;
  connection: "incoming" | "outgoing" | "accepted" | null;
};
type Relation = { id: string; otherMemberId: string; requestedAt: string };
type Review = {
  id: string;
  rating: number;
  text: string;
  mine: boolean;
  staffAuthored: boolean;
  createdAt: string;
};
type Business = {
  businessName: string;
  industry: string;
  description: string;
  website: string;
  contactEmail?: string;
  contactPhone?: string;
  verificationStatus?: string;
};
export function Reviews({
  subject,
  own = false,
  connected = false,
}: {
  subject: string;
  own?: boolean;
  connected?: boolean;
}) {
  const path = "/reviews/" + subject;
  const r = useList<
    Review,
    Page<Review> & { average: number | null; count: number }
  >(path);
  const [open, set] = useState(false);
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
                });
                set(false);
                r.first();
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
  );
}
export function PeerDetail({
  id,
  connected = false,
  changed,
}: {
  id: string;
  connected?: boolean;
  changed?: () => void;
}) {
  const router = useRouter();
  const profile = useData<Profile>("/members/" + id + "/profile");
  const business = useData<Business>("/members/" + id + "/business-profile");
  const b = business.data;
  const p = profile.data;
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
            <CardTitle className="flex flex-wrap items-center gap-2">
              {b.businessName}
              {b.verificationStatus === "verified" && (
                <Badge variant="secondary">Business profile reviewed</Badge>
              )}
            </CardTitle>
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
        <Jump href={"/member/posts?author=" + id}>View posts</Jump>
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
  );
}
function People({ path }: { path: string }) {
  const r = useList<Peer>(path);
  const [open, toggle] = useState("");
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
  );
}
export function Explore({ peer }: { peer?: string }) {
  const [filters, setFilters] = useState({ q: "", city: "", state: "" });
  const [suggestions, setSuggestions] = useState(false);
  const access = useData<Plan>("/membership/me");
  if (peer)
    return (
      <>
        <Jump href="/member/explore">Back to Explore</Jump>
        <PeerDetail id={peer} />
      </>
    );
  return (
    <>
      <Title
        title="Explore"
        description="Find visible member profiles and discover new connections."
        refresh={access.refresh}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          variant={!suggestions ? "default" : "outline"}
          aria-pressed={!suggestions}
          onClick={() => setSuggestions(false)}
        >
          Directory
        </Button>
        <Button
          variant={suggestions ? "default" : "outline"}
          aria-pressed={suggestions}
          onClick={() => setSuggestions(true)}
        >
          Suggested
        </Button>
      </div>
      <CheckedForm
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          setFilters({
            q: String(data.get("q") ?? "").trim(),
            city: String(data.get("city") ?? "").trim(),
            state: String(data.get("state") ?? "").trim(),
          });
        }}
        className="grid grid-cols-1 gap-3 sm:grid-cols-2"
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
                if (!e.target.value) setFilters((f) => ({ ...f, q: "" }));
              }}
            />
          </CheckedField>
        </FieldGroup>
        {access.data?.entitlements.includes("directory.advanced_filters") && (
          <div className="grid grid-cols-1 gap-3 sm:col-span-2 sm:grid-cols-2">
            <FieldGroup>
              <CheckedField name="city">
                <FieldLabel htmlFor="member-city">City</FieldLabel>
                <Input
                  id="member-city"
                  name="city"
                  maxLength={80}
                  placeholder="Exact city"
                  defaultValue={filters.city}
                />
              </CheckedField>
            </FieldGroup>
            <FieldGroup>
              <CheckedField name="state">
                <FieldLabel htmlFor="member-state">State</FieldLabel>
                <Input
                  id="member-state"
                  name="state"
                  maxLength={80}
                  placeholder="Exact state or region"
                  defaultValue={filters.state}
                />
              </CheckedField>
            </FieldGroup>
          </div>
        )}
        <Button type="submit" className="sm:col-span-2">
          Search members
        </Button>
      </CheckedForm>
      <People
        key={JSON.stringify([filters, suggestions])}
        path={
          "/directory" +
          (suggestions ? "/suggestions" : "") +
          "?" +
          new URLSearchParams(
            Object.fromEntries(
              Object.entries(filters).filter(([, value]) => value),
            ),
          ).toString()
        }
      />
    </>
  );
}
export function Followers() {
  const [tab, change] = useState("followers");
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
  );
}
function Relationship({
  row,
  tab,
  changed,
}: {
  row: Relation;
  tab: string;
  changed: () => void;
}) {
  const peer = row.otherMemberId;
  const { data } = useData<Profile>("/members/" + peer + "/profile");
  const [open, toggle] = useState(false);
  const path = "/connections/" + row.id;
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
  );
}
function Relations({ tab }: { tab: string }) {
  const r = useList<Relation>(
    tab === "connections"
      ? "/connections"
      : "/connections/requests?direction=" + tab,
    "cursor",
  );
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
  );
}
export function ConnectionsPage({ initial }: { initial: string }) {
  const [tab, set] = useState(
    ["incoming", "outgoing"].includes(initial) ? initial : "connections",
  );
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
  );
}

export function SavedPostList({ me }: { me: string }) {
  const r = useList<Post>("/posts/saved", "cursor");
  return (
    <div className="grid gap-5">
      <Title
        title="Saved posts"
        description="Posts you saved are private to your account."
        refresh={r.first}
      />
      <State
        {...r}
        empty={
          r.data?.items.length ? undefined : "You have not saved any posts yet."
        }
      >
        {r.data?.items.map((post) => (
          <Story
            key={post.id}
            post={post}
            me={me}
            update={(patch) => {
              if (!patch || patch.saved === false) r.refresh();
            }}
          />
        ))}
      </State>
      {r.pager}
    </div>
  );
}
