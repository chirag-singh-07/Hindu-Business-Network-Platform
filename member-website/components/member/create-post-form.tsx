"use client"
import {
  CheckedForm,
  CheckedField,
  CheckedTextarea,
  CheckedSelect,
  CheckedInput,
} from "@/components/checked-form"

import { imageMessage } from "@/lib/field-rules"
import Image from "next/image"
import Link from "next/link"
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react"
import {
  ArrowLeft,
  Check,
  Globe2,
  ImagePlus,
  Info,
  LockKeyhole,
  Send,
  Users,
  X,
} from "lucide-react"
import { createMemberPost } from "@/lib/member-session"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"

type Visibility = "public" | "members"

export function CreatePostForm() {
  const [content, setContent] = useState("")
  const [visibility, setVisibility] = useState<Visibility>("public")
  const [imagePreview, setImagePreview] = useState("")
  const [image, setImage] = useState<File>()
  useEffect(
    () => () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview)
    },
    [imagePreview]
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)

  function selectImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    setError("")
    setSuccess("")

    if (imageMessage(file)) {
      event.target.value = ""
      return
    }
    setImagePreview(URL.createObjectURL(file))
    setImage(file)
  }

  function removeImage() {
    setImagePreview("")
    setImage(undefined)

    if (inputRef.current) inputRef.current.value = ""
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !content.trim()) return
    setError("")
    setSuccess("")
    setBusy(true)
    try {
      await createMemberPost(content.trim(), visibility, image)
      removeImage()
      setSuccess("Your post has been published to the HBN community feed.")
      setContent("")
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Your post could not be published. Please try again."
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl pb-10">
      <Link
        href="/member"
        className="mb-5 inline-flex items-center gap-2 rounded-full border border-border/70 bg-white/80 px-3.5 py-2 text-sm font-medium text-muted-foreground shadow-sm transition hover:border-primary/20 hover:text-primary"
      >
        <ArrowLeft className="size-4" /> Back to community feed
      </Link>
      <div className="relative mb-6 overflow-hidden rounded-3xl border border-primary/10 bg-gradient-to-br from-white via-orange-50/80 to-amber-100/70 p-5 shadow-sm sm:p-7">
        <div className="pointer-events-none absolute -right-8 -top-12 size-40 rounded-full bg-white/80 blur-2xl" />
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-white bg-white/75 px-3 py-1.5 text-[10px] font-bold tracking-[0.14em] text-primary uppercase">
            <Send className="size-3.5" /> Share with HBN
          </span>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Create a post
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
            Share an idea, a business milestone, or a question with the
            community.
          </p>
        </div>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-5">
          <Info />
          <AlertTitle>We couldn’t publish this post</AlertTitle>
          <AlertDescription>
            {error}
            <span className="mt-2 block">
              <Link
                href="/login"
                className="font-semibold underline underline-offset-4"
              >
                Sign in to your member account
              </Link>
            </span>
          </AlertDescription>
        </Alert>
      )}
      {success && (
        <Alert className="mb-5 border-primary/20 bg-accent/50">
          <Check />
          <AlertTitle>Post published</AlertTitle>
          <AlertDescription>
            {success}
            <span className="mt-2 block">
              <Link
                href="/member"
                className="font-semibold text-primary underline underline-offset-4"
              >
                Return to the community feed
              </Link>
            </span>
          </AlertDescription>
        </Alert>
      )}

      <Card className="overflow-hidden rounded-3xl border-border/70 bg-white/90 shadow-sm">
        <div className="h-1 bg-gradient-to-r from-orange-300 via-amber-200 to-orange-100" />
        <CardContent className="p-5 sm:p-7">
          <CheckedForm onSubmit={submit}>
            <fieldset disabled={busy} className="min-w-0">
              <FieldGroup>
                <CheckedField name="content">
                  <FieldLabel htmlFor="post-content">
                    What would you like to share?
                  </FieldLabel>
                  <CheckedTextarea
                    name="content"
                    id="post-content"
                    value={content}
                    onChange={(event) => {
                      setContent(event.target.value)
                      setSuccess("")
                    }}
                    maxLength={3000}
                    rows={7}
                    required
                    placeholder="Write an update, share a lesson, or ask the community a question…"
                    className="w-full resize-y rounded-2xl border border-input bg-muted/20 p-4 text-sm leading-7 outline-none transition placeholder:text-muted-foreground focus:border-primary/40 focus:bg-background focus:ring-3 focus:ring-ring/20"
                  />
                  <FieldDescription className="text-right">
                    {content.length} / 3,000
                  </FieldDescription>
                </CheckedField>

                <CheckedField name="visibility">
                  <FieldLabel htmlFor="post-visibility">
                    Who can see this post?
                  </FieldLabel>
                  <div className="relative">
                    <CheckedSelect
                      name="visibility"
                      required
                      id="post-visibility"
                      value={visibility}
                      onChange={(event) =>
                        setVisibility(event.target.value as Visibility)
                      }
                      className="h-11 w-full appearance-none rounded-lg border border-input bg-background px-3 pr-10 text-sm outline-none focus:ring-3 focus:ring-ring/20"
                    >
                      <option value="public">
                        Public — visible to everyone
                      </option>
                      <option value="members">
                        Members — visible to HBN members
                      </option>
                    </CheckedSelect>
                    <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground">
                      {visibility === "public" ? (
                        <Globe2 className="size-4" />
                      ) : (
                        <Users className="size-4" />
                      )}
                    </span>
                  </div>
                  <FieldDescription>
                    Choose the audience before publishing. You can edit or
                    delete your post later.
                  </FieldDescription>
                </CheckedField>

                <CheckedField name="image">
                  <FieldLabel>Image</FieldLabel>
                  <CheckedInput
                    name="image"
                    ref={inputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={selectImage}
                    className="sr-only"
                    aria-label="Choose an image"
                  />
                  {imagePreview ? (
                    <div className="relative overflow-hidden rounded-xl border border-border">
                      <Image
                        src={imagePreview}
                        alt={`Local preview of ${image?.name}`}
                        width={1200}
                        height={800}
                        unoptimized
                        className="max-h-[420px] w-full object-contain"
                      />
                      <button
                        type="button"
                        onClick={removeImage}
                        aria-label="Remove selected image"
                        className="absolute top-3 right-3 rounded-full bg-background/95 p-2 shadow-sm transition hover:bg-background"
                      >
                        <X className="size-4" />
                      </button>
                      <p className="wrap-anywhere border-t bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                        {image?.name}
                      </p>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => inputRef.current?.click()}
                      className="flex min-h-28 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-primary/30 bg-accent/20 px-4 py-5 text-center transition hover:border-primary/50 hover:bg-accent/40"
                    >
                      <span className="grid size-10 place-items-center rounded-xl bg-background text-primary shadow-sm">
                        <ImagePlus className="size-5" />
                      </span>
                      <span className="text-sm font-semibold">
                        Add an image
                      </span>
                      <span className="text-xs text-muted-foreground">
                        PNG, JPG, or WEBP · up to 5 MB
                      </span>
                    </button>
                  )}
                  <FieldDescription>
                    Add a caption above. Your photo uses the same audience as
                    your post.
                  </FieldDescription>
                </CheckedField>
              </FieldGroup>
            </fieldset>

            <div className="mt-6 flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                <LockKeyhole className="size-3.5" /> Posts follow HBN community
                guidelines.
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  render={<Link href="/member" />}
                  nativeButton={false}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="lg"
                  disabled={busy || !content.trim()}
                >
                  <Send data-icon="inline-start" />
                  {busy ? "Publishing…" : "Publish post"}
                </Button>
              </div>
            </div>
          </CheckedForm>
        </CardContent>
      </Card>
    </div>
  )
}
