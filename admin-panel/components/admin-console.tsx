"use client"

import { useState } from "react"
import Link from "next/link"
import {
  ActivityIcon,
  ArrowDownRightIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  BriefcaseBusinessIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  CommandIcon,
  FileClockIcon,
  FingerprintIcon,
  FlagIcon,
  LayoutDashboardIcon,
  LockKeyholeIcon,
  LogOutIcon,
  MenuIcon,
  SearchIcon,
  ShieldCheckIcon,
  UsersRoundIcon,
  XIcon,
} from "lucide-react"
import { useAdminAuth } from "@/components/admin-auth-provider"
import { AdminMembersPage } from "@/components/admin-members-page"
import { BrandMark } from "@/components/brand-mark"
import { ModeToggle } from "@/components/mode-toggle"
import { cn } from "@/lib/utils"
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const sections = [
  { label: "Overview", icon: LayoutDashboardIcon, group: "Workspace" },
  { label: "Members", icon: UsersRoundIcon, group: "Workspace" },
  { label: "Verification", icon: FingerprintIcon, group: "Workspace" },
  { label: "Content review", icon: FlagIcon, group: "Workspace" },
  { label: "Businesses", icon: BriefcaseBusinessIcon, group: "Workspace" },
  { label: "Activity log", icon: FileClockIcon, group: "System" },
]

const metrics = [
  {
    label: "Total members",
    icon: UsersRoundIcon,
    note: "Member analytics not connected",
  },
  {
    label: "Pending verification",
    icon: FingerprintIcon,
    note: "Review queue not connected",
  },
  {
    label: "Open reports",
    icon: FlagIcon,
    note: "Moderation queue not connected",
  },
  {
    label: "Active businesses",
    icon: BriefcaseBusinessIcon,
    note: "Directory analytics not connected",
  },
]

