"use client";
import { useState } from "react";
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
import { api, Action, State, Title, useList, date, type Page } from "./shared";

type Draft = { id: string; title: string; copy: string; url: string };
type Campaign = {
  id: string;
  draftId: string;
  title: string;
  copy: string;
  url: string;
  startsAt: string;
  endsAt: string;
  status: string;
  reason?: string;
  served: number;
  impressions: number;
  clicks: number;
};
type PageData<T> = Page<T> & { total?: number };
export function AdCampaigns() {
  const drafts = useList<Draft>("/ads/drafts");
  const campaigns = useList<Campaign, PageData<Campaign>>("/ads/campaigns");
  const { toast } = useToast();
  const [draftId, selectDraft] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit() {
    if (!draftId || !start || !end) {
      toast({ title: "Choose a draft and campaign dates", variant: "error" });
      return;
    }
    const startsAt = new Date(start),
      endsAt = new Date(end);
    if (
      Number.isNaN(+startsAt) ||
      Number.isNaN(+endsAt) ||
      +startsAt < Date.now() - 300_000 ||
      +startsAt > Date.now() + 30 * 86_400_000 ||
      +endsAt <= +startsAt ||
      +endsAt - +startsAt > 7 * 86_400_000
    ) {
      toast({
        title: "Check your schedule",
        description: "Start within 30 days and schedule no more than 7 days.",
        variant: "error",
      });
      return;
    }
    setBusy(true);
    try {
      await api("/ads/campaigns", "POST", {
        draftId,
        clientId: crypto.randomUUID(),
        startsAt: startsAt.toISOString(),
        endsAt: endsAt.toISOString(),
      });
      toast({
        title: "Campaign sent for approval",
        description: "This free pilot placement will not run until approved.",
        variant: "success",
      });
      selectDraft("");
      setStart("");
      setEnd("");
      campaigns.first();
    } catch (error) {
      toast({
        title: "Campaign could not be submitted",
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
        title="Sponsored campaigns"
        description="Submit a saved draft to the free pilot for super-admin review."
        refresh={() => {
          drafts.first();
          campaigns.first();
        }}
      />
      <Card>
        <CardHeader>
          <CardTitle>Request a placement</CardTitle>
          <CardDescription>
            Campaigns run for up to 7 days, start within the next 30 days, and
            require approval. One campaign can be open at a time.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <State
            {...drafts}
            empty={
              drafts.data?.items.length
                ? undefined
                : "Create an ad draft before requesting a placement."
            }
          >
            {drafts.data?.items.length ? (
              <div className="grid gap-3">
                <label className="grid gap-2 text-sm font-medium">
                  Ad draft
                  <select
                    className="min-h-11 rounded-xl border bg-background px-3"
                    value={draftId}
                    onChange={(e) => selectDraft(e.target.value)}
                  >
                    <option value="">Choose a saved draft</option>
                    {drafts.data.items.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.title}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-2 text-sm font-medium">
                    Starts (your local time)
                    <input
                      type="datetime-local"
                      className="min-h-11 rounded-xl border bg-background px-3"
                      value={start}
                      onChange={(e) => setStart(e.target.value)}
                    />
                  </label>
                  <label className="grid gap-2 text-sm font-medium">
                    Ends (your local time)
                    <input
                      type="datetime-local"
                      className="min-h-11 rounded-xl border bg-background px-3"
                      value={end}
                      onChange={(e) => setEnd(e.target.value)}
                    />
                  </label>
                </div>
                <Button disabled={busy} onClick={() => void submit()}>
                  {busy ? "Sending…" : "Request free pilot review"}
                </Button>
                <p className="text-xs text-muted-foreground">
                  A request is not a guarantee of delivery. No payment is taken.
                </p>
              </div>
            ) : null}
          </State>
          {drafts.pager}
        </CardContent>
      </Card>
      <div className="grid gap-3">
        <h2 className="text-lg font-semibold">Your campaigns</h2>
        <State
          {...campaigns}
          empty={
            campaigns.data?.items.length
              ? undefined
              : "No campaign requests yet."
          }
        >
          {campaigns.data?.items.map((c) => (
            <Card key={c.id}>
              <CardHeader>
                <CardTitle>{c.title}</CardTitle>
                <CardDescription>
                  {date(c.startsAt)} – {date(c.endsAt)}
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={c.status === "active" ? "default" : "secondary"}
                  >
                    {c.status}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {c.served} served · {c.impressions} views · {c.clicks}{" "}
                    clicks
                  </span>
                </div>
                {c.reason && (
                  <p className="text-sm text-muted-foreground">
                    Review note: {c.reason}
                  </p>
                )}
                {["pending", "scheduled", "active", "paused"].includes(
                  c.status,
                ) && (
                  <Action
                    path={"/ads/campaigns/" + c.id + "/cancel"}
                    method="POST"
                    after={campaigns.refresh}
                    confirm="Cancel this campaign?"
                    success="Campaign cancelled"
                  >
                    Cancel campaign
                  </Action>
                )}
              </CardContent>
            </Card>
          ))}
        </State>
        {campaigns.pager}
      </div>
    </div>
  );
}
