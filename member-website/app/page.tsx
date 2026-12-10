import Image from "next/image"
import Link from "next/link"
import { ArrowRight, BriefcaseBusiness, Compass, Handshake, MessageCircle, Search, UsersRound } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { SiteFooter } from "@/components/site/legal-document"

const spaces = [
  { icon: UsersRound, title: "Member directory", description: "Find people and businesses across the network.", label: "Explore members" },
  { icon: BriefcaseBusiness, title: "Business profiles", description: "Share what you do and discover trusted services.", label: "View businesses" },
  { icon: MessageCircle, title: "Community feed", description: "Keep up with updates, ideas, and opportunities.", label: "Join the conversation" },
]

export default function HomePage() {
  return (
    <main className="min-h-screen">
      <header className="border-b bg-card/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-5 py-4 sm:px-8">
          <Link href="/" aria-label="Hindu Business Network home" className="flex items-center gap-3">
            <Image src="/hbn-logo.jpg" alt="HBN" width={44} height={44} className="size-11 rounded-full object-cover" priority />
            <span className="text-sm font-semibold tracking-tight sm:text-base">Hindu Business Network</span>
          </Link>
          <nav aria-label="Main navigation" className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
            <Link href="/how-it-works" className="transition-colors hover:text-foreground">How it works</Link>
            <Link href="/about" className="transition-colors hover:text-foreground">About HBN</Link>
            <Link href="/membership" className="transition-colors hover:text-foreground">Membership</Link>
          </nav>
          <details className="relative md:hidden">
            <summary className="cursor-pointer list-none rounded-lg border px-3 py-2 text-sm font-medium">Menu</summary>
            <nav aria-label="Mobile navigation" className="absolute right-0 top-full mt-2 grid min-w-48 gap-1 rounded-xl border bg-popover p-2 text-sm shadow-lg">
              <Link href="/how-it-works" className="rounded-lg px-3 py-2 hover:bg-muted">How it works</Link>
              <Link href="/about" className="rounded-lg px-3 py-2 hover:bg-muted">About HBN</Link>
              <Link href="/membership" className="rounded-lg px-3 py-2 hover:bg-muted">Membership</Link>
              <Link href="/legal" className="rounded-lg px-3 py-2 hover:bg-muted">Legal centre</Link>
            </nav>
          </details>
          <div className="flex items-center gap-2">
            <Button variant="ghost" render={<Link href="/login" />}>Log in</Button>
            <Button render={<Link href="/register" />}>Become a member<ArrowRight data-icon="inline-end" /></Button>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden border-b bg-card">
        <div className="pointer-events-none absolute -right-28 -top-36 size-[34rem] rounded-full bg-primary/5 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl gap-14 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="max-w-2xl">
            <Badge variant="secondary" className="mb-6 gap-2 rounded-full px-3 py-1"><span className="size-2 rounded-full bg-primary" /> A community built on connection</Badge>
            <h1 className="text-balance text-4xl leading-[1.08] font-semibold tracking-tight sm:text-6xl">Good business starts with <span className="text-primary">good people.</span></h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-muted-foreground">Meet business owners, share what you are building, and grow through a network grounded in trust and community.</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Button size="lg" render={<Link href="/register" />}>Join the network<ArrowRight data-icon="inline-end" /></Button>
              <Button size="lg" variant="outline" render={<Link href="#spaces" />}>Explore the community<Compass data-icon="inline-end" /></Button>
            </div>
            <div className="mt-10 flex items-center gap-3 text-sm text-muted-foreground">
              <div className="flex -space-x-2"><Avatar className="size-9 border-2 border-card"><AvatarFallback className="bg-accent text-accent-foreground">A</AvatarFallback></Avatar><Avatar className="size-9 border-2 border-card"><AvatarFallback className="bg-secondary text-secondary-foreground">R</AvatarFallback></Avatar><Avatar className="size-9 border-2 border-card"><AvatarFallback className="bg-muted">M</AvatarFallback></Avatar></div>
              <span>A place to connect, contribute, and grow together</span>
            </div>
          </div>

          <Card className="mx-auto w-full max-w-lg rounded-3xl border-border/70 shadow-xl shadow-orange-950/5">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between"><Badge variant="outline" className="rounded-full">Your member space</Badge><span className="flex size-10 items-center justify-center rounded-full bg-accent text-primary"><Handshake /></span></div>
              <CardTitle className="pt-3 text-2xl">A network that moves with you</CardTitle>
              <CardDescription>Everything you need to take part in the community.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex items-center gap-4 rounded-xl bg-muted/70 p-4"><span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-card text-primary shadow-sm"><Search /></span><div><p className="font-medium">Find your people</p><p className="text-sm text-muted-foreground">Discover members by business and location.</p></div></div>
              <div className="flex items-center gap-4 rounded-xl bg-muted/70 p-4"><span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-card text-primary shadow-sm"><Handshake /></span><div><p className="font-medium">Build real connections</p><p className="text-sm text-muted-foreground">Create relationships that help everyone grow.</p></div></div>
              <Separator />
              <div className="flex items-center justify-between text-sm"><span className="text-muted-foreground">Made for shared progress</span><span className="font-medium text-primary">Together, we grow <ArrowRight className="ml-1 inline size-4" /></span></div>
            </CardContent>
          </Card>
        </div>
      </section>

      <section id="spaces" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div><Badge variant="secondary" className="mb-4 rounded-full">The member experience</Badge><h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Your next opportunity can start here.</h2></div>
          <p className="max-w-md text-muted-foreground">A welcoming space to meet, learn from, and support people building businesses in the community.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {spaces.map(({ icon: Icon, title, description, label }) => <Card key={title} className="group rounded-2xl transition-shadow hover:shadow-md"><CardHeader><span className="mb-2 flex size-11 items-center justify-center rounded-xl bg-accent text-primary"><Icon /></span><CardTitle>{title}</CardTitle><CardDescription className="leading-6">{description}</CardDescription></CardHeader><CardContent><Button variant="link" className="h-auto p-0" render={<Link href="/register" />}>{label}<ArrowRight data-icon="inline-end" /></Button></CardContent></Card>)}
        </div>
      </section>

      <section id="about" className="border-y bg-card">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-14 sm:px-8 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl"><p className="font-medium text-primary">A stronger network, together</p><h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Bring your experience. Find new ways to grow.</h2></div>
          <Button size="lg" render={<Link href="/register" />}>Get started<ArrowRight data-icon="inline-end" /></Button>
        </div>
      </section>
      <SiteFooter />
    </main>
  )
}
