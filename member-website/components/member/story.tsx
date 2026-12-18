"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import {
  Heart,
  MessageCircle,
  Share2,
  Globe,
  LockKeyhole,
  ChevronDown,
  Copy,
  ExternalLink,
  Bookmark,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast-provider";
import {
  api,
  Action,
  Editor,
  Report,
  Person,
  State,
  useAction,
  useList,
  date,
} from "./shared";

import { PostPhoto } from "./post-photo";
export const FEED_REFRESH_MS = 30 * 60 * 1000;
export type Comment = {
  id: string;
  authorId: string;
  authorName?: string;
  content: string;
  createdAt: string;
  staffAuthored?: boolean;
};
export type Post = Comment & {
  image?: { width: number; height: number };
  likes: number;
  comments: number;
  liked: boolean;
  saved?: boolean;
  visibility: "public" | "members";
};
type Change = (patch: Partial<Post> | null) => void;

function Byline({ item, me }: { item: Comment; me: string }) {
  const owner = item.authorId === me;
  const info = date(item.createdAt);
  return !owner && item.authorName ? (
    <Link className="min-w-0" href={"/member/explore?peer=" + item.authorId}>
      <Person name={item.authorName} info={info} />
    </Link>
  ) : (
    <Person
      name={owner ? "You" : item.staffAuthored ? "HBN staff" : "HBN member"}
      info={info}
    />
  );
}
function TextRecord({
  item,
  me,
  path,
  kind,
  edited,
  removed,
}: {
  item: Comment;
  me: string;
  path: string;
  kind: "post" | "comment";
  edited: (text: string) => void;
  removed: () => void;
}) {
  const [edit, toggle] = useState(false);
  const [more, options] = useState(false);
  return (
    <div className="grid min-w-0 grid-cols-1 gap-3">
      <div className="flex items-center justify-between gap-2">
        <Byline item={item} me={me} />
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={kind === "post" ? "Post options" : "Comment options"}
          aria-expanded={more}
          onClick={() => options(!more)}
        >
          <ChevronDown />
        </Button>
      </div>
      {more &&
        (item.authorId === me ? (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => toggle(!edit)}>
              {edit ? "Cancel" : "Edit"}
            </Button>
            <Action
              path={path}
              destructive
              after={removed}
              confirm={"Delete this " + kind + "?"}
            >
              Delete
            </Action>
          </div>
        ) : (
          <Report kind={kind} id={item.id} />
        ))}
      {edit ? (
        <Editor
          values={item}
          fields={[
            [
              "content",
              "Edit " + kind,
              kind === "post" ? 3000 : 2000,
              "textarea",
            ],
          ]}
          submit="Save changes"
          save={async (values) => {
            if (!values.content.trim()) throw Error("Enter some text.");
            const result = await api<Comment>(path, "PATCH", {
              content: values.content.trim(),
            });
            edited(result.content);
            toggle(false);
            options(false);
          }}
        />
      ) : (
        <p className="text-[15px] leading-7 whitespace-pre-wrap wrap-anywhere">
          {item.content}
        </p>
      )}
    </div>
  );
}

function Replies({
  id,
  me,
  changed,
}: {
  id: string;
  me: string;
  changed: (delta: number) => void;
}) {
  const path = "/posts/" + id + "/comments";
  const r = useList<Comment>(path, "cursor", FEED_REFRESH_MS);
  const [key, reset] = useState(0);
  return (
    <div className="grid grid-cols-1 gap-4 border-t pt-4">
      <Editor
        key={key}
        fields={[["content", "Add a comment", 2000, "textarea"]]}
        submit="Post comment"
        save={async (values) => {
          if (!values.content.trim()) throw Error("Write a comment.");
          await api(path, "POST", { content: values.content.trim() });
          reset((k) => k + 1);
          r.first();
          changed(1);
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
              edited={r.refresh}
              removed={() => {
                r.refresh();
                changed(-1);
              }}
            />
          </div>
        ))}
      </State>
      {r.pager}
    </div>
  );
}
function Likes({ id, me }: { id: string; me: string }) {
  const r = useList<{ userId: string; displayName: string }>(
    "/posts/" + id + "/likes",
    "cursor",
    FEED_REFRESH_MS,
  );
  return (
    <section className="grid grid-cols-1 gap-3 border-t pt-4">
      <h3 className="font-semibold">Liked by</h3>
      <p className="text-xs text-muted-foreground">
        Only profiles visible to you are listed.
      </p>
      <State
        {...r}
        empty={r.data?.items.length ? undefined : "No visible likes yet."}
      >
        {r.data?.items.map((p) => (
          <Link
            key={p.userId}
            href={
              p.userId === me
                ? "/member/profile"
                : "/member/explore?peer=" + p.userId
            }
          >
            <Person name={p.userId === me ? "You" : p.displayName} />
          </Link>
        ))}
      </State>
      {r.pager}
    </section>
  );
}
function Share({ post }: { post: Post }) {
  const { toast } = useToast();
  const path =
    (post.visibility === "members" ? "/member" : "") + "/posts/" + post.id;
  const url = new URL(path, window.location.origin).href;
  const [manual, show] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: "Post link copied", variant: "success" });
    } catch {
      show(true);
    }
  }
  async function send() {
    try {
      await navigator.share({ title: "Hindu Business Network", url });
    } catch (e) {
      if (!(e instanceof Error && e.name === "AbortError")) show(true);
    }
  }
  return (
    <div className="grid grid-cols-1 gap-3 border-t pt-4">
      <p className="text-sm">
        {post.visibility === "members"
          ? "Only signed-in members can open this link."
          : "Anyone with the link can read this public post."}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={copy}>
          <Copy data-icon="inline-start" />
          Copy link
        </Button>
        {typeof navigator.share === "function" && (
          <Button size="sm" onClick={send}>
            <Share2 data-icon="inline-start" />
            Share via...
          </Button>
        )}
        <Button
          size="sm"
          variant="ghost"
          nativeButton={false}
          render={<Link href={path} />}
        >
          Open post
          <ExternalLink data-icon="inline-end" />
        </Button>
      </div>
      {manual && (
        <Input
          aria-label="Post link"
          readOnly
          value={url}
          onFocus={(e) => e.target.select()}
        />
      )}
    </div>
  );
}

