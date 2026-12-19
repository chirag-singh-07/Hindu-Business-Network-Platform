"use client";
import { Billing } from "./billing";
import { useState } from "react";
import { useToast } from "@/components/ui/toast-provider";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  api,
  Action,
  Editor,
  Title,
  Jump,
  State,
  useList,
  useData,
  date,
  type Profile,
  type Plan,
  type Spec,
} from "./shared";

type Business = { businessName: string; verificationStatus: string };
type Verification = { status: string; submittedAt?: string; reason?: string };
function BusinessVerification() {
  const r = useData<Verification>("/members/me/verification");
  return (
    <Card>
      <CardHeader>
        <CardTitle>Business profile review</CardTitle>
        <CardDescription>
          Request an HBN review of your public business profile. This does not
          verify legal identity or tax registration.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        <State {...r}>
          {r.data && (
            <>
              <Badge variant="secondary">
                {r.data.status.replaceAll("_", " ")}
              </Badge>
              {r.data.submittedAt && (
                <p className="text-sm text-muted-foreground">
                  Submitted {date(r.data.submittedAt)}
                </p>
              )}
              {r.data.reason && (
                <p className="rounded-lg bg-accent p-3 text-sm">
                  Review note: {r.data.reason}
                </p>
              )}
              {["not_submitted", "rejected"].includes(r.data.status) && (
                <Action
                  path="/members/me/verification"
                  method="POST"
                  after={r.refresh}
                  confirm="Submit your current business profile for staff review?"
                  success="Business profile submitted"
                >
                  Request profile review
                </Action>
              )}
            </>
          )}
        </State>
      </CardContent>
    </Card>
  );
}
function BusinessProfile() {
  const path = "/members/me/business-profile";
  const r = useData<Business | null>(path);
  const { toast } = useToast();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Business profile</CardTitle>
        <CardDescription>
          Your business can be listed to HBN members or made public only when
          you choose. Contact details have their own separate visibility
          setting. Account email, personal address and GSTIN are never shown on
          public listings.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <State {...r}>
          {r.data ? (
            <>
              <Badge variant="secondary">
                {r.data.verificationStatus.replaceAll("_", " ")}
              </Badge>
              <Editor
                values={r.data}
                fields={[
                  ["businessName", "Business name", 160],
                  ["industry", "Industry", 80],
                  ["category", "Category", 80, undefined, true],
                  ["description", "Description", 1500, "textarea", true],
                  ["addressLine1", "Address", 160],
                  ["city", "City", 80, undefined, true],
                  ["state", "State", 80, undefined, true],
                  ["countryCode", "Country code", 2, undefined, true],
                  ["postalCode", "Postal code", 20],
                  ["contactEmail", "Business email", 254, "email"],
                  ["contactPhone", "Business phone", 16, "tel"],
                  [
                    "visibility",
                    "Business listing audience",
                    0,
                    "businessVisibility",
                  ],
                  [
                    "contactVisibility",
                    "Business contact details visible to",
                    0,
                    "contactVisibility",
                  ],
                ]}
                submit="Save business"
                save={async (data) => {
                  await api(path, "PATCH", data);
                  r.refresh();
                  toast({ title: "Business updated", variant: "success" });
                }}
              />
              <BusinessVerification />
            </>
          ) : (
            <Jump href="/member/business-setup">Set up your business</Jump>
          )}
        </State>
      </CardContent>
    </Card>
  );
}
function Blocks() {
  const r = useList<{ userId: string }>("/blocks");
  return (
    <Card>
      <CardHeader>
        <CardTitle>Blocked accounts</CardTitle>
        <CardDescription>
          Unblocking does not restore a connection.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        <State {...r}>
          {!r.data?.items.length && (
            <p className="text-sm text-muted-foreground">
              No blocked accounts.
            </p>
          )}
          {r.data?.items.map((b) => (
            <div
              key={b.userId}
              className="flex flex-wrap items-center justify-between gap-3"
            >
              <span className="text-xs wrap-anywhere">{b.userId}</span>
              <Action path={"/blocks/" + b.userId} after={r.refresh}>
                Unblock
              </Action>
            </div>
          ))}
        </State>
        {r.pager}
      </CardContent>
    </Card>
  );
}
export function Account({
  profile,
}: {
  profile: ReturnType<typeof useData<Profile | null>>;
}) {
  const { toast } = useToast();
  const [tab, set] = useState("Personal");
  return (
    <>
      <Title title="My profile" />
      <div className="flex flex-wrap gap-2">
        {["Personal", "Business", "Security"].map((t) => (
          <Button
            key={t}
            size="sm"
            variant={tab === t ? "default" : "outline"}
            aria-pressed={tab === t}
            onClick={() => set(t)}
          >
            {t}
          </Button>
        ))}
      </div>
      {tab === "Personal" ? (
        <Card>
          <CardHeader>
            <CardTitle>Member information</CardTitle>
            <CardDescription>
              Your display name appears in Explore when your profile is visible
              to members.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <State {...profile}>
              <Editor
                values={profile.data ?? undefined}
                fields={[
                  ["fullName", "Full name", 100],
                  ["displayName", "Display name", 60],
                  ["headline", "Headline", 120, undefined, true],
                  ["bio", "About me", 1000, "textarea", true],
                  ["city", "City", 80, undefined, true],
                  ["state", "State", 80, undefined, true],
                  ["countryCode", "Country code", 2, undefined, true],
                  ["visibility", "Show profile to", 0, "visibility"],
                  ["locationVisibility", "Show location to", 0, "visibility"],
                ]}
                submit="Save profile"
                save={async (data) => {
                  await api(
                    "/members/me/profile",
                    profile.data ? "PATCH" : "POST",
                    data,
                  );
                  profile.refresh();
                  toast({ title: "Profile saved", variant: "success" });
                }}
              />
            </State>
          </CardContent>
        </Card>
      ) : tab === "Business" ? (
        <BusinessProfile />
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Change password</CardTitle>
              <CardDescription>
                After changing your password, sign in again.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Editor
                fields={[
                  ["currentPassword", "Current password", 128, "password"],
                  [
                    "newPassword",
                    "New password (12 to 128 characters)",
                    128,
                    "password",
                  ],
                  ["confirm", "Confirm password", 128, "password"],
                ]}
                submit="Change password"
                save={async ({ currentPassword, newPassword, confirm }) => {
                  if (newPassword !== confirm)
                    throw Error("Passwords must match.");
                  await api("/auth/password/change", "POST", {
                    currentPassword,
                    newPassword,
                  });
                  window.location.replace("/login");
                }}
              />
            </CardContent>
          </Card>
          <Blocks />
        </>
      )}
    </>
  );
}
type Catalog = {
  code: string;
  displayName: string;
  version: number;
  entitlements: string[];
  priceAmountMinor: number;
  currencyCode: string | null;
  billingInterval: string | null;
};
const features: Record<string, string> = {
  "chat.send": "Direct messages",
  "contact.view.premium": "Premium contact access",
  "directory.advanced_filters": "Advanced directory filters",
};
export function Membership() {
  const r = useData<Plan>("/membership/me");
  const plans = useData<Catalog[]>("/membership/plans");
  return (
    <>
      <Title
        title="Membership"
        refresh={() => {
          r.refresh();
          plans.refresh();
        }}
      />
      <State {...r}>
        {r.data && (
          <Card>
            <CardHeader>
              <CardTitle>Current plan</CardTitle>
              <CardDescription>
                {r.data.planCode} ·{" "}
                {r.data.subscriptionStatus === "none"
                  ? "No subscription"
                  : r.data.subscriptionStatus.replaceAll("_", " ")}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3">
              <div>
                <Badge>{r.data.tier}</Badge>
              </div>
              {r.data.currentPeriodEnd && (
                <p>Period ends {date(r.data.currentPeriodEnd)}</p>
              )}
              {r.data.entitlements.map((e) => (
                <p key={e}>{features[e] ?? e}</p>
              ))}
              {!r.data.entitlements.length && (
                <p className="text-sm text-muted-foreground">
                  No premium features active.
                </p>
              )}
            </CardContent>
          </Card>
        )}
      </State>
      <Billing onPaid={r.refresh} />
      <h2 className="text-xl font-semibold">Community plans</h2>
      <State {...plans}>
        {plans.data?.map((p) => (
          <Card key={p.code + p.version}>
            <CardHeader>
              <CardTitle>{p.displayName}</CardTitle>
              <CardDescription>
                {p.currencyCode
                  ? new Intl.NumberFormat(undefined, {
                      style: "currency",
                      currency: p.currencyCode,
                    }).format(p.priceAmountMinor / 100)
                  : "Free"}{" "}
                {p.billingInterval}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm">
                {p.entitlements.map((e) => features[e] ?? e).join(" · ") ||
                  "Community feed, profiles and connections"}
              </p>
            </CardContent>
          </Card>
        ))}
      </State>
    </>
  );
}
type Draft = {
  id: string;
  title: string;
  copy: string;
  url: string;
  updatedAt: string;
};
const draftFields: Spec[] = [
  ["title", "Title", 100],
  ["copy", "Advertisement copy", 500, "textarea"],
  ["url", "Destination URL (HTTPS)", 2048, "url"],
];
export function Drafts() {
  const path = "/ads/drafts";
  const r = useList<Draft>(path);
  const [edit, set] = useState("");
  const { toast } = useToast();
  function form(d?: Draft) {
    return (
      <Editor
        key={d?.id ?? "new"}
        values={d}
        fields={draftFields}
        submit="Save draft"
        save={async (data) => {
          await api(d ? path + "/" + d.id : path, d ? "PUT" : "POST", data);
          set("");
          if (d) r.refresh();
          else r.first();
          toast({ title: "Draft saved", variant: "success" });
        }}
      />
    );
  }
  return (
    <>
      <Title
        title="Ad drafts"
        description="Private drafts are visible only to you."
        refresh={r.refresh}
      />
      <div>
        <Button onClick={() => set(edit === "new" ? "" : "new")}>
          {edit === "new" ? "Cancel" : "New draft"}
        </Button>
      </div>
      {edit === "new" && (
        <Card>
          <CardContent>{form()}</CardContent>
        </Card>
      )}
      <State
        {...r}
        empty={r.data?.items.length ? undefined : "No drafts saved yet."}
      >
        {r.data?.items.map((d) => (
          <Card key={d.id}>
            <CardHeader>
              <CardTitle className="wrap-anywhere">{d.title}</CardTitle>
              <CardDescription>{date(d.updatedAt)}</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4">
              {edit === d.id ? (
                form(d)
              ) : (
                <>
                  <p className="whitespace-pre-wrap wrap-anywhere">{d.copy}</p>
                  <p className="text-sm text-muted-foreground wrap-anywhere">
                    {d.url}
                  </p>
                </>
              )}
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => set(edit === d.id ? "" : d.id)}
                >
                  {edit === d.id ? "Cancel" : "Edit"}
                </Button>
                <Action
                  path={path + "/" + d.id}
                  after={r.refresh}
                  destructive
                  confirm="Delete this draft?"
                >
                  Delete
                </Action>
              </div>
            </CardContent>
          </Card>
        ))}
      </State>
      {r.pager}
    </>
  );
}
