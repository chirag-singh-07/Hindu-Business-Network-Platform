import Link from "next/link"
import { ArrowRight, FileText } from "lucide-react"
import Image from "next/image"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import type { SitePage } from "@/lib/site-content"

export function ContentPage({ page, draft = false }: { page: SitePage; draft?: boolean }) {
  const editorial = ["ABOUT HBN", "MEMBERSHIP", "HOW HBN WORKS"].includes(page.eyebrow)
  return (
    <main className="min-h-[70vh] pb-16 sm:pb-24">
      <header className={`relative isolate overflow-hidden ${editorial ? "bg-primary text-primary-foreground" : "bg-card"}`}>
        {editorial ? <><div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-64 -z-10 size-[38rem] rounded-full border border-primary-foreground/15" /><div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-40 -z-10 size-[27rem] rounded-full border border-primary-foreground/15" /></> : null}
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1fr_0.8fr] lg:items-center lg:gap-14 lg:py-24">
          <div className="max-w-3xl">
            <Badge variant="secondary" className="mb-5 rounded-full">{page.eyebrow}</Badge>
            <h1 className="text-balance text-4xl leading-[1.08] font-semibold tracking-tight sm:text-5xl lg:text-6xl">{page.title}</h1>
            <p className={`mt-5 max-w-2xl text-lg leading-8 ${editorial ? "text-primary-foreground/80" : "text-muted-foreground"}`}>{page.summary}</p>
            {draft ? <p className="mt-5 text-sm text-muted-foreground">Pre-launch working draft · Updated 28 November 2026</p> : null}
          </div>
          {editorial ? <div className="group relative mx-auto aspect-[4/3] w-full max-w-lg overflow-hidden rounded-3xl border border-primary-foreground/20 shadow-2xl shadow-black/15">
            <Image src="/community-workshop.png" alt="Business owners sharing ideas around a table" fill sizes="(max-width: 1024px) 100vw, 40vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/70 via-foreground/5 to-transparent" />
            <p className="absolute inset-x-0 bottom-0 p-5 text-lg font-semibold text-white sm:p-7">Good business starts with good people.</p>
          </div> : null}
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-5 pt-10 sm:px-8 sm:pt-14">
      {draft ? <Alert className="mb-8 border-primary/25 bg-accent/40"><FileText /><AlertTitle>Working draft — not final legal terms</AlertTitle><AlertDescription>HBN has not confirmed its operating entity, legal and privacy contacts, all service providers, retention practices, or final operating policies. These pages describe planned direction and must be reviewed against the live service before they are used as member terms.</AlertDescription></Alert> : null}
      {editorial ? <div className="mb-10 grid gap-3 sm:grid-cols-3">{["Relationships built on trust", "Knowledge shared openly", "Progress made together"].map((item, index) => <div key={item} className="reveal-up rounded-2xl border bg-card p-5 shadow-sm"><span className="mb-3 flex size-9 items-center justify-center rounded-xl bg-accent text-sm font-semibold text-primary">0{index + 1}</span><p className="font-medium">{item}</p></div>)}</div> : null}
      <div className={`grid gap-4 ${editorial ? "lg:grid-cols-2" : ""}`}>
        {page.sections.map((section, index) => <Card key={section.title} className="group rounded-2xl border-border/80 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-primary/5"><CardContent className="p-5 sm:p-7"><div className="flex gap-4"><span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent text-xs font-semibold text-primary transition-transform duration-300 group-hover:rotate-3 group-hover:scale-105">{String(index + 1).padStart(2, "0")}</span><div className="min-w-0"><h2 className="text-lg font-semibold tracking-tight">{section.title}</h2>{section.paragraphs?.length ? <div className="mt-3 flex flex-col gap-3 text-sm leading-7 text-muted-foreground">{section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div> : null}{section.bullets ? <ul className="mt-4 flex list-disc flex-col gap-2 pl-5 text-sm leading-6 text-muted-foreground">{section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul> : null}</div></div></CardContent></Card>)}
      </div>
      {editorial ? <section className="mt-12 overflow-hidden rounded-3xl bg-primary p-7 text-primary-foreground sm:p-10 lg:flex lg:items-center lg:justify-between lg:gap-10"><div className="max-w-2xl"><p className="text-sm font-semibold tracking-[0.15em] uppercase text-primary-foreground/70">A stronger network, together</p><h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Bring your experience. Find new ways to grow.</h2><p className="mt-3 leading-7 text-primary-foreground/80">Take the next step and explore how you can take part in the HBN community.</p></div><Link href="/register" className="mt-6 inline-flex w-fit items-center gap-2 rounded-lg bg-primary-foreground px-4 py-3 text-sm font-semibold text-primary transition-transform hover:-translate-y-0.5 lg:mt-0">Get started<ArrowRight className="size-4" /></Link></section> : null}
      {draft ? <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 border-t pt-6 text-sm">{legalLinks.map((link) => <Link key={link.href} className="inline-flex items-center gap-1 text-primary hover:underline" href={link.href}>{link.label}<ArrowRight /></Link>)}</div> : null}
      </div>
    </main>
  )
}

export const legalLinks = [
  { href: "/legal", label: "Legal Centre" },
  { href: "/privacy-policy", label: "Privacy Notice" },
  { href: "/terms-of-service", label: "Terms of Use" },
  { href: "/community-guidelines", label: "Community Guidelines" },
  { href: "/advertising-policy", label: "Advertising Policy" },
  { href: "/cookie-policy", label: "Cookie Notice" },
]

export function SiteFooter() {
  return <footer className="border-t bg-card">
    <div className="mx-auto max-w-7xl px-5 pt-12 pb-6 sm:px-8 sm:pt-16">
      <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_0.8fr_1fr]">
        <div>
          <Link href="/" className="group inline-flex items-center gap-3"><Image src="/hbn-logo.jpg" alt="" width={42} height={42} className="size-10 rounded-full object-cover transition-transform duration-300 group-hover:rotate-6" /><span className="font-semibold tracking-tight">Hindu Business Network</span></Link>
          <p className="mt-4 max-w-sm text-sm leading-6 text-muted-foreground">A community for business owners and professionals to connect, share experience, and grow together.</p>
          <Link href="/about" className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">Our purpose<ArrowRight className="size-4" /></Link>
        </div>
        <nav aria-label="Explore HBN" className="flex flex-col items-start gap-3 text-sm"><h2 className="mb-1 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">Explore</h2><Link href="/#spaces" className="hover:text-primary">Member spaces</Link><Link href="/#how-it-works" className="hover:text-primary">How it works</Link><Link href="/about" className="hover:text-primary">About HBN</Link><Link href="/membership" className="hover:text-primary">Membership</Link></nav>
        <nav aria-label="Membership links" className="flex flex-col items-start gap-3 text-sm"><h2 className="mb-1 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">Your account</h2><Link href="/login" className="hover:text-primary">Member sign in</Link><Link href="/register" className="hover:text-primary">Create an account</Link><Link href="/membership" className="hover:text-primary">Membership overview</Link></nav>
        <nav aria-label="Policies and support" className="flex flex-col items-start gap-3 text-sm"><h2 className="mb-1 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">Information</h2>{legalLinks.slice(0, 4).map((link) => <Link key={link.href} href={link.href} className="hover:text-primary">{link.label}</Link>)}<Link href="/legal" className="font-medium text-primary hover:underline">All policies</Link></nav>
      </div>
      <div className="mt-12 flex flex-col gap-3 border-t pt-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between"><p>© {new Date().getFullYear()} Hindu Business Network. Building together.</p><p>Designed around connection, trust, and shared progress.</p></div>
    </div>
  </footer>
}
