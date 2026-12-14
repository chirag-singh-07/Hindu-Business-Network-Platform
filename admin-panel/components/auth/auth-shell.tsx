"use client"

import {
  KeyRoundIcon,
  LockKeyholeIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from "lucide-react"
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
    <main className="min-h-svh bg-background text-foreground lg:grid lg:grid-cols-[minmax(20rem,0.88fr)_1.12fr]">
      <aside className="relative hidden min-h-svh overflow-hidden border-r border-primary-foreground/15 bg-primary px-10 py-9 text-primary-foreground lg:flex lg:flex-col lg:justify-between xl:px-16 xl:py-12">
        <div className="pointer-events-none absolute -top-32 -right-36 size-[30rem] rounded-full border border-primary-foreground/15" />
        <div className="pointer-events-none absolute -top-12 -right-16 size-[21rem] rounded-full border border-primary-foreground/15" />
        <div className="pointer-events-none absolute -bottom-48 -left-40 size-[32rem] rounded-full bg-primary-foreground/10 blur-3xl" />

        <div className="relative flex items-center gap-3.5">
          <BrandMark size="md" priority />
          <div>
            <p className="text-sm font-semibold tracking-wide">
              Hindu Business Network
            </p>
            <p className="mt-0.5 text-xs text-primary-foreground/75">
              Platform administration
            </p>
          </div>
        </div>

        <div className="relative flex max-w-xl flex-col gap-6 pb-8">
          <Badge variant="secondary" className="w-fit gap-1.5 px-3 py-1">
            <SparklesIcon />
            HBN operations
          </Badge>

          <h1 className="max-w-lg text-4xl leading-[1.12] font-semibold tracking-[-0.045em] xl:text-5xl">
            Good work starts with a trusted network.
          </h1>

          <p className="max-w-md text-sm leading-7 text-primary-foreground/80">
            A considered space for the people who support Hindu businesses and
            the community around them.
          </p>

          <Card
            size="sm"
            className="max-w-md border-border/80 bg-background/90 shadow-none backdrop-blur-sm"
          >
            <CardHeader className="gap-3">
              <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <ShieldCheckIcon />
              </div>
              <div>
                <CardTitle>Private staff access</CardTitle>
                <CardDescription className="mt-1.5 leading-relaxed">
                  Admin tools are reserved for approved staff accounts. Member
                  accounts cannot sign in here.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
                <LockKeyholeIcon className="size-4 text-primary" />
                Protected by secure session controls
              </div>
            </CardHeader>
          </Card>
        </div>

        <div className="relative flex items-center justify-between text-xs text-primary-foreground/75">
          <span>HBN · Admin access</span>
          <span>Private staff workspace</span>
        </div>
      </aside>

      <section className="relative flex min-h-svh flex-col overflow-hidden bg-muted/30 px-4 py-5 sm:px-8 sm:py-7 lg:px-10 xl:px-16">
        <div className="pointer-events-none absolute -top-28 right-[-8rem] size-72 rounded-full bg-primary/5 blur-3xl lg:hidden" />
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 lg:hidden">
            <BrandMark size="sm" priority />
            <span>
              <span className="block text-sm font-semibold tracking-tight">
                HBN Admin
              </span>
              <span className="block text-[10px] text-muted-foreground">
                Staff workspace
              </span>
            </span>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <ModeToggle />
          </div>
        </header>

        <div className="relative mx-auto flex w-full max-w-[28rem] flex-1 flex-col justify-center py-8 sm:py-10">
          {children}
        </div>

        <div className="relative flex flex-col gap-4">
          <Separator />
          <footer className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
            <span>© {new Date().getFullYear()} Hindu Business Network</span>
            <span className="flex items-center gap-1.5">
              <KeyRoundIcon className="size-3.5" />
              Private staff access
            </span>
          </footer>
        </div>
      </section>
    </main>
  )
}
