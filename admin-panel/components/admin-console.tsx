"use client"
import { Commerce } from "./admin/commerce"
import { RequirementsReview } from "./admin/requirements"
import { BusinessLeadsAdmin } from "./admin/business-leads"
import { NetworkingReview } from "./admin/networking"
import { CityGroupsAdmin } from "./admin/city-groups"
import { EducationAdmin } from "./admin/education"
import { SessionLoadingCard } from "@/components/auth/session-loading-card"

import { Posts, Memberships } from "./admin/community"
import { Insights } from "./admin/insights"
import { Businesses } from "./admin/businesses"
import { Verification, Campaigns } from "./admin/queues"
import { Staff, DeletionRequests } from "./admin/access"
import { Results, useData } from "./admin/data"
import { ContentReview, ActivityLog } from "./admin/operations"
import {
  InputGroup,
  InputGroupInput,
  InputGroupAddon,
} from "@/components/ui/input-group"
import { useRef, useState, useSyncExternalStore, useEffect } from "react"
import Link from "next/link"
import {
  MessageSquareText,
  Star,
  KeyRound,
  Megaphone,
  Newspaper,
  PanelLeftOpen,
  PanelLeftClose,
  ChevronRight,
  BriefcaseBusinessIcon,
  ChevronDownIcon,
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
import { AdminOverview } from "@/components/admin/admin-overview"
import { AdminMembersPage } from "@/components/admin-members-page"
import { BrandMark } from "@/components/brand-mark"
import { ModeToggle } from "@/components/mode-toggle"
import { cn } from "@/lib/utils"
import { Avatar, AvatarBadge, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "./ui/sheet"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./ui/dialog"
import { Separator } from "./ui/separator"
const sections = [
  { label: "Overview", icon: LayoutDashboardIcon, group: "Workspace" },
  { label: "Members", icon: UsersRoundIcon, group: "Workspace" },
  { label: "Businesses", icon: BriefcaseBusinessIcon, group: "Workspace" },
  { label: "Verification", icon: FingerprintIcon, group: "Workspace" },
  { label: "Messaging", icon: MessageSquareText, group: "Community" },
  { label: "Posts", icon: Newspaper, group: "Community" },
  { label: "Reviews", icon: Star, group: "Community" },
  { label: "Memberships", icon: KeyRound, group: "Services" },
  { label: "Billing & contact", icon: KeyRound, group: "Services" },
  { label: "Requirements", icon: BriefcaseBusinessIcon, group: "Services" },
  { label: "Business leads", icon: BriefcaseBusinessIcon, group: "Services" },
  { label: "Networking activity", icon: UsersRoundIcon, group: "Services" },
  { label: "City groups & events", icon: UsersRoundIcon, group: "Services" },
  { label: "Learning credits", icon: Star, group: "Services" },
  { label: "Ad drafts", icon: Megaphone, group: "Services" },
  { label: "Content review", icon: FlagIcon, group: "System" },
  { label: "Activity log", icon: FileClockIcon, group: "System" },
  { label: "Campaigns", icon: Megaphone, group: "System" },
  { label: "Staff access", icon: ShieldCheckIcon, group: "System" },
  { label: "Deletion requests", icon: UsersRoundIcon, group: "System" },
]
function subscribe(update: () => void) {
  window.addEventListener("hashchange", update)
  return () => window.removeEventListener("hashchange", update)
}
function href(label: string) {
  return "#" + label.toLowerCase().replaceAll(" ", "-")
}

function Navigation({
  items,
  current,
  compact = false,
  close,
}: {
  items: typeof sections
  current: string
  compact?: boolean
  close?: () => void
}) {
  return (
    <nav
      aria-label="Admin navigation"
      className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain p-3"
    >
      {Array.from(new Set(items.map((i) => i.group))).map((group) => (
        <div key={group} className="grid gap-1">
          {compact ? (
            <Separator className="mb-1" />
          ) : (
            <p className="px-3 pb-1 text-[10px] font-semibold tracking-[.14em] text-muted-foreground uppercase">
              {group}
            </p>
          )}
          {items
            .filter((i) => i.group === group)
            .map(({ label, icon: Icon }) => (
              <a
                key={label}
                href={href(label)}
                title={compact ? label : undefined}
                aria-label={label}
                aria-current={current === label ? "page" : undefined}
                onClick={close}
                className={cn(
                  "flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors focus-visible:outline-ring lg:h-10",
                  compact && "justify-center",
                  current === label
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
              >
                <Icon
                  className={cn(
                    "size-[18px] shrink-0",
                    current !== label && "text-muted-foreground"
                  )}
                  strokeWidth={1.8}
                />
                {!compact && (
                  <>
                    {label}
                    {current === label && (
                      <ChevronRight className="ml-auto size-4" />
                    )}
                  </>
                )}
              </a>
            ))}
        </div>
      ))}
    </nav>
  )
}
function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <BrandMark size="sm" priority />
      {!compact && (
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold tracking-tight">
            Hindu Business Network
          </p>
          <p className="text-xs text-muted-foreground">Admin console</p>
        </div>
      )}
    </div>
  )
}

function PageSearch({
  items,
  current,
}: {
  items: typeof sections
  current: string
}) {
  const [open, toggle] = useState(false)
  const [query, setQuery] = useState("")
  const input = useRef<HTMLInputElement>(null)
  const results = items.filter((i) =>
    (i.label + " " + i.group).toLowerCase().includes(query.trim().toLowerCase())
  )
  function change(value: boolean) {
    toggle(value)
    if (!value) setQuery("")
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "k" &&
        !document.querySelector('[role="dialog"],[inert] header')
      ) {
        e.preventDefault()
        toggle(true)
      }
    }
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  }, [])
  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogTrigger
        render={
          <Button
            variant="outline"
            className="size-10 p-0 md:h-10 md:w-52 md:justify-start md:px-3 xl:w-64"
            aria-label="Find a page"
            aria-keyshortcuts="Control+k Meta+k"
          />
        }
      >
        <SearchIcon data-icon="inline-start" />
        <span className="hidden md:inline">Find a page</span>
        <kbd className="ml-auto hidden rounded-md border bg-muted px-1.5 py-0.5 text-xs text-muted-foreground md:inline">
          Ctrl K
        </kbd>
      </DialogTrigger>
      <DialogContent
        initialFocus={input}
        className="max-h-[85dvh] grid-rows-[auto_auto_minmax(0,1fr)]"
      >
        <DialogTitle>Find a page</DialogTitle>
        <InputGroup>
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            ref={input}
            aria-label="Search admin pages"
            placeholder="Search by page or group"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && results.length) {
                window.location.hash = href(results[0].label)
                change(false)
              }
            }}
          />
        </InputGroup>
        <div className="grid gap-1 overflow-y-auto">
          {!results.length && (
            <p role="status" className="p-4 text-sm text-muted-foreground">
              No matching pages.
            </p>
          )}
          {results.map(({ label, group, icon: Icon }) => (
            <Button
              key={label}
              variant={current === label ? "secondary" : "ghost"}
              nativeButton={false}
              render={<a href={href(label)} />}
              onClick={() => change(false)}
              className="justify-start"
            >
              <Icon data-icon="inline-start" />
              {label}
              <span className="ml-auto text-xs text-muted-foreground">
                {group}
              </span>
            </Button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function AdminConsole() {
  const capabilities = useData<{
    manageAccounts: boolean
    reviewBusinesses: boolean
    moderateCampaigns: boolean
    reviewReports: boolean
    readAudit: boolean
  }>("capabilities")
  const { admin, busy, refreshSession, signOut } = useAdminAuth()
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => ""
  )
  const [compact, collapse] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [checking, setChecking] = useState(false)
  const [verified, verify] = useState(false)
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [hash])
  useEffect(() => {
    const desktop = window.matchMedia("(min-width:1024px)")
    function close() {
      setDrawer(false)
    }
    desktop.addEventListener("change", close)
    return () => desktop.removeEventListener("change", close)
  }, [])
  if (!admin) return null
  const items = sections.filter(
    (i) =>
      i.group !== "System" ||
      (admin.role === "super_admin" &&
        (i.label === "Campaigns"
          ? capabilities.data?.moderateCampaigns
          : i.label === "Staff access" || i.label === "Deletion requests"
            ? capabilities.data?.manageAccounts
            : i.label === "Activity log"
              ? capabilities.data?.readAudit
              : capabilities.data?.reviewReports))
  )
  const current = items.find((i) => href(i.label) === hash) ?? items[0]
  const section = current.label
  const role = admin.role.replaceAll("_", " ")
  async function checkSession() {
    setChecking(true)
    try {
      verify(await refreshSession())
    } finally {
      setChecking(false)
    }
  }
  return (
    <>
      {checking && (
        <div className="fixed inset-0 z-50 overflow-auto">
          <SessionLoadingCard />
        </div>
      )}
      <div
        inert={checking}
        className={cn(
          "min-h-svh bg-muted/40 text-foreground lg:grid",
          compact
            ? "lg:grid-cols-[76px_minmax(0,1fr)]"
            : "lg:grid-cols-[260px_minmax(0,1fr)]"
        )}
      >
        <aside className="sticky top-0 hidden h-dvh min-w-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex">
          <a
            href="#overview"
            className={cn(
              "flex h-[72px] shrink-0 items-center border-b border-sidebar-border px-5",
              compact && "justify-center"
            )}
            aria-label="HBN overview"
          >
            <Brand compact={compact} />
          </a>
          <Navigation items={items} current={section} compact={compact} />
          <div className="border-t border-sidebar-border p-3">
            <Button
              disabled={busy}
              variant="ghost"
              className={cn("w-full", !compact && "justify-start")}
              aria-label="Check session"
              title="Check session"
              onClick={checkSession}
            >
              <ShieldCheckIcon data-icon="inline-start" />
              {!compact && "Check session"}
            </Button>
          </div>
        </aside>
        <div className="min-w-0">
          <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur-lg">
            <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-2 px-3 sm:px-7 lg:h-[72px] lg:px-10">
              <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                <Sheet open={drawer} onOpenChange={setDrawer}>
                  <SheetTrigger
                    render={
                      <Button
                        size="icon"
                        variant="ghost"
                        className="-ml-2 lg:hidden"
                        aria-label="Open navigation"
                      />
                    }
                  >
                    <MenuIcon />
                  </SheetTrigger>
                  <SheetContent
                    side="left"
                    className="gap-0 data-[side=left]:w-[min(90vw,320px)]"
                  >
                    <SheetTitle className="sr-only">
                      Admin navigation
                    </SheetTitle>
                    <div className="border-b py-4 pr-12 pl-4">
                      <Brand />
                    </div>
                    <Navigation
                      items={items}
                      current={section}
                      close={() => setDrawer(false)}
                    />
                  </SheetContent>
                </Sheet>
                <Button
                  size="icon"
                  variant="ghost"
                  className="-ml-2 hidden lg:inline-flex"
                  aria-expanded={!compact}
                  aria-label={compact ? "Expand sidebar" : "Collapse sidebar"}
                  onClick={() => collapse(!compact)}
                >
                  {compact ? <PanelLeftOpen /> : <PanelLeftClose />}
                </Button>
                <Separator
                  orientation="vertical"
                  className="hidden sm:block data-vertical:h-5"
                />
                <span className="hidden text-sm text-muted-foreground sm:inline">
                  {current.group}
                </span>
                <ChevronRight className="hidden size-4 text-muted-foreground sm:block" />
                <span
                  aria-current="page"
                  className="truncate text-sm font-semibold"
                >
                  {section}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
                <PageSearch items={items} current={section} />
                <ModeToggle />
                <Separator
                  orientation="vertical"
                  className="hidden sm:block data-vertical:h-6"
                />
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        variant="ghost"
                        className="gap-2 px-1"
                        aria-label="Account menu"
                      />
                    }
                  >
                    <Avatar>
                      <AvatarFallback>
                        {admin.email.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                      <AvatarBadge>
                        <ShieldCheckIcon />
                      </AvatarBadge>
                    </Avatar>
                    <span className="hidden text-left xl:grid">
                      <span className="max-w-36 truncate text-xs">
                        {admin.email}
                      </span>
                      <span className="text-xs text-muted-foreground capitalize">
                        {role}
                      </span>
                    </span>
                    <ChevronDownIcon
                      data-icon="inline-end"
                      className="hidden sm:block"
                    />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-64 p-2">
                    <DropdownMenuGroup>
                      <DropdownMenuLabel className="grid gap-1.5 pb-3">
                        <span className="truncate">{admin.email}</span>
                        <Badge variant="secondary" className="capitalize">
                          {role}
                        </Badge>
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="min-h-10"
                        disabled={busy}
                        onClick={checkSession}
                      >
                        <ShieldCheckIcon />
                        Check session
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="min-h-10"
                        render={<Link href="/change-password" />}
                      >
                        <LockKeyholeIcon />
                        Change password
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuGroup>
                      <DropdownMenuItem
                        className="min-h-10"
                        variant="destructive"
                        disabled={busy}
                        onClick={() => void signOut()}
                      >
                        <LogOutIcon />
                        Sign out securely
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </header>
          {verified && !checking && (
            <div
              className="flex items-center justify-center gap-2 bg-accent p-1 text-sm"
              role="status"
            >
              <ShieldCheckIcon className="size-4" />
              Session verified.
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Dismiss"
                onClick={() => verify(false)}
              >
                <XIcon />
              </Button>
            </div>
          )}
          <main className="mx-auto w-full max-w-[1440px] px-4 pt-7 pb-12 sm:px-7 sm:pt-9 lg:px-10">
            {capabilities.error && <Results {...capabilities}>{null}</Results>}
            {section === "Members" ? (
              <AdminMembersPage />
            ) : section === "Staff access" ? (
              <Staff />
            ) : section === "Deletion requests" ? (
              <DeletionRequests />
            ) : section === "Campaigns" ? (
              <Campaigns />
            ) : section === "Verification" &&
              capabilities.data?.reviewBusinesses ? (
              <Verification />
            ) : section === "Verification" || section === "Businesses" ? (
              <Businesses
                key={section}
                verification={section === "Verification"}
              />
            ) : section === "Messaging" ? (
              <Insights key={section} kind="messaging" />
            ) : section === "Posts" ? (
              <Posts />
            ) : section === "Reviews" ? (
              <Insights key={section} kind="reviews" />
            ) : section === "Billing & contact" ? (
              <Commerce />
            ) : section === "Requirements" ? (
              <RequirementsReview />
            ) : section === "Business leads" ? (
              <BusinessLeadsAdmin />
            ) : section === "Networking activity" ? (
              <NetworkingReview />
            ) : section === "City groups & events" ? (
              <CityGroupsAdmin />
            ) : section === "Learning credits" ? (
              <EducationAdmin />
            ) : section === "Memberships" ? (
              <Memberships />
            ) : section === "Ad drafts" ? (
              <Insights key={section} kind="ad-drafts" />
            ) : section === "Content review" ? (
              <ContentReview />
            ) : section === "Activity log" ? (
              <ActivityLog />
            ) : (
              <AdminOverview />
            )}
          </main>
        </div>
      </div>
    </>
  )
}
