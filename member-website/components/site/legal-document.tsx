import Link from "next/link"
import { ArrowLeft, ArrowRight, FileText } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import type { SitePage } from "@/lib/site-content"

export function ContentPage({ page, draft = false }: { page: SitePage; draft?: boolean }) {
  return (
    <main className="mx-auto min-h-[70vh] w-full max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
      <Link href="/" className="mb-10 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft />Back to HBN</Link>
      <header className="mb-10 max-w-3xl">
        <Badge variant="secondary" className="mb-4 rounded-full">{page.eyebrow}</Badge>
        <h1 className="text-balance text-4xl font-semibold tracking-tight sm:text-5xl">{page.title}</h1>
        <p className="mt-5 text-lg leading-8 text-muted-foreground">{page.summary}</p>
        {draft ? <p className="mt-5 text-sm text-muted-foreground">Pre-launch working draft · Updated 28 November 2026</p> : null}
      </header>
      {draft ? <Alert className="mb-8 border-primary/25 bg-accent/40"><FileText /><AlertTitle>Working draft — not final legal terms</AlertTitle><AlertDescription>HBN has not confirmed its operating entity, legal and privacy contacts, all service providers, retention practices, or final operating policies. These pages describe planned direction and must be reviewed against the live service before they are used as member terms.</AlertDescription></Alert> : null}
      <div className="grid gap-4">
        {page.sections.map((section, index) => <Card key={section.title} className="rounded-2xl border-border/80 shadow-none"><CardContent className="p-5 sm:p-7"><div className="flex gap-4"><span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-primary">{String(index + 1).padStart(2, "0")}</span><div className="min-w-0"><h2 className="text-lg font-semibold tracking-tight">{section.title}</h2>{section.paragraphs?.length ? <div className="mt-3 flex flex-col gap-3 text-sm leading-7 text-muted-foreground">{section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div> : null}{section.bullets ? <ul className="mt-4 flex list-disc flex-col gap-2 pl-5 text-sm leading-6 text-muted-foreground">{section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul> : null}</div></div></CardContent></Card>)}
      </div>
      {draft ? <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 border-t pt-6 text-sm">{legalLinks.map((link) => <Link key={link.href} className="inline-flex items-center gap-1 text-primary hover:underline" href={link.href}>{link.label}<ArrowRight /></Link>)}</div> : null}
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
  return <footer className="border-t bg-card"><div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between"><div><Link href="/" className="font-semibold">Hindu Business Network</Link><p className="mt-1 text-sm text-muted-foreground">A community for connection and shared growth.</p></div><nav aria-label="Legal links" className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">{legalLinks.map((link) => <Link key={link.href} href={link.href} className="hover:text-foreground">{link.label}</Link>)}</nav><p className="text-xs text-muted-foreground">© {new Date().getFullYear()} HBN</p></div></footer>
}
