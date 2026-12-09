"use client"

import Link from "next/link"
import { KeyRoundIcon, LockKeyholeIcon, ShieldCheckIcon } from "lucide-react"
import { BrandMark } from "@/components/brand-mark"
import { ModeToggle } from "@/components/mode-toggle"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-svh bg-background text-foreground lg:grid lg:grid-cols-[minmax(21rem,0.9fr)_1.1fr]">
      <aside className="relative hidden min-h-svh overflow-hidden border-r border-sidebar-border bg-sidebar px-12 py-10 text-sidebar-foreground lg:flex lg:flex-col lg:justify-between xl:px-16 xl:py-12">
        <div className="pointer-events-none absolute -top-32 -right-36 size-[30rem] rounded-full border border-border/60" />
        <div className="pointer-events-none absolute -top-12 -right-16 size-[21rem] rounded-full border border-border/60" />
        <div className="pointer-events-none absolute -bottom-48 -left-40 size-[32rem] rounded-full bg-primary/10 blur-3xl" />

        <div className="relative flex items-center gap-3.5">
          <BrandMark size="md" priority />
          <div>
            <p className="text-sm font-semibold tracking-wide">
              Hindu Business Network
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Platform administration
            </p>
          </div>
        </div>

        <div className="relative flex max-w-xl flex-col gap-6 pb-8">
          <Badge variant="secondary" className="w-fit gap-1.5 px-3 py-1">
            <ShieldCheckIcon />A secure workspace for your network
          </Badge>

          <h1 className="max-w-lg text-4xl leading-[1.13] font-semibold tracking-tight xl:text-5xl">
            Steward the network with clarity.
          </h1>

          <p className="max-w-md text-sm leading-7 text-muted-foreground">
            Admin access is reserved for approved staff. Sessions are protected
            with HttpOnly refresh cookies and CSRF validation.
          </p>

          <div className="grid max-w-md grid-cols-2 gap-3 pt-2">
            <Card size="sm">
              <CardHeader>
                <LockKeyholeIcon className="size-4 text-primary" />
                <CardTitle className="mt-1">Role protected</CardTitle>
                <CardDescription>
                  Member accounts cannot enter admin tools.
                </CardDescription>
              </CardHeader>
            </Card>
            <Card size="sm">
              <CardHeader>
                <KeyRoundIcon className="size-4 text-primary" />
                <CardTitle className="mt-1">Protected sessions</CardTitle>
                <CardDescription>
                  Rotating HttpOnly cookies and CSRF tokens.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>

        <div className="relative flex items-center justify-between text-xs text-muted-foreground">
          <span>HBN · Admin access</span>
          <span>Private staff workspace</span>
        </div>
      </aside>

      <section className="flex min-h-svh flex-col bg-muted/30 px-5 py-6 sm:px-8 lg:px-12 xl:px-20">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 lg:hidden">
            <BrandMark size="sm" priority />
            <span className="text-sm font-semibold">HBN Admin</span>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <Badge variant="outline" className="gap-1.5 bg-background">
              <span className="size-1.5 rounded-full bg-primary" />
              Staff access only
            </Badge>
            <ModeToggle />
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-[27.5rem] flex-1 flex-col justify-center py-8 sm:py-10">
          {children}
        </div>

        <div className="flex flex-col gap-4">
          <Separator />
          <footer className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
            <span>© {new Date().getFullYear()} Hindu Business Network</span>
            <nav
              aria-label="Admin authentication navigation"
              className="flex items-center gap-4"
            >
              <Link href="/login" className="hover:text-foreground">
                Sign in
              </Link>
              <Link href="/forgot-password" className="hover:text-foreground">
                Forgot password
              </Link>
              <Link href="/reset-password" className="hover:text-foreground">
                Reset code
              </Link>
            </nav>
          </footer>
        </div>
      </section>
    </main>
  )
}