export function AdminConsole() {
  const { admin, busy, refreshSession, signOut } = useAdminAuth()
  const [section, setSection] = useState("Overview")
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [sessionCheckMessage, setSessionCheckMessage] = useState("")

  if (!admin) return null

  const initials = admin.email.slice(0, 2).toUpperCase()
  const formattedRole = admin.role.replaceAll("_", " ")

  function selectSection(label: string) {
    setSection(label)
    setMobileNavOpen(false)
  }

  async function checkSession() {
    setSessionCheckMessage("")
    const isValid = await refreshSession()
    if (isValid) setSessionCheckMessage("Session verified.")
  }

  return (
    <div className="min-h-svh bg-muted/40 text-foreground lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside
        className={`${mobileNavOpen ? "fixed inset-0 z-40 flex" : "hidden"} border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col`}
      >
        {mobileNavOpen ? (
          <button
            className="absolute inset-0 bg-black/40 lg:hidden"
            aria-label="Close navigation"
            onClick={() => setMobileNavOpen(false)}
          />
        ) : null}
        <div className="relative flex h-full w-[min(292px,84vw)] flex-col bg-sidebar px-4 lg:w-full">
          <div className="flex h-[76px] items-center gap-3 px-2">
            <BrandMark size="sm" priority />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight">
                Hindu Business Network
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Operations console
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="ml-auto lg:hidden"
              aria-label="Close navigation"
              onClick={() => setMobileNavOpen(false)}
            >
              <XIcon />
            </Button>
          </div>

          <div className="px-2 pt-4 pb-5">
            <div
              aria-label="Workspace search unavailable"
              className="flex h-9 w-full items-center gap-2 rounded-lg border border-border bg-background px-3 text-xs text-muted-foreground/70"
            >
              <SearchIcon className="size-3.5" />
              <span className="flex-1">Search workspace</span>
              <span className="rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px]">
                Soon
              </span>
            </div>
          </div>

          <nav
            aria-label="Admin navigation"
            className="flex-1 space-y-6 overflow-y-auto px-2"
          >
            {["Workspace", "System"].map((group) => (
              <div key={group}>
                <p className="mb-2 px-2 text-[10px] font-semibold tracking-[0.15em] text-muted-foreground uppercase">
                  {group}
                </p>
                <div className="space-y-1">
                  {sections
                    .filter((item) => item.group === group)
                    .map(({ label, icon: Icon }) => (
                      <button
                        key={label}
                        aria-current={section === label ? "page" : undefined}
                        onClick={() => selectSection(label)}
                        className={cn(
                          "flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition-colors",
                          section === label
                            ? "bg-primary/10 font-medium text-primary"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        )}
                      >
                        <Icon className="size-4" strokeWidth={1.8} />
                        {label}
                        {label === "Verification" ||
                        label === "Content review" ? (
                          <span
                            className="ml-auto size-1.5 rounded-full bg-brand-saffron"
                            aria-label="Not connected"
                          />
                        ) : null}
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </nav>

          <div className="m-2 mb-3 rounded-xl border border-border bg-background p-3.5">
            <div className="flex items-center gap-2 text-xs font-medium">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500/50 motion-reduce:animate-none" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-600" />
              </span>
              Admin access active
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
              Your staff identity is verified for this session.
            </p>
            <Button
              variant="ghost"
              size="sm"
              className="mt-2 h-7 px-0 text-xs text-muted-foreground hover:bg-transparent hover:text-foreground"
              onClick={() => void checkSession()}
              disabled={busy}
            >
              <ShieldCheckIcon data-icon="inline-start" />
              {busy ? "Checking…" : "Check session"}{" "}
              <ArrowRightIcon data-icon="inline-end" />
            </Button>
            {sessionCheckMessage ? (
              <p className="mt-1 text-[11px] text-muted-foreground" role="status">
                {sessionCheckMessage}
              </p>
            ) : null}
          </div>
          <div className="border-t border-sidebar-border px-1 py-3">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    className="h-auto w-full justify-start gap-2.5 px-2 py-2"
                  />
                }
              >
                <Avatar size="sm">
                  <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
                <span className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-xs font-medium">
                    {admin.email}
                  </span>
                  <span className="mt-0.5 block text-[10px] text-muted-foreground capitalize">
                    {formattedRole}
                  </span>
                </span>
                <ChevronDownIcon className="size-3.5 text-muted-foreground" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" side="top" className="w-60">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>{admin.email}</DropdownMenuLabel>
                  <DropdownMenuItem render={<Link href="/change-password" />}>
                    <LockKeyholeIcon />
                    Change password
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  disabled={busy}
                  onClick={() => void signOut()}
                >
                  <LogOutIcon />
                  Sign out securely
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex h-[60px] items-center justify-between border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:px-7 lg:px-10">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Button
              variant="ghost"
              size="icon"
              className="-ml-2 lg:hidden"
              aria-label="Open navigation"
              onClick={() => setMobileNavOpen(true)}
            >
              <MenuIcon />
            </Button>
            <span className="hidden sm:inline">Workspace</span>
            <span className="hidden sm:inline">/</span>
            <span className="font-medium text-foreground">{section}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Badge
              variant="outline"
              className="mr-1 hidden gap-1.5 font-normal capitalize sm:inline-flex"
            >
              <ShieldCheckIcon className="size-3.5" />
              {formattedRole}
            </Badge>
            <ModeToggle />
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] px-4 pt-7 pb-12 sm:px-7 sm:pt-9 lg:px-10">
          {section === "Members" ? (
            <AdminMembersPage />
          ) : section === "Overview" ? (
            <>
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Admin workspace
                  </p>
                  <h1 className="mt-1.5 text-[26px] font-semibold tracking-[-0.04em] sm:text-[32px]">
                    Welcome back<span className="text-primary">.</span>
                  </h1>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Here’s the current state of your operations workspace.
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="gap-2"
                  onClick={() => void checkSession()}
                  disabled={busy}
                >
                  <ActivityIcon />
                  {busy ? "Checking…" : "Check session"}
                </Button>
              </div>

              <Card className="mb-6 border-primary/20 bg-gradient-to-r from-primary/[0.07] via-card to-card shadow-none">
                <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                  <div className="flex gap-3.5">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <LockKeyholeIcon className="size-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-semibold">
                          Your workspace is ready
                        </h2>
                        <Badge
                          variant="secondary"
                          className="gap-1 font-normal"
                        >
                          <CheckCircle2Icon />
                          Secure session
                        </Badge>
                      </div>
                      <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground">
                        Admin sign-in and session protection are active.
                        Operational queues and reporting will appear here when
                        their services are connected.
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0"
                    render={<Link href="/change-password" />}
                    nativeButton={false}
                  >
                    Review account security
                    <ArrowUpRightIcon data-icon="inline-end" />
                  </Button>
                </CardContent>
              </Card>

              <section
                aria-label="Platform metrics"
                className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
              >
                {metrics.map(({ label, icon: Icon, note }) => (
                  <Card
                    key={label}
                    className="shadow-none transition-colors hover:border-primary/25"
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <p className="text-xs font-medium text-muted-foreground">
                          {label}
                        </p>
                        <Icon
                          className="size-4 text-muted-foreground/70"
                          strokeWidth={1.8}
                        />
                      </div>
                      <p
                        className="mt-3 text-[27px] font-semibold tracking-tight text-muted-foreground/60"
                        aria-label="Data unavailable"
                      >
                        —
                      </p>
                      <p className="mt-1 text-[10px] text-muted-foreground">
                        {note}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </section>

              <div className="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(290px,0.85fr)]">
                <Card className="shadow-none">
                  <CardHeader className="flex-row items-start justify-between space-y-0 border-b pb-4">
                    <div>
                      <CardTitle className="text-sm">
                        Workspace activity
                      </CardTitle>
                      <CardDescription className="mt-1 text-xs">
                        A record of recent operational changes.
                      </CardDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="-mr-2 h-7 text-xs text-muted-foreground"
                      onClick={() => selectSection("Activity log")}
                    >
                      View activity
                      <ArrowRightIcon data-icon="inline-end" />
                    </Button>
                  </CardHeader>
                  <CardContent className="flex min-h-52 flex-col items-center justify-center px-6 py-10 text-center">
                    <div className="mb-3 flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                      <FileClockIcon className="size-[18px]" />
                    </div>
                    <p className="text-xs font-medium">
                      Activity records will show here
                    </p>
                    <p className="mt-1 max-w-sm text-[11px] leading-relaxed text-muted-foreground">
                      The audit log isn’t connected yet. Once enabled, recent
                      staff actions will be listed here.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-4"
                      onClick={() => selectSection("Activity log")}
                    >
                      Open activity log
                      <ArrowRightIcon data-icon="inline-end" />
                    </Button>
                  </CardContent>
                </Card>

                <Card className="shadow-none">
                  <CardHeader className="border-b pb-4">
                    <CardTitle className="text-sm">Operations</CardTitle>
                    <CardDescription className="text-xs">
                      Tools for the HBN admin team.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="divide-y p-0">
                    {[
                      {
                        name: "Member management",
                        description: "Accounts and access",
                        icon: UsersRoundIcon,
                        target: "Members",
                      },
                      {
                        name: "Business verification",
                        description: "Review submitted details",
                        icon: FingerprintIcon,
                        target: "Verification",
                      },
                      {
                        name: "Content reports",
                        description: "Community safety queue",
                        icon: FlagIcon,
                        target: "Content review",
                      },
                    ].map(({ name, description, icon: Icon, target }) => (
                      <button
                        key={target}
                        onClick={() => selectSection(target)}
                        className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/60"
                      >
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-background text-muted-foreground">
                          <Icon className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs font-medium">
                            {name}
                          </span>
                          <span className="mt-0.5 block text-[10px] text-muted-foreground">
                            {description}
                          </span>
                        </span>
                        <ArrowUpRightIcon className="size-3.5 text-muted-foreground" />
                      </button>
                    ))}
                  </CardContent>
                </Card>
              </div>
              <div className="mt-6 flex items-center justify-between border-t pt-4 text-[10px] text-muted-foreground">
                <span>Hindu Business Network · Admin</span>
                <span className="flex items-center gap-1.5">
                  <CommandIcon className="size-3" />
                  Protected workspace
                </span>
              </div>
            </>
          ) : (
            <SectionPlaceholder
              section={section}
              onBack={() => selectSection("Overview")}
            />
          )}
        </main>
      </div>
    </div>
  )
}

function SectionPlaceholder({
  section,
  onBack,
}: {
  section: string
  onBack: () => void
}) {
  const entry = sections.find((item) => item.label === section) ?? sections[0]
  const Icon = entry.icon
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center text-center">
      <div className="mb-5 flex size-14 items-center justify-center rounded-2xl border bg-card text-primary shadow-sm">
        <Icon className="size-6" strokeWidth={1.6} />
      </div>
      <Badge variant="outline" className="mb-3 gap-1.5 font-normal">
        <ArrowDownRightIcon className="size-3.5" />
        Module planned
      </Badge>
      <h1 className="text-2xl font-semibold tracking-tight">{section}</h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        This workspace is being prepared. Its admin controls will be connected
        after the related platform services and staff permissions are in place.
      </p>
      <div className="mt-6 rounded-xl border bg-card px-4 py-3 text-left">
        <p className="text-xs font-medium">What’s available today</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Admin sign-in, account recovery and session security are active. This
          module currently has no connected operational data.
        </p>
      </div>
      <Button variant="outline" className="mt-5" onClick={onBack}>
        Back to overview
      </Button>
      <p className="mt-8 text-[10px] text-muted-foreground">
        Hindu Business Network · Admin
      </p>
    </div>
  )
}
