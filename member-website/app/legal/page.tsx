import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, FileText } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { SiteFooter } from "@/components/site/legal-document"

export const metadata: Metadata = { title: "Legal Centre | HBN", description: "Pre-launch legal and policy drafts for Hindu Business Network.", robots: { index: false, follow: true } }

const documents = [
  ["/privacy-policy", "Privacy Notice", "Current public-site behavior and planned member privacy topics."],
  ["/terms-of-service", "Terms of Use", "Working terms for the public site and open membership topics."],
  ["/community-guidelines", "Community Guidelines", "Proposed standards for respectful member participation."],
  ["/advertising-policy", "Advertising Policy", "Planned standards for any future sponsored placements."],
  ["/cookie-policy", "Cookie and Storage Notice", "Current app-source settings and planned browser storage disclosures."],
]

export default function LegalCentrePage() {
  return <><main className="mx-auto min-h-[70vh] max-w-6xl px-5 py-14 sm:px-8 sm:py-20"><Badge variant="secondary" className="mb-5 rounded-full">HBN · LEGAL CENTRE</Badge><h1 className="max-w-3xl text-balance text-4xl font-semibold tracking-tight sm:text-6xl">Clarity is part of trust.</h1><p className="mt-5 max-w-2xl text-lg leading-8 text-muted-foreground">Find the current policy drafts in one place. Each page separates what this public site does today from features still planned for the member platform.</p><p className="mt-4 text-sm text-muted-foreground">Pre-launch drafts · Updated 28 November 2026</p>
    <Alert className="my-9 border-primary/25 bg-accent/40"><FileText /><AlertTitle>These documents are not final terms</AlertTitle><AlertDescription>HBN has not opened member registration, payments, or advertising. The operating entity, legal and privacy contacts, service providers, and operational policies still need confirmation. These pages must be completed and reviewed before use as member agreements.</AlertDescription></Alert>
    <section aria-label="Policy documents" className="grid gap-4 sm:grid-cols-2">{documents.map(([href, title, description], index) => <Link href={href} key={href}><Card className="h-full rounded-2xl transition-shadow hover:shadow-md"><CardContent className="flex h-full flex-col p-6"><span className="mb-6 flex size-10 items-center justify-center rounded-full bg-accent text-sm font-semibold text-primary">0{index + 1}</span><h2 className="text-xl font-semibold">{title}</h2><p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground">{description}</p><span className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-primary">Read draft<ArrowRight /></span></CardContent></Card></Link>)}</section>
    <section className="mt-12 rounded-2xl border bg-card p-6 sm:p-8"><h2 className="text-xl font-semibold">Before member onboarding or paid features</h2><p className="mt-3 max-w-3xl leading-7 text-muted-foreground">HBN must confirm its operating entity and contacts, assess applicable requirements with qualified counsel, document actual providers and data flows, operationalize privacy and moderation requests, and settle membership and advertising terms before those services launch.</p><p className="mt-4 text-sm leading-6 text-muted-foreground">These drafts are not legal advice and their inclusion does not establish compliance. See the project’s legal readiness checklist for the open launch items and official starting references.</p></section>
    </main><SiteFooter /></>
}
