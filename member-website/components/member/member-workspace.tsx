"use client"

import Link from "next/link"
import Image from "next/image"
import { useRef, useState, type FormEvent, type ChangeEvent } from "react"
import { ArrowRight, ArrowUpRight, Bookmark, BriefcaseBusiness, Camera, Check, Compass, Heart, ImagePlus, Lightbulb, MessageCircle, MoreHorizontal, Plus, Send, ShieldCheck, Sparkles, Users, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

type View = "feed" | "profile" | "followers"
type PreviewPost = { id: number; text: string; image?: string; time: string }

const navItems = [
  { href: "/member", label: "Home feed", icon: Compass, key: "feed" as View },
  { href: "/member/profile", label: "My profile", icon: Users, key: "profile" as View },
  { href: "/member/followers", label: "Followers", icon: Heart, key: "followers" as View },
]

function InitialAvatar({ name = "Your profile", size = "md" }: { name?: string; size?: "sm" | "md" | "lg" }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "H"
  return <div aria-label={name} className={`grid shrink-0 place-items-center rounded-full bg-primary/10 font-semibold text-primary ring-1 ring-primary/15 ${size === "sm" ? "size-9 text-xs" : size === "lg" ? "size-20 text-xl" : "size-11 text-sm"}`}>{initials}</div>
}

function MemberNav({ active }: { active: View }) {
  return <nav aria-label="Member workspace" className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
    {navItems.map(({ href, label, icon: Icon, key }) => <Link key={key} href={href} aria-current={active === key ? "page" : undefined} className={`flex min-w-max items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${active === key ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}><Icon className="size-[18px]" />{label}{key === "followers" && <span className="ml-auto rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">—</span>}</Link>)}
  </nav>
}

function Sidebar({ active }: { active: View }) {
  return <aside className="hidden lg:block">
    <div className="sticky top-7 space-y-6">
      <Link href="/member" className="flex items-center gap-3 px-3 py-2" aria-label="Hindu Business Network member home"><Image src="/hbn-logo.jpg" alt="" width={42} height={42} className="size-10 rounded-full object-cover ring-2 ring-primary/10" /><span><span className="block text-sm font-bold tracking-tight">HBN</span><span className="block text-[10px] font-medium tracking-[0.14em] text-muted-foreground uppercase">Member space</span></span></Link>
      <MemberNav active={active} />
      <Link href="/member#composer" className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary/90"><Plus className="size-4" /> Create a post</Link>
      <div className="space-y-1 border-t border-border/70 pt-4"><p className="px-3 pb-2 text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">Discover HBN</p><Link href="/#spaces" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground"><Compass className="size-[18px]" /> Explore the network</Link><Link href="/membership" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground"><BriefcaseBusiness className="size-[18px]" /> Membership</Link></div>
      <div className="rounded-2xl border border-primary/10 bg-gradient-to-br from-orange-50 to-white p-4"><div className="flex size-9 items-center justify-center rounded-xl bg-white text-primary shadow-sm"><ShieldCheck className="size-4" /></div><p className="mt-3 text-sm font-semibold">A network built on trust</p><p className="mt-1 text-xs leading-5 text-muted-foreground">Share generously. Respect each member’s privacy.</p><Link href="/community-guidelines" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">Community guidelines <ArrowRight className="size-3.5" /></Link></div>
    </div>
  </aside>
}

function RightRail() {
  return <aside className="hidden xl:block"><div className="sticky top-7 space-y-5">
    <Card className="overflow-hidden border-border/70 shadow-sm"><div className="h-14 bg-gradient-to-r from-orange-100 via-amber-50 to-orange-50" /><CardContent className="-mt-7 p-4"><div className="flex items-end justify-between"><InitialAvatar size="lg" /><span className="mb-1 rounded-full bg-white px-2 py-1 text-[10px] font-semibold text-primary shadow-sm">MEMBER</span></div><h2 className="mt-3 text-sm font-semibold">Your HBN profile</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">Add a short introduction so the community can get to know you.</p><Link href="/member/profile" className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-primary/20 bg-accent/50 px-3 py-2 text-xs font-semibold text-primary transition hover:bg-accent">Complete profile <ArrowUpRight className="size-3.5" /></Link></CardContent></Card>
    <section aria-labelledby="suggestions-heading" className="rounded-2xl border border-border/70 bg-card p-4 shadow-sm"><div className="flex items-center justify-between gap-2"><h2 id="suggestions-heading" className="text-sm font-semibold">Suggested for you</h2><span className="text-[10px] font-medium text-muted-foreground">HBN</span></div><div className="mt-4 flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-orange-100 text-primary"><Users className="size-4" /></span><div><p className="text-xs font-semibold">Member discovery is on its way</p><p className="mt-1 text-xs leading-5 text-muted-foreground">We’ll show real member suggestions when discovery is available.</p></div></div><Link href="/member/followers" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">View network status <ArrowRight className="size-3.5" /></Link></section>
    <section className="px-1"><h2 className="text-xs font-semibold text-foreground">A little inspiration</h2><p className="mt-2 text-xs leading-5 text-muted-foreground">What is one useful lesson you’ve learned while building your business? Your experience could help someone else.</p><Link href="/member#composer" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">Share your lesson <ArrowRight className="size-3.5" /></Link></section>
    <p className="px-1 text-[10px] leading-5 text-muted-foreground">HBN member space · Built for thoughtful business connections</p>
  </div></aside>
}

function Composer({ onCreate }: { onCreate: (text: string, image?: string) => void }) {
  const [text, setText] = useState("")
  const [image, setImage] = useState("")
  const [imageName, setImageName] = useState("")
  const [notice, setNotice] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)
  function chooseImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      setNotice("Choose an image under 5 MB. Image previews stay on this device and are not uploaded.")
      event.target.value = ""
      return
    }
    const reader = new FileReader()
    reader.onload = () => { setImage(String(reader.result ?? "")); setImageName(file.name); setNotice("Preview only — image storage and publishing are not enabled yet.") }
    reader.readAsDataURL(file)
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!text.trim()) return
    onCreate(text.trim(), image || undefined)
    setText(""); setImage(""); setImageName(""); setNotice("Draft added to this page preview. It hasn’t been published or saved.")
    if (inputRef.current) inputRef.current.value = ""
  }
  return <Card id="composer" className="scroll-mt-24 overflow-hidden border-border/70 shadow-sm"><CardContent className="p-4 sm:p-5"><form onSubmit={submit}>
    <div className="flex items-start gap-3"><InitialAvatar /><div className="min-w-0 flex-1"><label htmlFor="post-text" className="sr-only">Write a post</label><textarea id="post-text" value={text} onChange={(event) => setText(event.target.value)} maxLength={2000} rows={3} placeholder="Share an idea, a question, or a win with the community…" className="w-full resize-y rounded-xl border border-transparent bg-muted/55 p-3 text-sm leading-6 outline-none transition focus:border-primary/30 focus:bg-background focus:ring-3 focus:ring-primary/10 placeholder:text-muted-foreground" /><div className="mt-2 flex flex-wrap items-center justify-between gap-3"><div className="flex flex-wrap items-center gap-2"><input ref={inputRef} type="file" accept="image/*" onChange={chooseImage} className="sr-only" id="post-image" /><Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()}><ImagePlus data-icon="inline-start" /> Add image</Button><span className="text-xs text-muted-foreground">Text posts can be drafted here</span></div><Button type="submit" size="sm" disabled={!text.trim()}><Send data-icon="inline-start" /> Preview post</Button></div></div></div>
    {image && <div className="relative mt-4 overflow-hidden rounded-xl border border-border"><Image src={image} alt={`Local preview: ${imageName}`} width={960} height={640} unoptimized className="max-h-72 w-full object-cover" /><button type="button" onClick={() => { setImage(""); setImageName(""); if (inputRef.current) inputRef.current.value = "" }} aria-label="Remove image preview" className="absolute top-2 right-2 rounded-full bg-background/90 p-2 text-foreground shadow hover:bg-background"><X className="size-4" /></button><div className="bg-muted/70 px-3 py-2 text-xs text-muted-foreground">Local preview only · not uploaded</div></div>}
    {notice && <p aria-live="polite" className="mt-3 text-xs leading-5 text-muted-foreground">{notice}</p>}
  </form></CardContent></Card>
}

function PreviewPostCard({ post }: { post: PreviewPost }) {
  return <Card className="overflow-hidden border-border/70 shadow-sm"><CardContent className="p-4 sm:p-5"><div className="flex items-start gap-3"><InitialAvatar /><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><div><p className="text-sm font-semibold">Your preview post</p><p className="mt-0.5 text-xs text-muted-foreground">{post.time} · Only visible in this browser preview</p></div><MoreHorizontal className="size-5 text-muted-foreground" /></div><p className="mt-4 whitespace-pre-wrap text-sm leading-7">{post.text}</p></div></div>{post.image && <Image src={post.image} alt="Attached local post preview" width={960} height={640} unoptimized className="mt-4 max-h-96 w-full rounded-xl object-cover" />}<div className="mt-4 flex flex-wrap items-center gap-4 border-t border-border/70 pt-3 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1.5"><Heart className="size-4" /> Like</span><span className="inline-flex items-center gap-1.5"><MessageCircle className="size-4" /> Comment</span><span className="inline-flex items-center gap-1.5"><Bookmark className="size-4" /> Save</span><span className="ml-auto rounded-full bg-accent px-2.5 py-1 text-[10px] font-medium text-accent-foreground">Preview</span></div></CardContent></Card>
}

function SamplePostCard() {
  return <Card className="overflow-hidden border-border/70 shadow-sm"><CardContent className="p-4 sm:p-5"><div className="flex items-center gap-3"><Image src="/hbn-logo.jpg" alt="HBN" width={40} height={40} className="size-10 rounded-full object-cover ring-2 ring-primary/10" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">HBN community</p><p className="text-xs text-muted-foreground">Example post · Preview content</p></div><span className="rounded-full bg-accent px-2.5 py-1 text-[10px] font-semibold text-accent-foreground">SAMPLE</span></div></CardContent><Image src="/community-workshop.png" alt="Business owners sharing ideas around a table" width={960} height={620} className="max-h-[440px] w-full object-cover" /><CardContent className="p-4 sm:p-5"><div className="flex items-center gap-4 text-muted-foreground"><span className="inline-flex items-center gap-1.5 text-xs"><Heart className="size-5" /> Like</span><span className="inline-flex items-center gap-1.5 text-xs"><MessageCircle className="size-5" /> Comment</span><span className="ml-auto"><Bookmark className="size-5" /></span></div><p className="mt-4 text-sm leading-6"><span className="font-semibold">HBN community </span>What is one lesson from your business journey that you wish you had known earlier? Sharing experience can help someone else take their next step.</p><p className="mt-3 text-[11px] leading-5 text-muted-foreground">This example shows the feed layout. It is not a live community post.</p></CardContent></Card>
}

function Feed({ posts, onCreate }: { posts: PreviewPost[]; onCreate: (text: string, image?: string) => void }) {
  return <>
    <div className="mb-5 flex items-end justify-between"><div><p className="text-[11px] font-semibold tracking-[0.16em] text-primary uppercase">HBN member community</p><h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Community feed</h1><p className="mt-1 text-sm text-muted-foreground">Ideas, experience, and progress shared together.</p></div><span className="hidden rounded-full border border-primary/15 bg-accent/50 px-3 py-1.5 text-xs font-semibold text-primary sm:inline-flex"><Sparkles className="mr-1.5 size-3.5" /> A space to grow</span></div>
    <section aria-label="Conversation starters" className="mb-5 flex gap-3 overflow-x-auto rounded-2xl border border-border/70 bg-card p-4 shadow-sm sm:gap-5"><a href="#composer" className="flex min-w-[82px] flex-col items-center gap-2 text-center"><span className="grid size-14 place-items-center rounded-full bg-gradient-to-br from-amber-100 to-orange-200 p-1 text-primary ring-2 ring-orange-100 ring-offset-2 ring-offset-card"><span className="grid size-full place-items-center rounded-full bg-white"><Plus className="size-5" /></span></span><span className="text-[11px] font-medium">Say hello</span></a><a href="#composer" className="flex min-w-[82px] flex-col items-center gap-2 text-center"><span className="grid size-14 place-items-center rounded-full bg-gradient-to-br from-orange-200 to-rose-100 p-1 text-primary ring-2 ring-orange-100 ring-offset-2 ring-offset-card"><span className="grid size-full place-items-center rounded-full bg-white"><Lightbulb className="size-5" /></span></span><span className="text-[11px] font-medium">Share an idea</span></a><a href="#composer" className="flex min-w-[82px] flex-col items-center gap-2 text-center"><span className="grid size-14 place-items-center rounded-full bg-gradient-to-br from-yellow-100 to-orange-200 p-1 text-primary ring-2 ring-orange-100 ring-offset-2 ring-offset-card"><span className="grid size-full place-items-center rounded-full bg-white"><MessageCircle className="size-5" /></span></span><span className="text-[11px] font-medium">Ask the network</span></a><Link href="/member/profile" className="flex min-w-[82px] flex-col items-center gap-2 text-center"><span className="grid size-14 place-items-center rounded-full bg-gradient-to-br from-orange-300 to-amber-100 p-1 ring-2 ring-orange-100 ring-offset-2 ring-offset-card"><InitialAvatar size="sm" /></span><span className="text-[11px] font-medium">Your profile</span></Link></section>
    <div className="mb-3 flex items-center gap-2 px-1"><span className="grid size-8 place-items-center rounded-lg bg-accent text-primary"><MessageCircle className="size-4" /></span><div><h2 className="text-sm font-semibold">Create a post</h2><p className="text-xs text-muted-foreground">Share a text update or add an image preview</p></div></div>
    <Composer onCreate={onCreate} />
    <section className="mt-6 space-y-4"><div className="flex items-center justify-between gap-3 px-1"><div><h2 className="text-base font-semibold">Recent posts</h2><p className="mt-0.5 text-xs text-muted-foreground">A look at how your community feed will appear</p></div><span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground"><Compass className="size-3.5" /> Latest</span></div>
      {posts.map((post) => <PreviewPostCard key={post.id} post={post} />)}
      <SamplePostCard />
    </section>
    <p className="mt-5 rounded-xl bg-muted/60 px-4 py-3 text-xs leading-5 text-muted-foreground">Preview mode: drafts and selected images stay in this page session. Posts are not sent to the backend or saved.</p>
  </>
}

function Profile() {
  const [saved, setSaved] = useState(false)
  return <>
    <div className="mb-5"><p className="text-xs font-semibold tracking-[0.18em] text-primary uppercase">Your presence</p><h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">My profile</h1><p className="mt-1 text-sm text-muted-foreground">Introduce yourself to the HBN community.</p></div>
    <div className="mb-4 flex gap-2 overflow-x-auto lg:hidden"><MemberNav active="profile" /></div>
    <Card className="overflow-hidden border-border/70 shadow-sm"><div className="h-32 bg-[radial-gradient(ellipse_at_top_right,rgba(249,115,22,.25),transparent_45%),linear-gradient(115deg,#fff7ed,#ffedd5_55%,#fef3c7)] sm:h-44" /><CardContent className="px-5 pb-6 sm:px-8"><div className="-mt-10 flex flex-wrap items-end justify-between gap-4"><InitialAvatar size="lg" /><span className="mb-1 rounded-full bg-muted px-3 py-1.5 text-xs text-muted-foreground">Member profile</span></div><div className="mt-5"><h2 className="text-xl font-semibold">Your name</h2><p className="mt-1 text-sm text-muted-foreground">Add a headline about what you do</p></div><div className="mt-6 grid gap-4 rounded-xl bg-muted/45 p-4 sm:grid-cols-2"><div className="flex items-center gap-3"><BriefcaseBusiness className="size-4 text-primary" /><div><p className="text-xs text-muted-foreground">Business</p><p className="text-sm font-medium">Add your business profile</p></div></div><div className="flex items-center gap-3"><Users className="size-4 text-primary" /><div><p className="text-xs text-muted-foreground">Community connections</p><p className="text-sm font-medium">Counts appear when available</p></div></div></div>
      <form onSubmit={(event) => { event.preventDefault(); setSaved(true) }} className="mt-7 space-y-5"><div><label htmlFor="profile-name" className="mb-2 block text-sm font-medium">Display name</label><input id="profile-name" placeholder="How members should address you" className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition focus:ring-3 focus:ring-ring/30" /></div><div><label htmlFor="profile-headline" className="mb-2 block text-sm font-medium">Headline</label><input id="profile-headline" placeholder="Your role, business, or area of expertise" className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition focus:ring-3 focus:ring-ring/30" /></div><div><label htmlFor="profile-bio" className="mb-2 block text-sm font-medium">About you</label><textarea id="profile-bio" rows={4} placeholder="Share a little about your work and what you hope to find in the community." className="w-full rounded-lg border border-input bg-background p-3 text-sm leading-6 outline-none transition focus:ring-3 focus:ring-ring/30" /></div><div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4"><p className="max-w-md text-xs leading-5 text-muted-foreground">Profile edits will be saved after secure member profile access is connected.</p><Button type="submit"><Check data-icon="inline-start" /> Save preview</Button></div>{saved && <p role="status" className="text-sm text-muted-foreground">Preview only — profile changes have not been saved to your account.</p>}</form>
    </CardContent></Card>
    <Card className="mt-5 border-dashed border-border bg-muted/25 shadow-none"><CardContent className="flex items-start gap-3 p-5"><Camera className="mt-0.5 size-5 shrink-0 text-primary" /><div><h3 className="text-sm font-semibold">Profile photos coming later</h3><p className="mt-1 text-sm leading-6 text-muted-foreground">Profile image uploads need approved storage and moderation before they can be enabled.</p></div></CardContent></Card>
  </>
}

function Followers() {
  return <>
    <div className="mb-5"><p className="text-xs font-semibold tracking-[0.18em] text-primary uppercase">Your network</p><h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Followers</h1><p className="mt-1 text-sm text-muted-foreground">See the people following your updates.</p></div>
    <div className="mb-4 flex gap-2 overflow-x-auto lg:hidden"><MemberNav active="followers" /></div>
    <Card className="border-border/70 shadow-sm"><CardContent className="flex flex-col items-center px-6 py-14 text-center"><span className="grid size-16 place-items-center rounded-2xl bg-accent text-primary"><Heart className="size-7" /></span><h2 className="mt-5 text-lg font-semibold">Follower lists aren’t available yet</h2><p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">The current member API supports connection requests, but it does not have follower relationships or follower lists. We’ll show real people here when that feature is implemented.</p><div className="mt-5 flex flex-wrap justify-center gap-3"><Link href="/member/profile" className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium transition hover:bg-muted"><Users className="size-4" /> View your profile</Link><Link href="/member" className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"><Plus className="size-4" /> Share an update</Link></div></CardContent></Card>
    <div className="mt-5 rounded-xl border border-dashed border-border p-4 text-sm leading-6 text-muted-foreground">Connection lists are also not shown here because the API returns account IDs without the privacy-filtered profile details needed for a safe member list.</div>
  </>
}

export function MemberWorkspace({ view }: { view: View }) {
  const [posts, setPosts] = useState<PreviewPost[]>([])
  function addPost(text: string, image?: string) { setPosts((current) => [{ id: Date.now(), text, image, time: "Just now" }, ...current]) }
  return <main className="h-dvh overflow-hidden bg-muted/25">
    <div className="mx-auto flex h-full max-w-[1560px] flex-col px-4 sm:px-6 lg:px-8">
      <div className="my-4 flex shrink-0 items-center justify-between rounded-2xl border border-primary/10 bg-gradient-to-r from-orange-50 via-white to-amber-50 px-4 py-3 sm:px-6">
        <div><p className="text-xs font-semibold tracking-[0.17em] text-primary uppercase">HBN · Member space</p><p className="mt-1 text-sm text-muted-foreground">Connect with purpose. Grow together.</p></div>
        <span className="hidden items-center gap-2 rounded-full border border-primary/10 bg-white/80 px-3 py-1.5 text-xs font-medium text-muted-foreground sm:inline-flex"><Sparkles className="size-3.5 text-primary" /> Community, built on trust</span>
      </div>
      <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[220px_minmax(0,640px)_280px] xl:justify-center">
        <Sidebar active={view} />
        <section className="h-full min-h-0 min-w-0 overflow-y-auto overscroll-y-contain pb-8 pr-1 [scrollbar-color:var(--primary)_var(--muted)] [scrollbar-width:thin]">
          {view === "feed" ? <Feed posts={posts} onCreate={addPost} /> : view === "profile" ? <Profile /> : <Followers />}
        </section>
        <RightRail />
      </div>
    </div>
  </main>
}
