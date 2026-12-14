"use client"
import { SessionLoadingCard } from "@/components/auth/session-loading-card"

import { Posts, Memberships } from "./admin/community"
import { Insights } from "./admin/insights"
import { Businesses } from "./admin/businesses"
import { ContentReview, ActivityLog } from "./admin/operations"
import {
  InputGroup,
  InputGroupInput,
  InputGroupAddon,
} from "@/components/ui/input-group"
import { useState, useSyncExternalStore, useEffect } from "react"
import Link from "next/link"
import {
  MessageSquareText,
  Star,
  KeyRound,
  Megaphone,
  Newspaper,
  ArrowRightIcon,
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
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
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

const sections = [
  { label: "Overview", icon: LayoutDashboardIcon, group: "Workspace" },
  { label: "Members", icon: UsersRoundIcon, group: "Workspace" },
  { label: "Businesses", icon: BriefcaseBusinessIcon, group: "Workspace" },
  { label: "Verification", icon: FingerprintIcon, group: "Workspace" },
  { label: "Messaging", icon: MessageSquareText, group: "Community" },
  { label: "Posts", icon: Newspaper, group: "Community" },
  { label: "Reviews", icon: Star, group: "Community" },
  { label: "Memberships", icon: KeyRound, group: "Services" },
  { label: "Ad drafts", icon: Megaphone, group: "Services" },
  { label: "Content review", icon: FlagIcon, group: "System" },
  { label: "Activity log", icon: FileClockIcon, group: "System" },
]
function subscribe(update: () => void) {
  window.addEventListener("hashchange", update)
  return () => window.removeEventListener("hashchange", update)
}
function href(label: string) {
  return "#" + label.toLowerCase().replaceAll(" ", "-")
}

export function AdminConsole() {
  const { admin, busy, refreshSession, signOut } = useAdminAuth()
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => ""
  )
  const [checking, setChecking] = useState(false)
  const [query, setQuery] = useState("")
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [sessionCheckMessage, setSessionCheckMessage] = useState("")

  useEffect(() => {
    if (!mobileNavOpen) return
    const media = window.matchMedia("(min-width:1024px)")
    const reset = () => setMobileNavOpen(false)
    media.addEventListener("change", reset)
    function close(event: KeyboardEvent) {
      if (event.key === "Escape") setMobileNavOpen(false)
    }
    window.addEventListener("keydown", close)
    return () => {
      window.removeEventListener("keydown", close)
      media.removeEventListener("change", reset)
    }
  }, [mobileNavOpen])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [hash])
  if (!admin) return null

  const initials = admin.email.slice(0, 2).toUpperCase()
  const formattedRole = admin.role.replaceAll("_", " ")

  const available = sections.filter(
    (item) => item.group !== "System" || admin.role === "super_admin"
  )
  const section =
    available.find((item) => href(item.label) === hash)?.label ?? "Overview"
  const visible = available.filter((item) =>
    item.label.toLowerCase().includes(query.trim().toLowerCase())
  )
  function closeNavigation() {
    setMobileNavOpen(false)
    setQuery("")
  }
  async function checkSession() {
    setSessionCheckMessage("")
    setChecking(true)
    try {
      if (await refreshSession()) setSessionCheckMessage("Session verified.")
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
        className="min-h-svh bg-muted/40 text-foreground lg:grid lg:grid-cols-[248px_minmax(0,1fr)]"
      >
        <aside
          className={`${mobileNavOpen ? "fixed inset-0 z-40 flex" : "hidden"} border-r border-sidebar-border text-sidebar-foreground lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col lg:bg-sidebar`}
        >
          {mobileNavOpen ? (
            <button
              className="absolute inset-0 bg-black/40 lg:hidden"
              aria-label="Close navigation"
              onClick={() => setMobileNavOpen(false)}
            />
          ) : null}
          <div className="relative flex h-full w-[min(292px,84vw)] flex-col bg-sidebar px-4 lg:w-full">
            <div className="flex h-16 shrink-0 items-center gap-3 px-2">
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

            <div className="px-2 pt-1 pb-4">
              <InputGroup className="h-10 bg-background">
                <InputGroupAddon>
                  <SearchIcon />
                </InputGroupAddon>
                <InputGroupInput
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Find a page"
                  placeholder="Find a page"
                />
              </InputGroup>
            </div>

            <nav
              aria-label="Admin navigation"
              className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-2 pb-3"
            >
              {!visible.length && (
                <p className="text-sm text-muted-foreground">
                  No matching pages.
                </p>
              )}
              {Array.from(new Set(visible.map((item) => item.group))).map(
                (group) => (
                  <div key={group}>
                    <p className="mb-2 px-2 text-[10px] font-semibold tracking-[0.15em] text-muted-foreground uppercase">
                      {group}
                    </p>
                    <div className="grid gap-0.5">
                      {visible
                        .filter((item) => item.group === group)
                        .map(({ label, icon: Icon }) => (
                          <a
                            href={href(label)}
                            key={label}
                            aria-current={
                              section === label ? "page" : undefined
                            }
                            onClick={closeNavigation}
                            className={cn(
                              "flex h-10 w-full items-center gap-3 rounded-xl px-3 text-sm transition-colors",
                              section === label
                                ? "bg-primary font-medium text-primary-foreground shadow-sm"
                                : "text-muted-foreground hover:bg-muted hover:text-foreground"
                            )}
                          >
                            <Icon className="size-4" strokeWidth={1.8} />
                            {label}
                          </a>
                        ))}
                    </div>
                  </div>
                )
              )}
            </nav>

            <div className="mx-2 my-2 rounded-xl border border-border bg-background p-2.5 [@media(max-height:680px)]:hidden">
              <div className="flex items-center gap-2 text-xs font-medium">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500/50 motion-reduce:animate-none" />
                  <span className="relative inline-flex size-2 rounded-full bg-emerald-600" />
                </span>
                Admin access active
              </div>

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
                <p
                  className="mt-1 text-[11px] text-muted-foreground"
                  role="status"
                >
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

        <div className="min-w-0" inert={mobileNavOpen || undefined}>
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
              <span className="font-medium text-foreground sm:hidden">
                {section}
              </span>
              <nav
                className="hidden items-center gap-1 sm:flex"
                aria-label="Quick navigation"
              >
                {["Overview", "Members", "Businesses"].map((label) => (
                  <Button
                    render={<a href={href(label)} />}
                    nativeButton={false}
                    key={label}
                    size="sm"
                    variant={section === label ? "secondary" : "ghost"}
                    aria-current={section === label ? "page" : undefined}
                  >
                    {label}
                  </Button>
                ))}
              </nav>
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
