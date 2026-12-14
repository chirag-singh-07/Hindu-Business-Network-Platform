"use client"

import Image from "next/image"
import Link from "next/link"
import { useRef, useState, type ChangeEvent, type FormEvent } from "react"
import { ArrowLeft, Check, Globe2, ImagePlus, Info, LockKeyhole, Send, Users, X } from "lucide-react"
import { createMemberTextPost } from "@/lib/member-session"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"

type Visibility = "public" | "members"

export function CreatePostForm() {
  const [content, setContent] = useState("")
  const [visibility, setVisibility] = useState<Visibility>("public")
  const [imagePreview, setImagePreview] = useState("")
  const [imageName, setImageName] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [previewCreated, setPreviewCreated] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  function selectImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    setError("")
    setSuccess("")
    setPreviewCreated(false)
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      setError("Choose an image smaller than 5 MB.")
      event.target.value = ""
      return
    }
    const reader = new FileReader()
    reader.onload = () => { setImagePreview(String(reader.result ?? "")); setImageName(file.name) }
    reader.readAsDataURL(file)
  }

  function removeImage() {
    setImagePreview("")
    setImageName("")
    setPreviewCreated(false)
    if (inputRef.current) inputRef.current.value = ""
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!content.trim()) return
    setError("")
    setSuccess("")
    if (imagePreview) {
      setPreviewCreated(true)
      setSuccess("Image post preview is ready on this page. Image publishing will be available after HBN’s upload storage is enabled.")
      return
    }

    setBusy(true)
    try {
      await createMemberTextPost(content.trim(), visibility)
      setSuccess("Your post has been published to the HBN community feed.")
      setContent("")
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Your post could not be published. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  return <div className="mx-auto w-full max-w-3xl pb-10">
    <Link href="/member" className="mb-5 inline-flex items-center gap-2 rounded-full border border-border/70 bg-white/80 px-3.5 py-2 text-sm font-medium text-muted-foreground shadow-sm transition hover:border-primary/20 hover:text-primary"><ArrowLeft className="size-4" /> Back to community feed</Link>
    <div className="relative mb-6 overflow-hidden rounded-3xl border border-primary/10 bg-gradient-to-br from-white via-orange-50/80 to-amber-100/70 p-5 shadow-sm sm:p-7"><div className="pointer-events-none absolute -right-8 -top-12 size-40 rounded-full bg-white/80 blur-2xl" /><div className="relative"><span className="inline-flex items-center gap-2 rounded-full border border-white bg-white/75 px-3 py-1.5 text-[10px] font-bold tracking-[0.14em] text-primary uppercase"><Send className="size-3.5" /> Share with HBN</span><h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Create a post</h1><p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Share an idea, a business milestone, or a question with the community.</p></div></div>

    {error && <Alert variant="destructive" className="mb-5"><Info /><AlertTitle>We couldn’t publish this post</AlertTitle><AlertDescription>{error}<span className="mt-2 block"><Link href="/login" className="font-semibold underline underline-offset-4">Sign in to your member account</Link></span></AlertDescription></Alert>}
    {success && <Alert className="mb-5 border-primary/20 bg-accent/50"><Check /><AlertTitle>{previewCreated ? "Image preview created" : "Post published"}</AlertTitle><AlertDescription>{success}{!previewCreated && <span className="mt-2 block"><Link href="/member" className="font-semibold text-primary underline underline-offset-4">Return to the community feed</Link></span>}</AlertDescription></Alert>}

    <Card className="overflow-hidden rounded-3xl border-border/70 bg-white/90 shadow-sm"><div className="h-1 bg-gradient-to-r from-orange-300 via-amber-200 to-orange-100" /><CardContent className="p-5 sm:p-7">
      <form onSubmit={submit}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="post-content">What would you like to share?</FieldLabel>
            <textarea id="post-content" value={content} onChange={(event) => { setContent(event.target.value); setSuccess(""); setPreviewCreated(false) }} maxLength={3000} rows={7} required placeholder="Write an update, share a lesson, or ask the community a question…" className="w-full resize-y rounded-2xl border border-input bg-muted/20 p-4 text-sm leading-7 outline-none transition placeholder:text-muted-foreground focus:border-primary/40 focus:bg-background focus:ring-3 focus:ring-ring/20" />
            <FieldDescription className="text-right">{content.length} / 3,000</FieldDescription>
          </Field>

          <Field>
            <FieldLabel htmlFor="post-visibility">Who can see this post?</FieldLabel>
            <div className="relative"><select id="post-visibility" value={visibility} onChange={(event) => setVisibility(event.target.value as Visibility)} className="h-11 w-full appearance-none rounded-lg border border-input bg-background px-3 pr-10 text-sm outline-none focus:ring-3 focus:ring-ring/20"><option value="public">Public — visible to everyone</option><option value="members">Members — visible to HBN members</option></select><span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground">{visibility === "public" ? <Globe2 className="size-4" /> : <Users className="size-4" />}</span></div>
            <FieldDescription>Choose the audience before publishing. You can edit or delete your post later.</FieldDescription>
          </Field>

          <Field>
            <FieldLabel>Image</FieldLabel>
            <input ref={inputRef} type="file" accept="image/*" onChange={selectImage} className="sr-only" aria-label="Choose an image" />
            {imagePreview ? <div className="relative overflow-hidden rounded-xl border border-border"><Image src={imagePreview} alt={`Local preview of ${imageName}`} width={1200} height={800} unoptimized className="max-h-[420px] w-full object-cover" /><button type="button" onClick={removeImage} aria-label="Remove selected image" className="absolute top-3 right-3 rounded-full bg-background/95 p-2 shadow-sm transition hover:bg-background"><X className="size-4" /></button><p className="border-t bg-muted/50 px-3 py-2 text-xs text-muted-foreground">{imageName} · Local preview only</p></div> : <button type="button" onClick={() => inputRef.current?.click()} className="flex min-h-28 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-primary/30 bg-accent/20 px-4 py-5 text-center transition hover:border-primary/50 hover:bg-accent/40"><span className="grid size-10 place-items-center rounded-xl bg-background text-primary shadow-sm"><ImagePlus className="size-5" /></span><span className="text-sm font-semibold">Add an image</span><span className="text-xs text-muted-foreground">PNG, JPG, or WEBP · up to 5 MB</span></button>}
            <FieldDescription>Images stay in this page preview and aren’t uploaded yet. To publish now, remove the image and publish the text post.</FieldDescription>
          </Field>
        </FieldGroup>

        {previewCreated && imagePreview && <div className="mt-6 rounded-xl border border-primary/15 bg-accent/20 p-4"><div className="mb-3 flex items-center gap-2 text-xs font-semibold text-primary"><ImagePlus className="size-4" /> Image post preview</div><p className="whitespace-pre-wrap text-sm leading-6">{content}</p><Image src={imagePreview} alt="Image post preview" width={1200} height={800} unoptimized className="mt-3 max-h-72 w-full rounded-lg object-cover" /></div>}

        <div className="mt-6 flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between"><p className="inline-flex items-center gap-2 text-xs text-muted-foreground"><LockKeyhole className="size-3.5" /> Posts follow HBN community guidelines.</p><div className="flex gap-2"><Button type="button" variant="outline" render={<Link href="/member" />} nativeButton={false}>Cancel</Button><Button type="submit" size="lg" disabled={busy || !content.trim()}><Send data-icon="inline-start" />{busy ? "Publishing…" : imagePreview ? "Preview image post" : "Publish post"}</Button></div></div>
      </form>
    </CardContent></Card>
  </div>
}
