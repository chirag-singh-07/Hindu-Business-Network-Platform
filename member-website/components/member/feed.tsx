"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  ArrowUpCircle,
  CheckCircle2,
  LoaderCircle,
  PenLine,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Title, Jump, State, api, type Page } from "./shared";
import { FEED_REFRESH_MS, Story, type Post } from "./story";
import { SponsoredPlacement } from "./sponsored-placement";

const firstPage = "/posts/feed?limit=10";
type Batch = { items: Post[]; nextCursor: string | null; error?: string };
export function Feed({ me }: { me: string }) {
  const [version, reset] = useState(0);
  return (
    <Timeline
      key={version}
      me={me}
      refresh={() => {
        window.scrollTo(0, 0);
        reset((v) => v + 1);
      }}
    />
  );
}

function Timeline({ me, refresh }: { me: string; refresh: () => void }) {
  const [batch, setBatch] = useState<Batch>();
  const [pending, setPending] = useState(false);
  const [newer, notify] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const active = useRef<AbortController | null>(null);
  const edits = useRef(0);
  const firstId = batch?.items[0]?.id;
  const next = batch?.nextCursor;
  const error = batch?.error;

  useEffect(() => {
    const abort = new AbortController();
    active.current = abort;
    api<Page<Post>>(firstPage, "GET", undefined, abort.signal)
      .then((page) => {
        if (!abort.signal.aborted) setBatch(page);
      })
      .catch((e) => {
        if (!abort.signal.aborted)
          setBatch({
            items: [],
            nextCursor: null,
            error: e.message || "Unable to load posts.",
          });
      })
      .finally(() => {
        if (active.current === abort) active.current = null;
      });
    return () => {
      abort.abort();
      active.current?.abort();
    };
  }, []);

  function append(cursor: string) {
    if (active.current) return;
    const abort = new AbortController();
    active.current = abort;
    setPending(true);
    api<Page<Post>>(
      firstPage + "&cursor=" + encodeURIComponent(cursor),
      "GET",
      undefined,
      abort.signal,
    )
      .then((page) => {
        if (abort.signal.aborted) return;
        setBatch((prev) => {
          if (!prev || prev.nextCursor !== cursor) return prev;
          const seen = new Set(prev.items.map((p) => p.id));
          return {
            items: [
              ...prev.items,
              ...page.items.filter((p) => !seen.has(p.id)),
            ],
            nextCursor: page.nextCursor === cursor ? null : page.nextCursor,
          };
        });
      })
      .catch((e) => {
        if (!abort.signal.aborted)
          setBatch(
            (prev) =>
              prev && {
                ...prev,
                error: e.message || "Unable to load more posts.",
              },
          );
      })
      .finally(() => {
        if (active.current === abort) {
          active.current = null;
          if (!abort.signal.aborted) setPending(false);
        }
      });
  }
  useEffect(() => {
    const element = sentinel.current;
    if (
      !element ||
      !next ||
      error ||
      pending ||
      !("IntersectionObserver" in window)
    )
      return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) append(next);
      },
      { rootMargin: "0px 0px 280px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [next, error, pending]);

  // Check the head without moving the reader or discarding older pages.
  const ready = !!batch && !error;
  useEffect(() => {
    if (!ready || newer) return;
    const abort = new AbortController();
    async function poll() {
      if (document.hidden || active.current) return;
      const version = edits.current;
      try {
        const page = await api<Page<Post>>(
          firstPage,
          "GET",
          undefined,
          abort.signal,
        );
        if (abort.signal.aborted || version !== edits.current) return;
        if (page.items[0]?.id !== firstId) {
          notify(true);
          return;
        }
        setBatch((prev) => {
          if (!prev) return prev;
          const fresh = new Map(page.items.map((p) => [p.id, p]));
          return {
            ...prev,
            items: prev.items.map((p) => fresh.get(p.id) ?? p),
          };
        });
      } catch {
        /* Retain the current page during a temporary network failure. */
      }
    }
    const timer = window.setInterval(poll, FEED_REFRESH_MS);
    return () => {
      abort.abort();
      window.clearInterval(timer);
    };
  }, [ready, newer, firstId]);

  return (
    <>
      <Title title="Community feed" refresh={refresh} />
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
      {newer && (
        <Button
          className="sticky top-[132px] z-10 justify-self-center lg:top-20"
          onClick={refresh}
        >
          <ArrowUpCircle data-icon="inline-start" />
          Show latest posts
        </Button>
      )}
      <State
        loading={!batch}
        refresh={refresh}
        error={!next ? error : undefined}
        empty={
          batch && !batch.items.length && !next
            ? "No posts yet. Share your first update."
            : undefined
        }
      >
        {batch?.items.map((p, index) => (
          <div key={p.id} className="grid gap-5">
            <Story
              post={p}
              me={me}
              update={(patch) => {
                edits.current++;
                setBatch(
                  (prev) =>
                    prev && {
                      ...prev,
                      items: patch
                        ? prev.items.map((item) =>
                            item.id === p.id ? { ...item, ...patch } : item,
                          )
                        : prev.items.filter((item) => item.id !== p.id),
                    },
                );
              }}
            />
            {index === 1 && <SponsoredPlacement />}
          </div>
        ))}
      </State>
      {next ? (
        <div
          ref={sentinel}
          className="grid justify-items-center gap-2"
          aria-live="polite"
        >
          {error && !pending && (
            <Alert variant="destructive">
              <AlertTitle>More posts couldn&apos;t load</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <Button
            variant="outline"
            disabled={pending}
            onClick={() => append(next)}
          >
            {pending ? (
              <>
                <LoaderCircle
                  data-icon="inline-start"
                  className="motion-safe:animate-spin"
                />
                Loading posts
              </>
            ) : error ? (
              "Try again"
            ) : (
              "Load more posts"
            )}
          </Button>
        </div>
      ) : (
        !!batch?.items.length && (
          <div className="grid justify-items-center gap-3 py-6 text-sm text-muted-foreground">
            <CheckCircle2 className="size-6 text-primary" />
            You&apos;ve reached the end
            <Button variant="ghost" onClick={() => window.scrollTo(0, 0)}>
              <ArrowUp data-icon="inline-start" />
              Back to top
            </Button>
          </div>
        )
      )}
    </>
  );
}
