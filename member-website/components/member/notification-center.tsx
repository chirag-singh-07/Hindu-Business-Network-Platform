"use client";
import { useState } from "react";
import { BellRing, BookOpenCheck, CalendarDays, CalendarX2, Crown, Handshake, MessageCircle, Smartphone, Star, UsersRound, type LucideIcon } from "lucide-react";
import { useToast } from "@/components/ui/toast-provider";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api, Action, State, Title, useData, useList, date } from "./shared";

type Preferences = {
  messages: boolean;
  connections: boolean;
  reviews: boolean;
  typing: boolean;
  presence: boolean;
};
type Alert = {
  id: string;
  kind: "connection" | "review" | "message" | "business-lead" | "event-cancelled" | "event-reminder" | "education-approved" | "education-rejected" | "membership-renewal-week" | "membership-renewal-day" | "membership-expired";
  title?: string;
  createdAt: string;
  seen: boolean;
};
type Device = { id: string; platform: string; expiresAt: string };
const alertIcons = {
  connection: UsersRound,
  review: Star,
  message: MessageCircle,
  "business-lead": Handshake,
  "event-cancelled": CalendarX2,
  "event-reminder": CalendarDays,
  "education-approved": BookOpenCheck,
  "education-rejected": BookOpenCheck,
  "membership-renewal-week": Crown,
  "membership-renewal-day": Crown,
  "membership-expired": Crown,
} satisfies Record<Alert["kind"], LucideIcon>;
function AlertKindIcon({ kind }: { kind: Alert["kind"] }) {
  const Icon = alertIcons[kind];
  return <Icon className="size-5" aria-hidden="true" />;
}
const labels: [keyof Preferences, string, string][] = [
  ["messages", "Messages", "New messages in eligible conversations"],
  ["connections", "Connection requests", "Requests to connect with you"],
  ["reviews", "Reviews", "Reviews written about your business"],
  ["typing", "Typing signals", "Show when you are typing in a chat"],
  ["presence", "Active status", "Show when you are active in a chat"],
];
export function NotificationCenter() {
  const prefs = useData<Preferences>("/notifications/preferences");
  const alerts = useList<Alert>("/notifications/inbox", "before", 30000);
  const devices = useData<{ items: Device[] }>("/notifications/devices");
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<Preferences>();
  const { toast } = useToast();
  const values = draft ?? prefs.data;
  async function save() {
    if (!values) return;
    setSaving(true);
    try {
      setDraft(
        await api<Preferences>("/notifications/preferences", "PUT", values),
      );
      prefs.refresh();
      toast({ title: "Notification preferences saved", variant: "success" });
    } catch (error) {
      toast({
        title: "Preferences could not be saved",
        description: error instanceof Error ? error.message : "Try again.",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  }
  const openAlert = (kind: Alert["kind"]) =>
    kind === "connection"
      ? "/member/connections?tab=incoming"
      : kind === "event-cancelled" || kind === "event-reminder"
        ? "/member/city-groups"
      : kind === "education-approved" || kind === "education-rejected"
        ? "/member/education"
      : kind.startsWith("membership-")
        ? "/member/membership"
      : kind === "business-lead"
        ? "/member/business-leads"
      : kind === "review"
        ? "/member/reviews"
        : "/member/messages";
  return (
    <div className="grid gap-5">
      <Title
        title="Notifications"
        description="Your activity inbox and member notification preferences."
        refresh={() => {
          prefs.refresh();
          alerts.first();
          devices.refresh();
        }}
      />
      <div className="member-glass flex items-center gap-4 rounded-[28px] p-5 sm:p-6">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-md shadow-primary/20"><BellRing className="size-5" /></span>
        <div className="min-w-0">
          <p className="font-semibold tracking-tight">Stay in the loop</p>
          <p className="text-sm text-muted-foreground">{alerts.loading ? "Checking recent activity…" : `${alerts.data?.items.filter((item) => !item.seen).length ?? 0} new updates in your current inbox page`}</p>
        </div>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Preferences</CardTitle>
          <CardDescription>
            Choose which updates and live chat signals are enabled.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <State {...prefs}>
            {values && (
              <>
                {labels.map(([key, label, detail]) => (
                  <label
                    key={key}
                    className="flex items-center justify-between gap-4 border-b pb-3 last:border-0"
                  >
                    <span>
                      <span className="block font-medium">{label}</span>
                      <span className="text-sm text-muted-foreground">
                        {detail}
                      </span>
                    </span>
                    <input
                      type="checkbox"
                      checked={values[key]}
                      onChange={(event) =>
                        setDraft({ ...values, [key]: event.target.checked })
                      }
                      aria-label={label}
                      className="size-5 accent-primary"
                    />
                  </label>
                ))}
                <Button disabled={saving || !draft} onClick={() => void save()}>
                  {saving ? "Saving…" : "Save preferences"}
                </Button>
              </>
            )}
          </State>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Activity inbox</CardTitle>
          <CardDescription>
            Requests, reviews, event changes, learning decisions and unread
            conversations. Private message text is not shown here.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          <State
            {...alerts}
            empty={
              alerts.data?.items.length ? undefined : "You’re all caught up."
            }
          >
            {alerts.data?.items.map((item) => (
              <div
                key={item.id}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3 transition-colors sm:p-4 ${item.seen ? "bg-card/60" : "border-primary/20 bg-accent/55"}`}
              >
                <a
                  href={openAlert(item.kind)}
                  className="flex min-h-12 min-w-0 flex-1 items-start gap-3 rounded-xl p-1 hover:text-primary"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-card text-primary shadow-sm"><AlertKindIcon kind={item.kind} /></span>
                  <span className="min-w-0">
                  <span className="font-medium capitalize">
                    {item.kind === "connection"
                      ? "Connection request"
                      : item.kind === "event-cancelled"
                        ? "Event cancelled"
                      : item.kind === "event-reminder"
                        ? "Event coming up"
                      : item.kind === "education-approved"
                        ? "Learning credits approved"
                      : item.kind === "education-rejected"
                        ? "Learning review changed"
                      : item.kind === "business-lead"
                        ? "New business lead"
                      : item.kind.startsWith("membership-")
                        ? "Membership update"
                      : item.kind === "message"
                        ? "New message"
                        : "New review"}
                  </span>
                  {item.title && <span className="block text-sm text-muted-foreground">{item.title}</span>}
                  <span className="block text-xs text-muted-foreground">
                    {date(item.createdAt)}
                    {item.seen ? " · Seen" : " · New"}
                  </span>
                  </span>
                </a>
                {!item.seen && (
                  <Action
                    path={"/notifications/seen/" + item.id}
                    method="PUT"
                    after={alerts.refresh}
                  >
                    Mark seen
                  </Action>
                )}
              </div>
            ))}
          </State>
          {alerts.pager}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Smartphone />
            Registered devices
          </CardTitle>
          <CardDescription>
            Push delivery is not enabled yet. Existing device registrations can
            be removed.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          <State
            {...devices}
            empty={
              devices.data?.items.length ? undefined : "No registered devices."
            }
          >
            {devices.data?.items.map((device) => (
              <div
                key={device.id}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <Badge variant="secondary">{device.platform}</Badge>
                  <p className="text-xs text-muted-foreground">
                    Registration expires {date(device.expiresAt)}
                  </p>
                </div>
                <Action
                  path={"/notifications/devices/" + device.id}
                  after={devices.refresh}
                  success="Device removed"
                >
                  Remove
                </Action>
              </div>
            ))}
          </State>
        </CardContent>
      </Card>
    </div>
  );
}
