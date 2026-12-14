"use client"
import { useState } from "react"
import { Heart, MessageCircle, Globe, LockKeyhole, PenLine } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  api,
  Action,
  Editor,
  Report,
  Person,
  Title,
  Jump,
  State,
  useList,
  useData,
  useAction,
  date,
  type Profile,
} from "./shared"

type Comment = {
  id: string
  authorId: string
  content: string
  createdAt: string
  staffAuthored?: boolean
}
type Post = Comment & {
  likes: number
  comments: number
  liked: boolean
  visibility: string
}
function Peer({ id, info }: { id: string; info: string }) {
  const { data } = useData<Profile>("/members/" + id + "/profile")
  return data ? (
    <a href={"/member/explore?peer=" + id}>
      <Person name={data.displayName} info={info} />
    </a>
  ) : (
    <Person name="HBN member" info={info} />
  )
}
function TextRecord({
  item,
  me,
  path,
  kind,
  changed,
}: {
  item: Comment
  me: string
  path: string
  kind: "post" | "comment"
  changed: () => void
}) {
  const [edit, toggle] = useState(false)
  const owner = item.authorId === me
  const info = date(item.createdAt)
  return (
    <div className="grid min-w-0 grid-cols-1 gap-3">
      {owner || item.staffAuthored ? (
        <Person name={owner ? "You" : "HBN staff"} info={info} />
      ) : (
        <Peer id={item.authorId} info={info} />
      )}
      {edit ? (
        <Editor
          fields={[
            [
              "content",
              "Edit " + kind,
              kind === "post" ? 3000 : 2000,
              "textarea",
            ],
          ]}
          values={item}
          submit="Save changes"
          save={async (values) => {
            if (!values.content.trim()) throw Error("Enter some text.")
            await api(path, "PATCH", values)
            toggle(false)
            changed()
          }}
        />
      ) : (
        <p className="text-[15px] leading-7 whitespace-pre-wrap wrap-anywhere">
          {item.content}
        </p>
      )}
      {owner ? (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="ghost" onClick={() => toggle(!edit)}>
            {edit ? "Cancel" : "Edit"}
          </Button>
          <Action
            path={path}
            destructive
            after={changed}
            confirm={"Delete this " + kind + "?"}
          >
            Delete
          </Action>
        </div>
      ) : (
        <Report kind={kind} id={item.id} />
      )}
    </div>
  )
}
function Replies({
  id,
  me,
  changed,
}: {
  id: string
  me: string
  changed: () => void
}) {
  const path = "/posts/" + id + "/comments"
  const r = useList<Comment>(path, "cursor")
  const [key, reset] = useState(0)
  return (
    <div className="grid grid-cols-1 gap-4 border-t pt-4">
      <Editor
        key={key}
        fields={[["content", "Add a comment", 2000, "textarea"]]}
        submit="Post comment"
        save={async (values) => {
          if (!values.content.trim()) throw Error("Write a comment.")
          await api(path, "POST", values)
          reset((k) => k + 1)
          r.first()
          changed()
        }}
      />
      <State
        {...r}
        empty={r.data?.items.length ? undefined : "Be the first to comment."}
      >
        {r.data?.items.map((c) => (
          <div className="rounded-xl bg-muted p-4" key={c.id}>
            <TextRecord
              item={c}
              me={me}
              kind="comment"
              path={"/posts/comments/" + c.id}
              changed={() => {
                r.refresh()
                changed()
              }}
            />
          </div>
        ))}
      </State>
      {r.pager}
    </div>
  )
}
function Story({
  post,
  me,
  changed,
}: {
  post: Post
  me: string
  changed: () => void
}) {
  const [open, toggle] = useState(false)
  const { busy, run } = useAction()
  const path = "/posts/" + post.id
  return (
    <Card>
      <CardContent className="grid min-w-0 grid-cols-1 gap-4">
        <div>
          <Badge variant="secondary">
            {post.visibility === "public" ? <Globe /> : <LockKeyhole />}
            {post.visibility === "public" ? "Public" : "Members only"}
          </Badge>
        </div>
        <TextRecord
          item={post}
          me={me}
          path={path}
          kind="post"
          changed={changed}
        />
        <div className="flex flex-wrap items-center gap-2 border-t pt-3">
          <Button
            variant={post.liked ? "secondary" : "ghost"}
            size="sm"
            aria-pressed={post.liked}
            disabled={busy}
            onClick={() =>
              void run(async () => {
                await api(path + "/reaction", post.liked ? "DELETE" : "POST")
                changed()
              })
            }
          >
            <Heart
              data-icon="inline-start"
              fill={post.liked ? "currentColor" : "none"}
            />
            {post.likes} {post.likes === 1 ? "like" : "likes"}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            aria-expanded={open}
            onClick={() => toggle(!open)}
          >
            <MessageCircle data-icon="inline-start" />
            {post.comments} {post.comments === 1 ? "comment" : "comments"}
          </Button>
        </div>
        {open && <Replies id={post.id} me={me} changed={changed} />}
      </CardContent>
    </Card>
  )
}
export function Feed({ me }: { me: string }) {
  const r = useList<Post>("/posts/feed", "cursor")
  return (
    <>
      <Title title="Community feed" refresh={r.refresh} />
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Share a milestone or ask the network.
          </p>
          <Jump href="/member/create-post">
            <PenLine data-icon="inline-start" />
            Create post
          </Jump>
        </CardContent>
      </Card>
      <State
        {...r}
        empty={
          r.data?.items.length
            ? undefined
            : "No posts yet. Share your first update."
        }
      >
        {r.data?.items.map((post) => (
          <Story key={post.id} post={post} me={me} changed={r.refresh} />
        ))}
      </State>
      {r.pager}
    </>
  )
}
