"use client";

import { useState } from "react";
import { Download, ShieldCheck, Trophy } from "lucide-react";
import { useToast } from "@/components/ui/toast-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { memberApiFetch } from "@/lib/member-session";
import {
  api,
  Action,
  Editor,
  State,
  Title,
  useData,
  useList,
  date,
  type Page,
} from "./shared";
import { Story, type Post } from "./story";

type Stats = {
  posts: number;
  followers: number;
  following: number;
  points: number;
  badges: string[];
};
type LedgerItem = {
  id: string;
  delta: number;
  total: number;
  profile: number;
  verification: number;
  reviews: number;
  createdAt: string;
};
type Session = { id: string; current: boolean; expiresAt: string };
type Deletion = { pending: boolean; reason?: string; requestedAt?: string };

export function Reputation() {
  const stats = useData<Stats>("/members/me/stats");
  const history = useList<LedgerItem>("/members/me/reputation");
  return (
    <div className="grid gap-5">
      <Title
        title="Your impact"
        description="Your network activity, earned points and profile badges."
        refresh={() => {
          stats.refresh();
          history.first();
        }}
      />
      <State {...stats}>
        {stats.data && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(
              [
                ["Points", stats.data.points],
                ["Posts", stats.data.posts],
                ["Followers", stats.data.followers],
                ["Following", stats.data.following],
              ] as const
            ).map(([label, value]) => (
              <Card key={label}>
                <CardContent className="grid gap-1 p-4">
                  <span className="text-sm text-muted-foreground">{label}</span>
                  <strong className="text-2xl">{value}</strong>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </State>
      <Card>
        <CardHeader>
          <CardTitle>Badges</CardTitle>
          <CardDescription>
            Earned from your profile, reviews and active membership.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <State
            {...stats}
            empty={
              stats.data?.badges.length
                ? undefined
                : "Complete your profile and participate to earn badges."
            }
          >
            {stats.data?.badges.map((b) => (
              <Badge key={b} variant="secondary">
                <ShieldCheck />
                {b.replaceAll("_", " ")}
              </Badge>
            ))}
          </State>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Points history</CardTitle>
          <CardDescription>
            Your private history. Point rules are described in the member
            policies.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          <State
            {...history}
            empty={
              history.data?.items.length ? undefined : "No point changes yet."
            }
          >
            {history.data?.items.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b pb-3 text-sm last:border-0"
              >
                <div>
                  <p className="font-medium">
                    Profile {item.profile} · Review {item.reviews} · Business{" "}
                    {item.verification}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {date(item.createdAt)}
                  </p>
                </div>
                <Badge variant="secondary">
                  {item.delta > 0 ? "+" : ""}
                  {item.delta} · {item.total} total
                </Badge>
              </div>
            ))}
          </State>
          {history.pager}
        </CardContent>
      </Card>
    </div>
  );
}

type Leader = {
  userId: string;
  displayName: string;
  average: number;
  count: number;
  badges: string[];
};
export function Rankings() {
  const [period, setPeriod] = useState<"all" | "month">("all");
  const r = useData<{
    period: string;
    minimumReviews: number;
    items: Leader[];
  }>("/rankings?period=" + period + "&limit=50");
  return (
    <div className="grid gap-5">
      <Title
        title="Community recognition"
        description="Peer ratings from members with at least three retained reviews."
        refresh={r.refresh}
      />
      <div className="flex gap-2">
        {(
          [
            ["all", "All time"],
            ["month", "This month"],
          ] as const
        ).map(([key, label]) => (
          <Button
            key={key}
            size="sm"
            variant={period === key ? "default" : "outline"}
            aria-pressed={period === key}
            onClick={() => setPeriod(key)}
          >
            {label}
          </Button>
        ))}
      </div>
      <State
        {...r}
        empty={
          r.data?.items.length
            ? undefined
            : "Rankings will appear when members receive enough peer reviews."
        }
      >
        {r.data?.items.map((person, index) => (
          <Card key={person.userId}>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-full bg-accent font-semibold">
                  {index + 1}
                </span>
                <div>
                  <p className="font-semibold">{person.displayName}</p>
                  <p className="text-sm text-muted-foreground">
                    {person.count} reviews · {person.average.toFixed(1)} / 5
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                {person.badges.map((b) => (
                  <Badge variant="secondary" key={b}>
                    <Trophy />
                    {b.replaceAll("_", " ")}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </State>
    </div>
  );
}

export function MemberPosts({ author, me }: { author: string; me: string }) {
  const path = "/posts/author/" + (author || "me");
  const r = useList<Post, Page<Post> & { total?: number }>(path, "cursor");
  return (
    <div className="grid gap-5">
      <Title
        title={author === "me" || !author ? "My posts" : "Member posts"}
        description={
          r.data
            ? `${r.data.total ?? r.data.items.length} published posts`
            : "Published posts and conversations."
        }
        refresh={r.first}
      />
      <State
        {...r}
        empty={r.data?.items.length ? undefined : "No published posts yet."}
      >
        {r.data?.items.map((post) => (
          <Story key={post.id} post={post} me={me} update={() => r.refresh()} />
        ))}
      </State>
      {r.pager}
    </div>
  );
}

export function AccountSettings() {
  const sessions = useData<{ items: Session[]; more: boolean }>(
    "/auth/sessions",
  );
  const deletion = useData<Deletion>("/members/me/deletion-request");
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  async function download() {
    setBusy(true);
    try {
      const response = await memberApiFetch("/members/me/export");
      if (!response.ok)
        throw new Error("Your account data could not be downloaded.");
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = "hbn-member-data.json";
      link.click();
      URL.revokeObjectURL(url);
      toast({ title: "Your account export is ready", variant: "success" });
    } catch (error) {
      toast({
        title: "Export unavailable",
        description: error instanceof Error ? error.message : "Try again.",
        variant: "error",
      });
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="grid gap-5">
      <Title
        title="Account settings"
        description="Manage sessions, data and account requests."
        refresh={() => {
          sessions.refresh();
          deletion.refresh();
        }}
      />
      <Card>
        <CardHeader>
          <CardTitle>Active sessions</CardTitle>
          <CardDescription>
            End a sign-in you no longer use. The current session stays active.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          <State
            {...sessions}
            empty={
              sessions.data?.items.length
                ? undefined
                : "No active sessions found."
            }
          >
            {sessions.data?.items.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 border-b pb-3 last:border-0"
              >
                <div>
                  <p className="font-medium">
                    {item.current ? "This device" : "Signed-in device"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Expires {date(item.expiresAt)}
                  </p>
                </div>
                {!item.current && (
                  <Action
                    path={"/auth/sessions/" + item.id}
                    after={sessions.refresh}
                    success="Session ended"
                  >
                    End session
                  </Action>
                )}
              </div>
            ))}
            {sessions.data?.more && (
              <Action
                path="/auth/sessions/others"
                after={sessions.refresh}
                success="Other sessions ended"
              >
                End all other sessions
              </Action>
            )}
          </State>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Download your data</CardTitle>
          <CardDescription>
            Get a private JSON export of your registration and profile
            information. It excludes credentials, sessions, files and message
            history.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button disabled={busy} onClick={() => void download()}>
            <Download data-icon="inline-start" />
            {busy ? "Preparing…" : "Download account data"}
          </Button>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Request account deletion</CardTitle>
          <CardDescription>
            This sends a request for staff review; it does not instantly delete
            your account.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <State {...deletion}>
            {deletion.data?.pending ? (
              <>
                <Badge variant="secondary">Request pending</Badge>
                <p className="text-sm">
                  Submitted{" "}
                  {deletion.data.requestedAt
                    ? date(deletion.data.requestedAt)
                    : "for review"}
                </p>
                <Action
                  path="/members/me/deletion-request"
                  after={deletion.refresh}
                  success="Deletion request cancelled"
                >
                  Cancel request
                </Action>
              </>
            ) : (
              <Editor
                fields={[
                  [
                    "reason",
                    "Why would you like to close your account?",
                    500,
                    "textarea",
                  ],
                ]}
                submit="Request account deletion"
                save={async ({ reason }) => {
                  if (!reason.trim()) throw Error("Please add a reason.");
                  await api("/members/me/deletion-request", "PUT", { reason });
                  deletion.refresh();
                }}
              />
            )}
          </State>
        </CardContent>
      </Card>
    </div>
  );
}
