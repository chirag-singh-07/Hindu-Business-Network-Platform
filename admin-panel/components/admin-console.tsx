"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { cn } from "@/lib/utils"
import {
  ActivityIcon,
  BadgeCheckIcon,
  BriefcaseBusinessIcon,
  ChevronDownIcon,
  FileClockIcon,
  FlagIcon,
  LayoutDashboardIcon,
  LockKeyholeIcon,
  LogOutIcon,
  MegaphoneIcon,
  MenuIcon,
  Settings2Icon,
  ShieldCheckIcon,
  UsersRoundIcon,
  XIcon,
} from "lucide-react"
import { useAdminAuth } from "@/components/admin-auth-provider"
import { AdminPageContent } from "@/components/admin-page-content"
import { BrandMark } from "@/components/brand-mark"
import { ModeToggle } from "@/components/mode-toggle"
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
import { Separator } from "@/components/ui/separator"

const groups = [
  {
    label: "Workspace",
    items: [{ label: "Overview", href: "/", icon: LayoutDashboardIcon }],
  },
  {
    label: "Community",
    items: [
      { label: "Members", href: "/members", icon: UsersRoundIcon },
      { label: "Businesses", href: "/businesses", icon: BriefcaseBusinessIcon },
    ],
  },
  {
    label: "Trust & safety",
    items: [
      { label: "Verification", href: "/verification", icon: BadgeCheckIcon },
      { label: "Content reports", href: "/reports", icon: FlagIcon },
    ],
  },
  {
    label: "Platform",
    items: [
      { label: "Membership", href: "/membership", icon: ShieldCheckIcon },
      { label: "Reputation & badges", href: "/reputation", icon: ActivityIcon },
      { label: "Advertising", href: "/advertising", icon: MegaphoneIcon },
    ],
  },
  {
    label: "Administration",
    items: [
      { label: "Admin team", href: "/admins", icon: UsersRoundIcon },
      { label: "Activity log", href: "/activity", icon: FileClockIcon },
      {
        label: "Privacy requests",
        href: "/privacy-requests",
        icon: LockKeyholeIcon,
      },
      { label: "Notifications", href: "/notifications", icon: ActivityIcon },
      { label: "Settings", href: "/settings", icon: Settings2Icon },
    ],
  },
]

const pageNames: Record<string, string> = Object.fromEntries(
  groups.flatMap((group) => group.items.map((item) => [item.href, item.label]))
)

export function AdminConsole() {
  const { admin, busy, refreshSession, signOut } = useAdminAuth()
  const pathname = usePathname()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  if (!admin) return null

  const name =
    pageNames[pathname] ??
    (pathname.startsWith("/members/")
      ? "Member record"
      : pathname.startsWith("/businesses/")
        ? "Business record"
        : "Workspace")
  const initials = admin.email.slice(0, 2).toUpperCase()

  return (
    <div className="min-h-svh bg-muted/40 text-foreground lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside
        className={`${mobileNavOpen ? "fixed inset-0 z-40 flex" : "hidden"} border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col`}
      >
        {mobileNavOpen ? (
          <button
            aria-label="Close navigation"
            className="absolute inset-0 bg-foreground/40 lg:hidden"
            onClick={() => setMobileNavOpen(false)}
          />
        ) : null}
        <div className="relative flex h-full w-[min(292px,84vw)] flex-col bg-sidebar px-4 lg:w-full">
          <div className="flex h-[76px] items-center gap-2 px-2">
            <Link
              href="/"
              onClick={() => setMobileNavOpen(false)}
              className="flex min-w-0 flex-1 items-center gap-3"
            >
              <BrandMark size="sm" priority />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold tracking-tight">
                  Hindu Business Network
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  Operations console
                </span>
              </span>
            </Link>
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

          <div className="mx-2 mb-5 rounded-lg border bg-background px-3 py-2.5 text-xs text-muted-foreground">
            <div className="flex items-center gap-2 font-medium text-foreground">
              <span className="size-2 rounded-full bg-primary" />
              Admin session active
            </div>
            <p className="mt-1.5 leading-relaxed">
              Signed in as {admin.role.replaceAll("_", " ")}.
            </p>
            <Button
              variant="ghost"
              size="sm"
              className="mt-1 h-7 px-0 text-xs"
              onClick={() => void refreshSession()}
              disabled={busy}
            >
              Check session
            </Button>
          </div>

          <nav
            aria-label="Admin workspace"
            className="flex flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-2 pb-4"
          >
            {groups.map((group) => (
              <div key={group.label}>
                <p className="mb-2 px-2 text-[10px] font-semibold tracking-[0.15em] text-muted-foreground uppercase">
                  {group.label}
                </p>
                <div className="flex flex-col gap-1">
                  {group.items.map(({ label, href, icon: Icon }) => {
                    const active =
                      pathname === href ||
                      (href !== "/" && pathname.startsWith(`${href}/`))
                    return (
                      <Link
                        key={href}
                        href={href}
                        aria-current={active ? "page" : undefined}
                        onClick={() => setMobileNavOpen(false)}
                        className={cn(
                          "flex min-h-10 items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                          active
                            ? "bg-primary/10 font-medium text-primary"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        )}
                      >
                        <Icon className="size-4" strokeWidth={1.8} />
                        {label}
                      </Link>
                    )
                  })}
                </div>
              </div>
            ))}
          </nav>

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
                    {admin.role.replaceAll("_", " ")}
                  </span>
                </span>
                <ChevronDownIcon className="size-3.5 text-muted-foreground" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" side="top" className="w-60">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>{admin.email}</DropdownMenuLabel>
                  <DropdownMenuItem render={<Link href="/settings" />}>
                    <Settings2Icon />
                    Account settings
                  </DropdownMenuItem>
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
        <header className="sticky top-0 z-20 flex min-h-[60px] items-center justify-between gap-2 border-b bg-background/95 px-3 backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:px-7 lg:px-10">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Button
              variant="ghost"
              size="icon"
              className="-ml-2 size-10 shrink-0 lg:hidden"
              aria-label="Open navigation"
              onClick={() => setMobileNavOpen(true)}
            >
              <MenuIcon />
            </Button>
            <span className="hidden shrink-0 sm:inline">HBN Admin</span>
            <span aria-hidden="true" className="hidden sm:inline">
              /
            </span>
            <span className="max-w-[34vw] truncate font-medium text-foreground sm:max-w-none">
              {name}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <Badge
              variant="outline"
              className="hidden gap-1.5 font-normal capitalize sm:inline-flex"
            >
              <ShieldCheckIcon />
              {admin.role.replaceAll("_", " ")}
            </Badge>
            <Button
              variant="ghost"
              size="icon"
              className="size-10"
              aria-label="Refresh admin session"
              onClick={() => void refreshSession()}
              disabled={busy}
            >
              <ActivityIcon />
            </Button>
            <ModeToggle />
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1440px] px-3 pt-5 pb-8 sm:px-7 sm:pt-9 sm:pb-12 lg:px-10">
          <AdminPageContent pathname={pathname} admin={admin} />
          <Separator className="mt-9" />
          <footer className="flex flex-col items-start gap-1.5 py-4 text-[10px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <span>Hindu Business Network · Admin workspace</span>
            <span>Preview interface · no operational records connected</span>
          </footer>
        </main>
      </div>
    </div>
  )
}
