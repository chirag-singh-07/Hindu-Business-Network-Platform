"use client"

import Link from "next/link"
import Image from "next/image"
import { useRef, useState, type FormEvent, type ChangeEvent } from "react"
import { ArrowRight, ArrowUpRight, BookOpen, Bookmark, BriefcaseBusiness, Camera, Check, Compass, Heart, Handshake, ImagePlus, Lightbulb, MessageCircle, MoreHorizontal, PenLine, Plus, Search, Send, ShieldCheck, Sparkles, Users, X } from "lucide-react"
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
    <div className="sticky top-24 space-y-5">
      <Card className="overflow-hidden border-border/70 shadow-sm"><div className="h-16 bg-gradient-to-r from-orange-100 via-orange-50 to-amber-100" /><CardContent className="-mt-8 px-5 pb-5"><div className="flex items-end justify-between"><InitialAvatar size="lg" /><span className="mb-1 inline-flex items-center gap-1 rounded-full bg-muted px-2 py-1 text-[10px] font-semibold tracking-wide text-muted-foreground"><ShieldCheck className="size-3" /> MEMBER SPACE</span></div><h2 className="mt-3 font-semibold">Welcome to your community</h2><p className="mt-1 text-sm leading-6 text-muted-foreground">Build your profile and start meaningful conversations with fellow members.</p><Link href="/member/profile" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">Complete your profile <span aria-hidden>→</span></Link></CardContent></Card>
      <MemberNav active={active} />
      <p className="px-3 text-xs leading-5 text-muted-foreground">A thoughtful space for Hindu business owners to connect, learn and grow together.</p>
    </div>
  </aside>
}

