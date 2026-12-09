"use client"

import { useState } from "react"
import Link from "next/link"
import {
  CheckCircle2Icon,
  KeyRoundIcon,
  LockKeyholeIcon,
  LogOutIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
} from "lucide-react"
import { useAdminAuth } from "@/components/admin-auth-provider"
import { BrandMark } from "@/components/brand-mark"
import { ModeToggle } from "@/components/mode-toggle"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"

export function AdminConsole() {
  const { admin, busy, refreshSession, signOut } = useAdminAuth()
  const [statusMessage, setStatusMessage] = useState("")

  if (!admin) return null

  const initials = admin.email.slice(0, 2).toUpperCase()
  const formattedRole = admin.role.replace("_", " ")

  async function handleRefresh() {
    setStatusMessage("")
    const ok = await refreshSession()
    setStatusMessage(
      ok
        ? "Session token rotated and admin profile re-verified."
        : "Unable to refresh session. You may need to sign in again."
    )
  }

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          <div className="flex items-center gap-3">
            <BrandMark size="sm" priority />
            <div>
              <p className="text-sm font-semibold tracking-tight">
                Hindu Business Network
              </p>
              <p className="text-xs text-muted-foreground">Admin Console</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Badge variant="secondary" className="hidden capitalize sm:inline-flex">
              <ShieldCheckIcon />
              {formattedRole}
            </Badge>
            <ModeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="outline" size="sm" className="gap-2" />
                }
              >
                <Avatar size="sm">
                  <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
                <span className="max-w-36 truncate">{admin.email}</span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>{admin.email}</DropdownMenuLabel>
                  <DropdownMenuItem
                    render={<Link href="/change-password" />}
                  >
                    <KeyRoundIcon />
                    Change password
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem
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

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-5 py-8 sm:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <Badge variant="outline" className="w-fit gap-1.5">
              <CheckCircle2Icon />
              Access verified
            </Badge>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">
              Welcome back.
            </h1>
            <p className="text-sm text-muted-foreground">
              Your admin session is active and protected with HttpOnly cookies
              and CSRF validation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => void handleRefresh()}
            >
              {busy ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <RefreshCwIcon data-icon="inline-start" />
              )}
              Rotate session
            </Button>
            <Button
              variant="outline"
              render={<Link href="/change-password" />}
              nativeButton={false}
            >
              <KeyRoundIcon data-icon="inline-start" />
              Change password
            </Button>
            <Button
              variant="destructive"
              disabled={busy}
              onClick={() => void signOut()}
            >
              <LogOutIcon data-icon="inline-start" />
              Sign out
            </Button>
          </div>
        </div>

        {statusMessage ? (
          <Alert>
            <CheckCircle2Icon />
            <AlertTitle>Session status</AlertTitle>
            <AlertDescription>{statusMessage}</AlertDescription>
          </Alert>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Authenticated account</CardTitle>
              <CardDescription>
                Verified staff identity returned from the backend API.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex items-center gap-3.5">
                <Avatar size="lg">
                  <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{admin.email}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground capitalize">
                    Role: {formattedRole}
                  </p>
                </div>
                <Badge>Active</Badge>
              </div>
              <Separator />
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Account ID</span>
                <span className="font-mono text-foreground">{admin.id}</span>
              </div>
            </CardContent>
            <CardFooter className="justify-between text-xs text-muted-foreground">
              <span>Active staff session</span>
              <Link
                href="/change-password"
                className="font-medium text-foreground underline-offset-4 hover:underline"
              >
                Update password
              </Link>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Operations workspace</CardTitle>
              <CardDescription>
                Current admin module status and security guarantees.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Alert>
                <LockKeyholeIcon />
                <AlertTitle>Identity &amp; access connected</AlertTitle>
                <AlertDescription>
                  Staff authentication, password recovery, password rotation,
                  and session refresh are active. Additional admin moderation
                  and verification modules will appear here as they are
                  implemented.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
