"use client"

import Link from "next/link"
import { useState } from "react"
import {
  ActivityIcon,
  ArrowDownToLineIcon,
  ArrowRightIcon,
  BadgeCheckIcon,
  BriefcaseBusinessIcon,
  Building2Icon,
  ChartNoAxesColumnIncreasingIcon,
  CircleHelpIcon,
  FileClockIcon,
  FileLock2Icon,
  FlagIcon,
  KeyRoundIcon,
  LockKeyholeIcon,
  MegaphoneIcon,
  SearchIcon,
  Settings2Icon,
  ShieldCheckIcon,
  UsersRoundIcon,
  type LucideIcon,
} from "lucide-react"
import type { AdminUser } from "@/lib/admin-auth"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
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
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useAdminAuth } from "@/components/admin-auth-provider"

type PreviewPage = {
  title: string
  eyebrow: string
  description: string
  icon: LucideIcon
  availability: string
  reason: string
}

const pageInfo: Record<string, PreviewPage> = {
  members: {
    title: "Members",
    eyebrow: "Community",
    description: "Find member accounts and review their account status.",
    icon: UsersRoundIcon,
    availability: "Member directory is not connected",
    reason:
      "The current API does not expose an admin-scoped member directory or member-management actions.",
  },
  businesses: {
    title: "Businesses",
    eyebrow: "Community",
    description: "Review business profiles and directory quality.",
    icon: Building2Icon,
    availability: "Business directory is not connected",
    reason:
      "Business profiles are currently private to their owner and visibility-filtered peer routes; staff directory access has not been implemented.",
  },
  verification: {
    title: "Verification",
    eyebrow: "Trust & safety",
    description: "A focused queue for future business verification reviews.",
    icon: BadgeCheckIcon,
    availability: "Verification review is not available yet",
    reason:
      "Verification evidence storage, reviewer permissions, and decision policy need approval before submissions or review actions can be enabled.",
  },
  reports: {
    title: "Content reports",
    eyebrow: "Trust & safety",
    description: "A workspace for community reports and moderation cases.",
    icon: FlagIcon,
    availability: "Moderation queue is not connected",
    reason:
      "The platform does not yet have report intake, case assignment, or audited moderation endpoints. Private message content is not exposed here.",
  },
  membership: {
    title: "Membership",
    eyebrow: "Platform",
    description: "Review membership tiers and subscription operations.",
    icon: ShieldCheckIcon,
    availability: "Membership administration is read-only",
    reason:
      "The member-facing plan catalog and effective tier are read models. Pricing, billing, refunds, and subscription changes need approved commercial policy and admin APIs.",
  },
  advertising: {
    title: "Advertising",
    eyebrow: "Platform",
    description: "Prepare campaign review and performance operations.",
    icon: MegaphoneIcon,
    availability: "Advertising is not connected",
    reason:
      "Campaign inventory, pricing, targeting, approvals, and reconciliation are still planned and have no admin data source.",
  },
  reputation: {
    title: "Reputation & badges",
    eyebrow: "Platform",
    description: "Review reputation rules and community recognition.",
    icon: ActivityIcon,
    availability: "Reputation administration is not connected",
    reason:
      "Scoring methodology, badge criteria, appeals, abuse controls, and an admin audit trail need approval before they can be managed here.",
  },
  admins: {
    title: "Admin team",
    eyebrow: "Administration",
    description: "Staff identities and access for the operations team.",
    icon: UsersRoundIcon,
    availability: "Staff management is not available yet",
    reason:
      "There is no admin list, permission map, invitation flow, or role-change API. This screen shows your verified identity only.",
  },
  activity: {
    title: "Activity log",
    eyebrow: "Administration",
    description: "An auditable record of changes made by staff.",
    icon: FileClockIcon,
    availability: "Audit log is not connected",
    reason:
      "Admin action logging and query APIs have not been implemented, so there are no activity records to display.",
  },
  "privacy-requests": {
    title: "Privacy requests",
    eyebrow: "Administration",
    description: "A queue for account access, export, or deletion requests.",
    icon: FileLock2Icon,
    availability: "Privacy request workflow is not connected",
    reason:
      "The intake, identity checks, retention policy, and fulfillment audit trail need to be implemented before requests can be handled here.",
  },
  notifications: {
    title: "Notification templates",
    eyebrow: "Administration",
    description: "Manage notification copy and delivery preferences.",
    icon: ActivityIcon,
    availability: "Notification templates are not connected",
    reason:
      "Template storage, delivery channels, consent/preferences, and preview/send audit controls have not been implemented.",
  },
}

