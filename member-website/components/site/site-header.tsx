import Image from "next/image"
import Link from "next/link"
import { ArrowRight, ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { ThemeControl } from "@/components/site/theme-control"

const navLinks = [
  { href: "/#spaces", label: "Explore" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/about", label: "About HBN" },
  { href: "/membership", label: "Membership" },
  { href: "/member", label: "Member space" },
]

export function SiteHeader() {
  return <>
    <div className="bg-primary px-4 py-2 text-center text-xs font-medium text-primary-foreground sm:text-sm">
      <span>Business grows stronger when progress is shared.</span>{" "}
      <Link href="/about" className="font-semibold underline decoration-primary-foreground/50 underline-offset-4 transition-colors hover:decoration-primary-foreground">Discover what HBN is building</Link>
    </div>
    <header className="sticky top-0 z-40 border-b bg-card/95 shadow-sm shadow-foreground/[0.02] backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:gap-5 sm:px-8 sm:py-4">
        <Link href="/" aria-label="Hindu Business Network home" className="group flex min-w-0 items-center gap-2.5 sm:gap-3">
          <Image src="/hbn-logo.jpg" alt="HBN" width={44} height={44} className="size-10 rounded-full object-cover transition-transform duration-300 group-hover:rotate-6 group-hover:scale-105 sm:size-11" priority />
          <span className="min-w-0 text-balance text-sm leading-tight font-semibold tracking-tight sm:text-base">Hindu Business Network</span>
        </Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-6 text-sm text-muted-foreground xl:flex">
          {navLinks.map((link) => <Link key={link.href} href={link.href} className="transition-colors hover:text-primary">{link.label}</Link>)}
        </nav>
        <details className="group relative shrink-0 xl:hidden">
          <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors hover:bg-muted [&::-webkit-details-marker]:hidden">Menu<ChevronDown className="size-4 transition-transform group-open:rotate-180" /></summary>
          <nav aria-label="Mobile navigation" className="absolute right-0 top-full z-50 mt-2 grid min-w-56 gap-1 rounded-xl border bg-popover p-2 text-sm shadow-xl">
            <div className="flex items-center justify-between px-2 text-xs text-muted-foreground">Appearance <ThemeControl /></div>
            {navLinks.map((link) => <Link key={link.href} href={link.href} className="rounded-lg px-3 py-2.5 transition-colors hover:bg-muted">{link.label}</Link>)}
            <Link href="/legal" className="rounded-lg px-3 py-2.5 transition-colors hover:bg-muted">Legal centre</Link>
            <Separator className="my-1" />
            <Link href="/login" className="rounded-lg px-3 py-2.5 transition-colors hover:bg-muted">Log in</Link>
            <Link href="/register" className="rounded-lg px-3 py-2.5 font-medium text-primary transition-colors hover:bg-accent">Become a member</Link>
          </nav>
        </details>
        <div className="hidden shrink-0 items-center gap-2 sm:flex">
          <ThemeControl />
          <Button variant="ghost" render={<Link href="/member" />} nativeButton={false}>Member space</Button>
          <Button variant="ghost" render={<Link href="/login" />} nativeButton={false}>Log in</Button>
          <Button render={<Link href="/register" />} nativeButton={false}>Join HBN<ArrowRight data-icon="inline-end" /></Button>
        </div>
      </div>
    </header>
  </>
}