function RightRail() {
  return <aside className="hidden xl:block"><div className="sticky top-24 space-y-5">
    <div className="relative"><Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" /><input aria-label="Search members" placeholder="Search the network" disabled className="h-11 w-full rounded-xl border border-border bg-card pr-3 pl-10 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed" /></div>
    <Card className="border-border/70 shadow-sm"><CardContent className="p-5"><div className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="size-4 text-primary" /> Your community</div><p className="mt-2 text-sm leading-6 text-muted-foreground">Your member feed is ready for conversation. Share an introduction, a lesson learned, or a question for the network.</p><Link href="/member" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">Start a post <span aria-hidden>→</span></Link></CardContent></Card>
    <Card className="border-dashed border-border bg-muted/30 shadow-none"><CardContent className="p-5"><div className="text-sm font-semibold">Network directory</div><p className="mt-2 text-sm leading-6 text-muted-foreground">Member discovery is being prepared. Connection and follower counts will appear when those member lists are available.</p><span className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Users className="size-3.5" /> Member privacy comes first</span></CardContent></Card>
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

function Feed({ posts, onCreate }: { posts: PreviewPost[]; onCreate: (text: string, image?: string) => void }) {
  return <>
    <div className="mb-4 flex gap-2 overflow-x-auto lg:hidden"><MemberNav active="feed" /></div>
    <section className="relative isolate mb-6 min-h-[250px] overflow-hidden rounded-3xl bg-[#7c2d12] text-white shadow-lg shadow-orange-950/10 sm:min-h-[300px]">
      <Image src="/community-workshop.png" alt="Hindu business owners sharing ideas around a table" fill priority sizes="(max-width: 1024px) 100vw, 650px" className="-z-20 object-cover object-center" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-[#431407]/95 via-[#7c2d12]/75 to-[#7c2d12]/15" />
      <div className="relative flex min-h-[250px] max-w-xl flex-col justify-center p-6 sm:min-h-[300px] sm:p-9">
        <span className="mb-4 inline-flex w-fit items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[11px] font-semibold tracking-[0.16em] text-white/90 uppercase backdrop-blur-sm"><Sparkles className="size-3.5" /> Your HBN community</span>
        <h1 className="max-w-lg text-balance text-3xl leading-[1.08] font-semibold tracking-tight sm:text-4xl">Good business grows through good people.</h1>
        <p className="mt-3 max-w-md text-sm leading-6 text-white/80 sm:text-base">Share what you’re learning, introduce your work, and make space for meaningful conversations.</p>
        <div className="mt-6 flex flex-wrap gap-3"><a href="#composer" className="inline-flex h-10 items-center gap-2 rounded-lg bg-white px-4 text-sm font-semibold text-[#7c2d12] shadow-sm transition hover:-translate-y-0.5 hover:bg-orange-50">Share an update <ArrowRight className="size-4" /></a><Link href="/member/profile" className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/35 bg-white/10 px-4 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20">Set up your profile <ArrowUpRight className="size-4" /></Link></div>
      </div>
      <div className="absolute right-5 bottom-5 hidden items-center gap-2 rounded-full border border-white/20 bg-black/20 px-3 py-2 text-xs font-medium text-white/90 backdrop-blur-sm sm:flex"><Handshake className="size-4" /> Built on shared progress</div>
    </section>

    <section aria-labelledby="first-steps-heading" className="mb-7">
      <div className="mb-3 flex items-end justify-between gap-3"><div><p className="text-[11px] font-semibold tracking-[0.16em] text-primary uppercase">A good place to begin</p><h2 id="first-steps-heading" className="mt-1 text-lg font-semibold tracking-tight">Make this space yours</h2></div><span className="hidden text-xs text-muted-foreground sm:inline">Small steps make a strong network</span></div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Link href="/member/profile" className="group rounded-2xl border border-border/70 bg-card p-4 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-primary/25 hover:shadow-md"><span className="grid size-10 place-items-center rounded-xl bg-orange-100 text-primary transition group-hover:scale-105"><Users className="size-5" /></span><h3 className="mt-3 text-sm font-semibold">Introduce yourself</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">Add a name, headline, and a few words about your work.</p><span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary">Visit your profile <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" /></span></Link>
        <a href="#composer" className="group rounded-2xl border border-border/70 bg-card p-4 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-primary/25 hover:shadow-md"><span className="grid size-10 place-items-center rounded-xl bg-amber-100 text-amber-700 transition group-hover:scale-105"><Lightbulb className="size-5" /></span><h3 className="mt-3 text-sm font-semibold">Share what you know</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">A practical insight or open question can start a conversation.</p><span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary">Write an update <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" /></span></a>
        <Link href="/member/followers" className="group rounded-2xl border border-border/70 bg-card p-4 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-primary/25 hover:shadow-md"><span className="grid size-10 place-items-center rounded-xl bg-rose-100 text-rose-700 transition group-hover:scale-105"><Heart className="size-5" /></span><h3 className="mt-3 text-sm font-semibold">Grow your network</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">Your network tools are taking shape as HBN grows.</p><span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary">See network updates <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" /></span></Link>
      </div>
    </section>

    <div className="mb-3 flex items-center gap-2 px-1"><span className="grid size-8 place-items-center rounded-lg bg-accent text-primary"><MessageCircle className="size-4" /></span><div><h2 className="text-sm font-semibold">Start a conversation</h2><p className="text-xs text-muted-foreground">Share a text update or add an image preview</p></div></div>
    <Composer onCreate={onCreate} />
    <section className="mt-7 space-y-4"><div className="flex items-center justify-between gap-3 px-1"><div><h2 className="text-base font-semibold">Community feed</h2><p className="mt-0.5 text-xs text-muted-foreground">Ideas and updates shared across HBN</p></div><span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground"><Compass className="size-3.5" /> Latest</span></div>
      {posts.length ? posts.map((post) => <PreviewPostCard key={post.id} post={post} />) : <Card className="border-dashed border-border bg-card/70 shadow-none"><CardContent className="flex flex-col items-center px-6 py-12 text-center"><span className="grid size-14 place-items-center rounded-2xl bg-accent text-primary"><MessageCircle className="size-6" /></span><h3 className="mt-4 font-semibold">The conversation starts with you</h3><p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">Your live feed will show member posts when you sign in. You can draft a local preview above to see how a post looks.</p><a href="#post-text" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"><PenLine className="size-4" /> Write a post</a></CardContent></Card>}
    </section>
    <section className="mt-7 overflow-hidden rounded-2xl border border-primary/10 bg-gradient-to-r from-orange-50 via-white to-amber-50 p-5 sm:p-6"><div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-primary shadow-sm"><BookOpen className="size-5" /></span><div><h2 className="text-sm font-semibold">A community shaped by respect</h2><p className="mt-1 text-sm leading-6 text-muted-foreground">Keep conversations generous, useful, and welcoming. Share experience freely, protect private information, and make room for different perspectives.</p><Link href="/community-guidelines" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">Read community guidelines <ArrowRight className="size-4" /></Link></div></div></section>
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
  return <main className="min-h-[70vh] bg-muted/25 pb-16"><div className="mx-auto max-w-[1440px] px-4 pt-7 sm:px-6 sm:pt-10 lg:px-8"><div className="mb-6 flex items-center justify-between rounded-2xl border border-primary/10 bg-gradient-to-r from-orange-50 via-white to-amber-50 px-4 py-4 sm:px-6"><div><p className="text-xs font-semibold tracking-[0.17em] text-primary uppercase">HBN · Member space</p><p className="mt-1 text-sm text-muted-foreground">Connect with purpose. Grow together.</p></div><span className="hidden items-center gap-2 rounded-full border border-primary/10 bg-white/80 px-3 py-1.5 text-xs font-medium text-muted-foreground sm:inline-flex"><Sparkles className="size-3.5 text-primary" /> Community, built on trust</span></div><div className="grid items-start gap-6 lg:grid-cols-[230px_minmax(0,1fr)] xl:grid-cols-[230px_minmax(0,640px)_280px] xl:justify-center"><Sidebar active={view} /><section className="min-w-0">{view === "feed" ? <Feed posts={posts} onCreate={addPost} /> : view === "profile" ? <Profile /> : <Followers />}</section><RightRail /></div></div></main>
}
