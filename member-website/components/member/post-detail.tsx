"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { FEED_REFRESH_MS, Story, type Post, type Comment } from "./story"
import { PostPhoto } from "./post-photo"
import { useMember } from "./session"
import { State, Title, Jump, date, type Page, useData } from "./shared"
import { API_BASE_URL } from "@/lib/member-session"

export function MemberPost({ id }: { id: string }) {
  const me = useMember()
  const router = useRouter()
  const r = useData<Post>("/posts/" + id, FEED_REFRESH_MS)
  return (
    <main className="mx-auto grid min-h-svh max-w-2xl grid-cols-1 content-start gap-5 px-4 py-8">
      <div>
        <Jump href="/member">Back to feed</Jump>
      </div>
      <Title title="Community post" refresh={r.refresh} />
      <State {...r}>
        {r.data && (
          <Story
            post={r.data}
            me={me.id}
            expanded
            update={(patch) => {
              if (patch === null) router.replace("/member")
              else r.refresh()
            }}
          />
        )}
      </State>
    </main>
  )
}

export function PublicPost({ id }: { id: string }) {
  const [history, set] = useState<string[]>([])
  const cursor = history.at(-1)
  const [data, show] = useState<{
    post: Omit<Post, "liked">
    comments: Page<Comment>
  }>()
  const [error, fail] = useState("")
  const [version, retry] = useState(0)
  useEffect(() => {
    const abort = new AbortController()
    const path = API_BASE_URL + "/posts/public/" + id
    async function read<T>(url: string): Promise<T> {
      const response = await fetch(url, {
        cache: "no-store",
        credentials: "omit",
        signal: abort.signal,
      })
      if (!response.ok)
        throw Error(
          response.status === 404
            ? "This post is unavailable or no longer public."
            : "Unable to load this post."
        )
      return response.json()
    }
    Promise.all([
      read<Omit<Post, "liked">>(path),
      read<Page<Comment>>(
        path +
          "/comments?limit=10" +
          (cursor ? "&cursor=" + encodeURIComponent(cursor) : "")
      ),
    ])
      .then(([post, comments]) => {
        if (!abort.signal.aborted) show({ post, comments })
      })
      .catch((e) => {
        if (!abort.signal.aborted) fail(e.message)
      })
    return () => abort.abort()
  }, [id, cursor, version])
  function load() {
    show(undefined)
    fail("")
    retry((n) => n + 1)
  }
  const next = data?.comments.nextCursor
  return (
    <main className="mx-auto grid max-w-2xl grid-cols-1 gap-5 px-4 py-10">
      <Title title="Community post" />
      <State error={error} loading={!data && !error} refresh={load}>
        {data && (
          <>
            <Card>
              <CardContent className="grid gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>Public</Badge>
                  <span className="text-xs text-muted-foreground">
                    {data.post.staffAuthored ? "HBN staff" : "HBN member"} ·{" "}
                    {date(data.post.createdAt)}
                  </span>
                </div>
                <p className="text-base leading-7 whitespace-pre-wrap wrap-anywhere">
                  {data.post.content}
                </p>
                <PostPhoto post={data.post} anonymous />
                <p className="text-sm text-muted-foreground">
                  {data.post.likes} {data.post.likes === 1 ? "like" : "likes"} ·{" "}
                  {data.post.comments}{" "}
                  {data.post.comments === 1 ? "comment" : "comments"}
                </p>
                <Jump href={"/member/posts/" + id}>Open in member space</Jump>
              </CardContent>
            </Card>
            <h2 className="text-lg font-semibold">Comments</h2>
            {!data.comments.items.length && <p>No comments yet.</p>}
            {data.comments.items.map((c) => (
              <Card key={c.id}>
                <CardContent className="grid gap-2">
                  <p className="text-xs text-muted-foreground">
                    {c.staffAuthored ? "HBN staff" : "HBN member"} ·{" "}
                    {date(c.createdAt)}
                  </p>
                  <p className="whitespace-pre-wrap wrap-anywhere">
                    {c.content}
                  </p>
                </CardContent>
              </Card>
            ))}
            {(cursor || next) && (
              <div className="flex justify-between gap-2">
                <Button
                  variant="outline"
                  disabled={!cursor}
                  onClick={() => {
                    set((h) => h.slice(0, -1))
                    load()
                  }}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  disabled={!next}
                  onClick={() => {
                    if (next) {
                      set((h) => [...h, next])
                      load()
                    }
                  }}
                >
                  Next
                </Button>
              </div>
            )}
          </>
        )}
      </State>
    </main>
  )
}
