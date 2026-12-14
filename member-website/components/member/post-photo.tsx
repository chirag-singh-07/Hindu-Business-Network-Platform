"use client"
import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { API_BASE_URL, memberApiFetch } from "@/lib/member-session"
import type { Post } from "./story"

export function PostPhoto({
  post,
  anonymous = false,
}: {
  post: Pick<Post, "id" | "image">
  anonymous?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [url, setUrl] = useState("")
  const [error, fail] = useState(false)
  const [version, retry] = useState(0)
  const path = (anonymous ? "/posts/public/" : "/posts/") + post.id + "/image"
  const image = post.image
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const abort = new AbortController()
    const { signal } = abort
    let blobUrl = ""
    async function load() {
      try {
        const response = await (anonymous
          ? fetch(API_BASE_URL + path, {
              signal,
              credentials: "omit",
              cache: "no-store",
            })
          : memberApiFetch(path, { signal }))
        if (!response.ok) throw Error()
        const blob = await response.blob()
        if (signal.aborted) return
        blobUrl = URL.createObjectURL(blob)
        setUrl(blobUrl)
      } catch {
        if (!signal.aborted) fail(true)
      }
    }
    let observer: IntersectionObserver | undefined
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            observer?.disconnect()
            void load()
          }
        },
        { rootMargin: "400px" }
      )
      observer.observe(element)
    } else void load()
    return () => {
      observer?.disconnect()
      abort.abort()
      if (blobUrl) URL.revokeObjectURL(blobUrl)
    }
  }, [anonymous, path, version, image?.width])
  if (!image) return null
  return (
    <div
      ref={ref}
      style={{ aspectRatio: image.width + "/" + image.height }}
      className="relative grid min-h-24 max-h-[70svh] w-full place-items-center overflow-hidden rounded-xl bg-muted"
    >
      {error ? (
        <Button
          variant="outline"
          onClick={() => {
            fail(false)
            setUrl("")
            retry((n) => n + 1)
          }}
        >
          Retry image
        </Button>
      ) : url ? (
        <Image
          unoptimized
          fill
          sizes="100vw"
          className="object-contain"
          src={url}
          alt="Photo attached to this post"
          onError={() => fail(true)}
        />
      ) : (
        <span role="status" className="text-sm text-muted-foreground">
          Loading photo...
        </span>
      )}
    </div>
  )
}
