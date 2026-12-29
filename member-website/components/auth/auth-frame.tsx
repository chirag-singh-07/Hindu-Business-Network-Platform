import Image from "next/image"
import Link from "next/link"
import type { ReactNode } from "react"
import { ArrowLeft, ArrowRight, HeartHandshake, ShieldCheck } from "lucide-react"
import { ThemeControl } from "@/components/site/theme-control"

export function AuthFrame({ children, mode }: { children: ReactNode; mode: "login" | "register" | "recovery" }) {
  const titles = {
    login: "Welcome back to your network.",
    register: "Good people make business better.",
    recovery: "A secure way back to your account.",
  }

  return (
    <main className="grid min-h-[calc(100svh-11rem)] bg-background lg:grid-cols-[0.9fr_1.1fr]">
      <aside className="relative hidden overflow-hidden bg-primary px-10 py-10 text-primary-foreground lg:flex lg:flex-col lg:justify-between xl:px-16">
        <div className="absolute -right-40 top-20 size-[34rem] rounded-full border border-primary-foreground/10" />
        <div className="absolute -right-20 top-40 size-[24rem] rounded-full border border-primary-foreground/10" />
        <Link href="/" className="relative flex items-center gap-3">
          <Image src="/hbn-logo.jpg" alt="" width={48} height={48} className="size-12 rounded-full border border-white/30 object-cover" priority />
          <span className="font-semibold tracking-tight">Hindu Business Network</span>
        </Link>
        <div className="relative max-w-xl py-16">
          <span className="mb-7 flex size-14 items-center justify-center rounded-2xl bg-white/15"><HeartHandshake /></span>
          <p className="mb-4 text-sm font-medium uppercase tracking-[0.18em] text-primary-foreground/75">Your community. Your next chapter.</p>
          <h1 className="text-5xl leading-[1.08] font-semibold tracking-tight xl:text-6xl">{titles[mode]}</h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-primary-foreground/80">Meet business owners, share your experience, and find opportunities to grow through trusted connections.</p>
          <div className="mt-10 flex items-center gap-3 text-sm text-primary-foreground/80"><ShieldCheck />Built around trust, respect, and shared progress.</div>
        </div>
        <div className="relative flex justify-between text-xs text-primary-foreground/70"><Link href="/">← Back to HBN</Link><span>© {new Date().getFullYear()} HBN</span></div>
      </aside>
      <section className="flex min-h-screen flex-col px-5 py-6 sm:px-10 lg:px-14 xl:px-24">
        <div className="flex items-center justify-between gap-3 lg:justify-end">
          <Link href="/" className="flex items-center gap-2 text-sm text-muted-foreground lg:hidden"><Image src="/hbn-logo.jpg" alt="" width={36} height={36} className="size-9 rounded-full object-cover" />Hindu Business Network</Link>
          <Link href="/" className="hidden items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground lg:flex"><ArrowLeft />Back to home</Link>
          <ThemeControl />
        </div>
        <div className={`mx-auto flex w-full flex-1 flex-col justify-center py-12 ${mode === "register" ? "max-w-md sm:max-w-xl lg:max-w-2xl" : "max-w-md"}`}>{children}</div>
        <div className="flex justify-center gap-5 text-xs text-muted-foreground"><Link href="/privacy-policy" className="hover:text-foreground">Privacy</Link><Link href="/terms-of-service" className="hover:text-foreground">Terms</Link><Link href="/legal" className="hover:text-foreground">Legal centre</Link></div>
      </section>
    </main>
  )
}

export function AuthHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <div className="mb-8"><p className="mb-3 text-sm font-semibold text-primary">{eyebrow}</p><h2 className="text-3xl font-semibold tracking-tight">{title}</h2><p className="mt-2 leading-6 text-muted-foreground">{description}</p></div>
}

export function AuthFooterLink({ children, href, label }: { children: ReactNode; href: string; label: string }) {
  return <p className="mt-7 text-center text-sm text-muted-foreground">{children} <Link className="font-semibold text-primary hover:underline" href={href}>{label}<ArrowRight className="ml-1 inline size-4" /></Link></p>
}