export function Story({
  post,
  me,
  update,
  expanded = false,
}: {
  post: Post;
  me: string;
  update: Change;
  expanded?: boolean;
}) {
  const [panel, set] = useState(expanded ? "comments" : "");
  const { busy, run } = useAction();
  const path = "/posts/" + post.id;
  function toggle(key: string) {
    set(panel === key ? "" : key);
  }
  const revision = useRef(0);
  function sync() {
    if (expanded) return;
    const version = ++revision.current;
    void api<Post>(path)
      .then((fresh) => {
        if (version !== revision.current) return;
        update({
          comments: fresh.comments,
          likes: fresh.likes,
          liked: fresh.liked,
        });
      })
      .catch(() => {
        /* Keep the acknowledged change if the count refresh fails. */
      });
  }
  const likeLabel = post.likes + " " + (post.likes === 1 ? "like" : "likes");
  const commentLabel =
    post.comments + " " + (post.comments === 1 ? "comment" : "comments");
  return (
    <article
      data-post={post.id}
      className="min-w-0 [content-visibility:auto] [contain-intrinsic-size:auto_16rem]"
    >
      <Card>
        <CardContent className="grid min-w-0 grid-cols-1 gap-4">
          <TextRecord
            item={post}
            me={me}
            path={path}
            kind="post"
            edited={(content) => update({ content })}
            removed={() => update(null)}
          />
          <PostPhoto post={post} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="secondary">
              {post.visibility === "public" ? <Globe /> : <LockKeyhole />}
              {post.visibility === "public" ? "Public" : "Members only"}
            </Badge>
            <div
              className="flex flex-wrap items-center gap-3 text-xs font-medium text-muted-foreground"
              aria-live="polite"
            >
              <button
                type="button"
                aria-expanded={panel === "likes"}
                className="flex min-h-9 items-center gap-1 hover:text-primary hover:underline"
                onClick={() => toggle("likes")}
              >
                <Heart className="size-3.5 text-primary" fill="currentColor" />
                {likeLabel}
              </button>
              <button
                type="button"
                className="min-h-9 hover:text-primary hover:underline"
                aria-expanded={panel === "comments"}
                onClick={() => toggle("comments")}
              >
                {commentLabel}
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-1 border-t pt-3">
            <Button
              className="flex-auto gap-1 px-1 has-data-[icon=inline-start]:pl-1"
              variant={post.liked ? "secondary" : "ghost"}
              aria-pressed={post.liked}
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  const { liked } = await api<{ liked: boolean }>(
                    path + "/reaction",
                    post.liked ? "DELETE" : "POST",
                  );
                  update({
                    liked,
                    likes: Math.max(0, post.likes + (liked ? 1 : -1)),
                  });
                  sync();
                })
              }
            >
              <Heart
                data-icon="inline-start"
                fill={post.liked ? "currentColor" : "none"}
              />
              {post.liked ? "Unlike" : "Like"}
            </Button>
            <Button
              variant={panel === "comments" ? "secondary" : "ghost"}
              className="flex-auto gap-1 px-1 has-data-[icon=inline-start]:pl-1"
              aria-expanded={panel === "comments"}
              onClick={() => toggle("comments")}
            >
              <MessageCircle data-icon="inline-start" />
              Comment
            </Button>
            <Button
              variant={panel === "share" ? "secondary" : "ghost"}
              className="flex-auto gap-1 px-1 has-data-[icon=inline-start]:pl-1"
              aria-expanded={panel === "share"}
              onClick={() => toggle("share")}
            >
              <Share2 data-icon="inline-start" />
              Share
            </Button>
            <Button
              variant={post.saved ? "secondary" : "ghost"}
              className="flex-auto gap-1 px-1 has-data-[icon=inline-start]:pl-1"
              disabled={busy}
              aria-pressed={!!post.saved}
              onClick={() =>
                void run(async () => {
                  const saved = !post.saved;
                  await api(path + "/save", saved ? "PUT" : "DELETE");
                  update({ saved });
                })
              }
            >
              <Bookmark
                data-icon="inline-start"
                fill={post.saved ? "currentColor" : "none"}
              />
              {post.saved ? "Saved" : "Save"}
            </Button>
          </div>
          {panel === "likes" && (
            <Likes key={String(post.liked)} id={post.id} me={me} />
          )}
          {panel === "share" && <Share post={post} />}
          {panel === "comments" && (
            <Replies
              id={post.id}
              me={me}
              changed={(delta) => {
                update({ comments: Math.max(0, post.comments + delta) });
                sync();
              }}
            />
          )}
        </CardContent>
      </Card>
    </article>
  );
}