const sectionHref: Record<string, string> = {
  members: "/members",
  businesses: "/businesses",
  verification: "/verification",
  reports: "/reports",
  membership: "/membership",
  advertising: "/advertising",
  reputation: "/reputation",
  admins: "/admins",
  activity: "/activity",
  "privacy-requests": "/privacy-requests",
  notifications: "/notifications",
}

export function AdminPageContent({
  pathname,
  admin,
}: {
  pathname: string
  admin: AdminUser
}) {
  const [search, setSearch] = useState("")
  const [recordFilter, setRecordFilter] = useState("all")
  const [period, setPeriod] = useState("30d")
  const section = pathname.split("/").filter(Boolean)[0] ?? "overview"

  if (section === "settings") return <SettingsPage admin={admin} />
  if (section === "overview")
    return <OverviewPage period={period} onPeriodChange={setPeriod} />

  const page = pageInfo[section]
  if (!page) return <NotFoundPage />
  const Icon = page.icon
  const detailId = pathname.split("/").filter(Boolean)[1]
  // Records intentionally remain empty until an authorized admin endpoint is available.
  const filteredCount = 0

  if (detailId) return <DetailUnavailable page={page} id={detailId} />

  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        eyebrow={page.eyebrow}
        title={page.title}
        description={page.description}
        icon={Icon}
      />
      <PreviewNotice />
      {section === "admins" ? <CurrentAdminCard admin={admin} /> : null}
      {section === "membership" ? <MembershipReadiness /> : null}
      {section === "verification" || section === "reports" ? (
        <SafetyBoundary section={section} />
      ) : null}
      {section === "advertising" ? <AdvertisingReadiness /> : null}
      <Card className="shadow-none">
        <CardHeader className="gap-4 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-sm">
              {section === "reports"
                ? "Case queue"
                : section === "verification"
                  ? "Review queue"
                  : `${page.title} directory`}
            </CardTitle>
            <CardDescription className="mt-1 text-xs">
              Filters are ready; records will appear when the scoped API is
              available.
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" disabled>
            <ArrowDownToLineIcon data-icon="inline-start" />
            Export
          </Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <InputGroup className="h-10 w-full sm:max-w-xs">
              <InputGroupAddon>
                <SearchIcon />
              </InputGroupAddon>
              <InputGroupInput
                aria-label={`Search ${page.title.toLowerCase()}`}
                placeholder={`Search ${page.title.toLowerCase()}…`}
                value={search}
                onChange={(event) => setSearch(event.currentTarget.value)}
                className="h-10"
              />
            </InputGroup>
            <ToggleGroup
              className="w-full sm:w-auto"
              aria-label="Filter records by status"
              value={[recordFilter]}
              onValueChange={(values) =>
                values[0] && setRecordFilter(values[0])
              }
            >
              <ToggleGroupItem
                className="min-w-0 flex-1 sm:flex-none"
                value="all"
              >
                All
              </ToggleGroupItem>
              <ToggleGroupItem
                className="min-w-0 flex-1 sm:flex-none"
                value="active"
              >
                Active
              </ToggleGroupItem>
              <ToggleGroupItem
                className="min-w-0 flex-1 sm:flex-none"
                value="pending"
              >
                Pending
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
          <div className="rounded-xl border bg-muted/20">
            <div className="flex min-h-56 flex-col items-center justify-center px-5 py-9 text-center">
              <div className="mb-3 flex size-10 items-center justify-center rounded-full bg-background text-muted-foreground ring-1 ring-border">
                <Icon className="size-[18px]" strokeWidth={1.8} />
              </div>
              <p className="text-sm font-medium">
                {search
                  ? `No ${page.title.toLowerCase()} match “${search}”`
                  : page.availability}
              </p>
              <p className="mt-1.5 max-w-lg text-xs leading-relaxed text-muted-foreground">
                {search
                  ? `There are no connected records to filter in this workspace. ${filteredCount} results.`
                  : page.reason}
              </p>
              {search ? (
                <Button
                  size="sm"
                  variant="ghost"
                  className="mt-3"
                  onClick={() => setSearch("")}
                >
                  Clear search
                </Button>
              ) : null}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function PageHeading({
  eyebrow,
  title,
  description,
  icon: Icon,
}: {
  eyebrow: string
  title: string
  description: string
  icon: PreviewPage["icon"]
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          {eyebrow}
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-[-0.045em] sm:mt-1.5 sm:text-4xl">
          {title}
          <span className="text-primary">.</span>
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border bg-primary/5 text-primary sm:size-12">
        <Icon className="size-5" strokeWidth={1.8} />
      </div>
    </div>
  )
}

function PreviewNotice() {
  return (
    <Alert>
      <CircleHelpIcon />
      <div>
        <AlertTitle>Preview interface</AlertTitle>
        <AlertDescription>
          Records, numbers, and admin actions are not connected to live platform
          data. Nothing on this page changes a member or account.
        </AlertDescription>
      </div>
    </Alert>
  )
}

function OverviewPage({
  period,
  onPeriodChange,
}: {
  period: string
  onPeriodChange: (value: string) => void
}) {
  const items = [
    {
      label: "Members",
      note: "Directory not connected",
      icon: UsersRoundIcon,
      href: "/members",
    },
    {
      label: "Businesses",
      note: "Directory not connected",
      icon: BriefcaseBusinessIcon,
      href: "/businesses",
    },
    {
      label: "Verification queue",
      note: "Review policy pending",
      icon: BadgeCheckIcon,
      href: "/verification",
    },
    {
      label: "Content reports",
      note: "Case API not connected",
      icon: FlagIcon,
      href: "/reports",
    },
  ]
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-muted-foreground">
            HBN operations
          </p>
          <h1 className="mt-1.5 text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">
            Overview<span className="text-primary">.</span>
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Your administrative workspace at a glance.
          </p>
        </div>
        <Badge variant="outline" className="w-fit gap-1.5 font-normal">
          <ActivityIcon />
          Authentication active
        </Badge>
      </div>
      <PreviewNotice />
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
        {items.map(({ label, note, icon: Icon, href }) => (
          <Link key={href} href={href} className="group">
            <Card className="h-full shadow-none transition-[border-color,transform,box-shadow] duration-200 group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-sm">
              <CardContent className="p-3 sm:p-4">
                <div className="flex min-h-10 items-start justify-between gap-1">
                  <span className="text-[11px] leading-snug font-medium text-muted-foreground sm:text-xs">
                    {label}
                  </span>
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/8 text-primary">
                    <Icon className="size-4" />
                  </span>
                </div>
                <p className="mt-2 text-2xl font-semibold tracking-tight text-muted-foreground/60 sm:mt-3">
                  —
                </p>
                <p className="mt-1 text-[10px] leading-snug text-muted-foreground">
                  {note}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.8fr)]">
        <Card className="shadow-none">
          <CardHeader className="flex-col items-stretch gap-3 border-b pb-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <CardTitle className="text-sm">Platform activity</CardTitle>
              <CardDescription className="mt-1 text-xs">
                Activity data appears here when the audit service is connected.
              </CardDescription>
            </div>
            <ToggleGroup
              className="w-full sm:w-auto"
              aria-label="Activity period"
              value={[period]}
              onValueChange={(values) => values[0] && onPeriodChange(values[0])}
            >
              <ToggleGroupItem
                className="min-w-0 flex-1 sm:flex-none"
                value="7d"
              >
                7 days
              </ToggleGroupItem>
              <ToggleGroupItem
                className="min-w-0 flex-1 sm:flex-none"
                value="30d"
              >
                30 days
              </ToggleGroupItem>
              <ToggleGroupItem
                className="min-w-0 flex-1 sm:flex-none"
                value="90d"
              >
                90 days
              </ToggleGroupItem>
            </ToggleGroup>
          </CardHeader>
          <CardContent className="flex min-h-60 flex-col items-center justify-center px-5 py-9 text-center">
            <div className="mb-3 flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ChartNoAxesColumnIncreasingIcon className="size-[18px]" />
            </div>
            <p className="text-xs font-medium">
              No activity for the selected{" "}
              {period === "7d"
                ? "7 days"
                : period === "90d"
                  ? "90 days"
                  : "30 days"}
            </p>
            <p className="mt-1 max-w-sm text-[11px] leading-relaxed text-muted-foreground">
              Audit events are not yet being collected. The period filter is
              ready for the connected data source.
            </p>
          </CardContent>
        </Card>
        <Card className="shadow-none">
          <CardHeader className="border-b pb-4">
            <CardTitle className="text-sm">Quick access</CardTitle>
            <CardDescription className="text-xs">
              Common admin workspaces
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-1 p-2">
            {items.map(({ label, note, icon: Icon, href }) => (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-3 rounded-lg px-3 py-3 transition-colors hover:bg-muted"
              >
                <span className="flex size-8 items-center justify-center rounded-lg border bg-background text-muted-foreground">
                  <Icon />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-medium">{label}</span>
                  <span className="mt-0.5 block text-[10px] text-muted-foreground">
                    {note}
                  </span>
                </span>
                <ArrowRightIcon className="size-4 text-muted-foreground" />
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <ReadinessCard
          title="Authentication"
          status="Connected"
          description="Admin session and identity checks use the existing secured auth routes."
          icon={LockKeyholeIcon}
          connected
        />
        <ReadinessCard
          title="Member operations"
          status="Not connected"
          description="No admin-scoped member or business directory endpoint is available."
          icon={UsersRoundIcon}
        />
        <ReadinessCard
          title="Audit & moderation"
          status="Not connected"
          description="Audit events, case queues, and reviewer permissions are not implemented."
          icon={FileClockIcon}
        />
      </div>
    </div>
  )
}

function ReadinessCard({
  title,
  status,
  description,
  icon: Icon,
  connected = false,
}: {
  title: string
  status: string
  description: string
  icon: PreviewPage["icon"]
  connected?: boolean
}) {
  return (
    <Card className="shadow-none">
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <span className="flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <Icon />
          </span>
          <Badge variant={connected ? "secondary" : "outline"}>{status}</Badge>
        </div>
        <p className="mt-4 text-xs font-medium">{title}</p>
        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
          {description}
        </p>
      </CardContent>
    </Card>
  )
}

function CurrentAdminCard({ admin }: { admin: AdminUser }) {
  return (
    <Card className="shadow-none">
      <CardHeader>
        <CardTitle className="text-sm">Your staff identity</CardTitle>
        <CardDescription className="text-xs">
          Verified by the authentication API for this session.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-3">
        <Avatar size="lg">
          <AvatarFallback>
            {admin.email.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{admin.email}</p>
          <p className="mt-1 text-xs text-muted-foreground capitalize">
            {admin.role.replaceAll("_", " ")}
          </p>
        </div>
        <Badge variant="secondary">Active session</Badge>
      </CardContent>
    </Card>
  )
}

function MembershipReadiness() {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <ReadinessCard
        title="Plan catalog"
        status="Member read-only API"
        description="The public plan catalog can be connected to a read-only view."
        icon={ShieldCheckIcon}
      />
      <ReadinessCard
        title="Subscription status"
        status="Member-scoped API"
        description="Effective membership is available to each signed-in member, not an admin directory."
        icon={UsersRoundIcon}
      />
      <ReadinessCard
        title="Billing actions"
        status="Unavailable"
        description="No payment provider, price, refund, or cancellation policy is approved."
        icon={LockKeyholeIcon}
      />
    </div>
  )
}

function SafetyBoundary({ section }: { section: string }) {
  return (
    <Alert>
      <LockKeyholeIcon />
      <div>
        <AlertTitle>Review safeguards</AlertTitle>
        <AlertDescription>
          {section === "verification"
            ? "Evidence storage, reviewer scope, appeal handling, and an audit trail must be approved before staff can review submissions."
            : "Reports need an authorized case workflow and action audit. Private messages are never included in this preview."}
        </AlertDescription>
      </div>
    </Alert>
  )
}

function AdvertisingReadiness() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <ReadinessCard
        title="Campaign review"
        status="Not connected"
        description="Campaign submission and decision endpoints are not available."
        icon={MegaphoneIcon}
      />
      <ReadinessCard
        title="Performance & billing"
        status="Policy pending"
        description="Inventory, pricing, disclosure, attribution, and reconciliation rules remain open."
        icon={ChartNoAxesColumnIncreasingIcon}
      />
    </div>
  )
}

function SettingsPage({ admin }: { admin: AdminUser }) {
  const { refreshSession, busy } = useAdminAuth()
  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        eyebrow="Administration"
        title="Settings"
        description="Account security and preferences for your admin session."
        icon={Settings2Icon}
      />
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle className="text-sm">Account security</CardTitle>
          <CardDescription className="text-xs">
            Staff identity and session controls.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-muted/20 p-4">
            <Avatar>
              <AvatarFallback>
                {admin.email.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{admin.email}</p>
              <p className="mt-1 text-xs text-muted-foreground capitalize">
                {admin.role.replaceAll("_", " ")}
              </p>
            </div>
            <Badge variant="secondary">Verified</Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => void refreshSession()}
              disabled={busy}
            >
              <ShieldCheckIcon data-icon="inline-start" />
              {busy ? "Checking…" : "Refresh session"}
            </Button>
            <Button
              variant="outline"
              render={<Link href="/change-password" />}
              nativeButton={false}
            >
              <KeyRoundIcon data-icon="inline-start" />
              Change password
            </Button>
          </div>
        </CardContent>
      </Card>
      <Alert>
        <CircleHelpIcon />
        <div>
          <AlertTitle>
            More settings will appear as controls are implemented
          </AlertTitle>
          <AlertDescription>
            Admin roles, permissions, notification preferences, and audit
            retention cannot be changed from this screen.
          </AlertDescription>
        </div>
      </Alert>
    </div>
  )
}

function DetailUnavailable({ page, id }: { page: PreviewPage; id: string }) {
  const Icon = page.icon
  const section =
    Object.entries(pageInfo).find(([, value]) => value === page)?.[0] ??
    "members"
  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        eyebrow={page.eyebrow}
        title={page.title}
        description={`Record ${id}`}
        icon={Icon}
      />
      <PreviewNotice />
      <Card className="shadow-none">
        <CardContent className="flex min-h-60 flex-col items-center justify-center p-7 text-center">
          <div className="mb-3 flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Icon />
          </div>
          <p className="text-sm font-medium">This record cannot be loaded</p>
          <p className="mt-1.5 max-w-lg text-xs leading-relaxed text-muted-foreground">
            {page.reason} Record IDs in this interface are route placeholders;
            no member or business data is returned.
          </p>
          <Button
            className="mt-4"
            variant="outline"
            render={<Link href={sectionHref[section]} />}
            nativeButton={false}
          >
            Back to {page.title.toLowerCase()}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-lg flex-col items-center justify-center text-center">
      <div className="mb-4 flex size-11 items-center justify-center rounded-full bg-muted">
        <CircleHelpIcon />
      </div>
      <h1 className="text-xl font-semibold">Page not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        This admin workspace page does not exist.
      </p>
      <Button
        className="mt-4"
        variant="outline"
        render={<Link href="/" />}
        nativeButton={false}
      >
        Return to overview
      </Button>
    </div>
  )
}
