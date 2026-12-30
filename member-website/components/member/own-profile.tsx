"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import {
  BriefcaseBusiness,
  Crown,
  Grid3X3,
  MapPin,
  Pencil,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { memberApiFetch } from "@/lib/member-session";
import { Account } from "./services";
import { State, useData, useList, type Page, type Plan, type Profile } from "./shared";
import { Story, type Post } from "./story";

type Business = {
  businessName: string;
  industry?: string;
  description?: string;
  city?: string;
  state?: string;
  website?: string;
  contactEmail?: string;
  contactPhone?: string;
  verificationStatus?: string;
  visibility?: string;
  logoFileName?: string;
};
type Stats = { posts: number; followers: number; following: number };

function usePrivateImage(path: string | null) {
  const [state, setState] = useState<{
    path: string;
    url: string;
    failed: boolean;
  }>();
  useEffect(() => {
    if (!path) return;
    const abort = new AbortController();
    let objectUrl = "";
    void memberApiFetch(path, { signal: abort.signal })
      .then(async (response) => {
        if (!response.ok) {
          setState({ path, url: "", failed: true });
          return;
        }
        const blob = await response.blob();
        if (abort.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setState({ path, url: objectUrl, failed: false });
      })
      .catch(() => {
        if (!abort.signal.aborted) setState({ path, url: "", failed: true });
      });
    return () => {
      abort.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [path]);
  return state?.path === path ? state : undefined;
}

function ProfilePostTile({
  post,
  onSelect,
}: {
  post: Post;
  onSelect: () => void;
}) {
  const image = usePrivateImage(post.image ? `/posts/${post.id}/image` : null);
  return (
    <button
      type="button"
      onClick={onSelect}
      className="group relative aspect-square min-w-0 overflow-hidden rounded-2xl bg-card text-left shadow-sm ring-1 ring-border transition duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transform-none"
      aria-label={`View post: ${post.content.slice(0, 80)}`}
    >
      {image?.url ? (
        <Image
          unoptimized
          fill
          sizes="(max-width: 640px) 33vw, 220px"
          src={image.url}
          alt=""
          className="object-cover transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:transform-none"
        />
      ) : post.image && !image?.failed ? (
        <span className="absolute inset-0 animate-pulse bg-muted" />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-accent p-3 text-center text-xs font-medium leading-relaxed text-foreground sm:p-5 sm:text-sm">
          <span className="line-clamp-6">{post.content}</span>
        </span>
      )}
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-3 pb-3 pt-8 text-xs font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
        {post.likes} likes · {post.comments} comments
      </span>
    </button>
  );
}

function ProfileCanvas({
  profile,
  me,
  peerId,
  ownBadge,
  children,
}: {
  profile: ReturnType<typeof useData<Profile | null>>;
  me: string;
  peerId?: string;
  ownBadge?: "premium" | null;
  children?: ReactNode;
}) {
  const own = !peerId;
  const business = useData<Business | null>(
    own
      ? "/members/me/business-profile"
      : `/members/${peerId}/business-profile`,
  );
  const stats = useData<Stats>(
    own ? "/members/me/stats" : `/members/${peerId}/stats`,
  );
  const posts = useList<Post, Page<Post> & { total?: number }>(
    own ? "/posts/author/me" : `/posts/author/${peerId}`,
    "cursor",
  );
  const [tab, setTab] = useState<"posts" | "about" | "edit">("posts");
  const [selected, setSelected] = useState<string | null>(null);
  const logo = usePrivateImage(
    own
      ? business.data?.logoFileName
        ? "/members/me/business-logo"
        : null
      : business.data
        ? `/members/${peerId}/business-logo`
        : null,
  );
  const name =
    profile.data?.displayName ||
    profile.data?.fullName ||
    (own ? "Your profile" : "Member profile");
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  const location = [profile.data?.city, profile.data?.state]
    .filter(Boolean)
    .join(", ");
  const selectedPost = posts.data?.items.find((post) => post.id === selected);
  const premium = own ? ownBadge === "premium" : profile.data?.membershipBadge === "premium";

  if (profile.loading || profile.error)
    return (
      <State {...profile}>
        <></>
      </State>
    );

  return (
    <div className="min-w-0 space-y-5">
      <section
        className="overflow-hidden rounded-[28px] border bg-card shadow-sm"
        aria-label={own ? "My profile" : `${name}'s profile`}
      >
        <div className="relative h-32 bg-gradient-to-br from-primary via-primary/80 to-accent sm:h-44">
          <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_20%_30%,white_0,transparent_35%),radial-gradient(circle_at_80%_80%,white_0,transparent_30%)]" />
        </div>
        <div className="relative px-4 pb-6 sm:px-8">
          <div className="-mt-12 flex items-end justify-between gap-3 sm:-mt-16">
            <div className="relative grid size-24 shrink-0 place-items-center overflow-hidden rounded-full border-[5px] border-card bg-primary/10 text-2xl font-semibold text-primary shadow-md sm:size-32 sm:text-3xl">
              {logo?.url ? (
                <Image
                  unoptimized
                  fill
                  sizes="128px"
                  src={logo.url}
                  alt={`${business.data?.businessName ?? name} picture`}
                  className="object-cover"
                />
              ) : (
                initials
              )}
            </div>
            {own ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setTab("edit")}
                className="mb-1 rounded-full"
              >
                <Pencil data-icon="inline-start" /> Edit profile
              </Button>
            ) : (
              <Button
                size="sm"
                variant="outline"
                className="mb-1 rounded-full"
                onClick={() => setTab("about")}
              >
                About member
              </Button>
            )}
          </div>
          <div className="mt-4 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {name}
              </h1>
              {premium && <Badge><Crown /> Premium member</Badge>}
              {business.data?.verificationStatus === "verified" && (
                <Badge variant="secondary">
                  <ShieldCheck /> Verified business
                </Badge>
              )}
            </div>
            {profile.data?.headline && (
              <p className="text-sm font-medium text-foreground/80">
                {profile.data.headline}
              </p>
            )}
            {business.data?.businessName && (
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <BriefcaseBusiness className="size-4 text-primary" />
                {business.data.businessName}
              </p>
            )}
            {location && (
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin className="size-4" />
                {location}
              </p>
            )}
            {profile.data?.bio && (
              <p className="max-w-xl whitespace-pre-wrap text-sm leading-6">
                {profile.data.bio}
              </p>
            )}
          </div>
          <div className="mt-5 grid grid-cols-3 divide-x rounded-2xl border bg-muted/40 py-3 text-center">
            {(
              [
                ["Posts", stats.data?.posts],
                ["Followers", stats.data?.followers],
                ["Following", stats.data?.following],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="grid gap-0.5 px-1">
                <strong className="text-lg tabular-nums sm:text-xl">
                  {stats.loading || stats.error ? "—" : (value ?? 0)}
                </strong>
                <span className="text-xs text-muted-foreground sm:text-sm">
                  {label}
                </span>
              </div>
            ))}
          </div>
          {stats.error && (
            <p className="mt-2 text-xs text-destructive">
              Statistics are unavailable.{" "}
              <button className="underline" onClick={stats.refresh}>
                Retry
              </button>
            </p>
          )}
        </div>
      </section>

      <div
        role="tablist"
        aria-label="Profile sections"
        className={`grid ${own ? "grid-cols-3" : "grid-cols-2"} rounded-2xl border bg-card p-1`}
      >
        {(
          [
            ["posts", "Posts", Grid3X3],
            ["about", "About", UsersRound],
            ["edit", "Edit", Pencil],
          ] as const
        )
          .filter(([key]) => own || key !== "edit")
          .map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={`flex min-h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-colors ${tab === key ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
            >
              <Icon className="size-4" />
              {label}
            </button>
          ))}
      </div>

      {tab === "posts" && (
        <section
          aria-label={own ? "My posts" : `${name}'s posts`}
          className="space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">
                {own ? "Your posts" : "Posts"}
              </h2>
              <p className="text-sm text-muted-foreground">
                {own
                  ? "The stories you have shared with HBN."
                  : `Updates shared by ${name}.`}
              </p>
            </div>
            {own && (
              <Button
                nativeButton={false}
                render={<Link href="/member/create-post" />}
                size="sm"
              >
                New post
              </Button>
            )}
          </div>
          <State
            loading={posts.loading}
            error={posts.error}
            refresh={posts.refresh}
            empty={
              posts.data?.items.length
                ? undefined
                : own
                  ? "No posts yet. Share your first update with the network."
                  : "No visible posts yet."
            }
          >
            <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
              {posts.data?.items.map((post) => (
                <ProfilePostTile
                  key={post.id}
                  post={post}
                  onSelect={() => setSelected(post.id)}
                />
              ))}
            </div>
          </State>
          {selectedPost && (
            <div id="selected-post" className="scroll-mt-28">
              <Story
                key={selectedPost.id}
                post={selectedPost}
                me={me}
                update={posts.refresh}
              />
            </div>
          )}
          {posts.pager}
        </section>
      )}

      {tab === "about" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardContent className="space-y-3 py-5">
              <h2 className="font-semibold">About you</h2>
              <p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                {profile.data?.bio ||
                  (own
                    ? "Add a bio to tell the community about yourself."
                    : "No bio shared yet.")}
              </p>
              {location && <p className="text-sm">Based in {location}</p>}
              {own && !profile.data && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setTab("edit")}
                >
                  Complete profile
                </Button>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-3 py-5">
              <h2 className="font-semibold">Business</h2>
              {!own && business.error?.toLowerCase().includes("not found") ? (
                <p className="text-sm text-muted-foreground">
                  Business information is not shared.
                </p>
              ) : (
                <State
                  loading={business.loading}
                  error={business.error}
                  refresh={business.refresh}
                >
                  {business.data ? (
                    <>
                      <p className="font-medium">
                        {business.data.businessName}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {[
                          business.data.industry,
                          business.data.city,
                          business.data.state,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      {business.data.description && (
                        <p className="text-sm leading-6">
                          {business.data.description}
                        </p>
                      )}
                      {business.data.website && (
                        <a
                          className="text-sm text-primary underline"
                          href={business.data.website}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Business website
                        </a>
                      )}
                      {business.data.contactEmail && (
                        <p className="text-sm">{business.data.contactEmail}</p>
                      )}
                      {business.data.contactPhone && (
                        <p className="text-sm">{business.data.contactPhone}</p>
                      )}
                    </>
                  ) : (
                    <>
                      <p className="text-sm text-muted-foreground">
                        {own
                          ? "Your business profile has not been set up yet."
                          : "Business information is not shared."}
                      </p>
                      {own && (
                        <Button
                          nativeButton={false}
                          render={<Link href="/member/business-setup" />}
                          size="sm"
                          variant="outline"
                        >
                          Set up business
                        </Button>
                      )}
                    </>
                  )}
                </State>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {own && tab === "edit" && <Account profile={profile} />}
      {children}
    </div>
  );
}

export function OwnProfile({
  profile,
  me,
}: {
  profile: ReturnType<typeof useData<Profile | null>>;
  me: string;
}) {
  const membership = useData<Plan>("/membership/me");
  return <ProfileCanvas profile={profile} me={me} ownBadge={membership.data?.tier === "premium" ? "premium" : null} />;
}

export function PeerProfile({
  id,
  me,
  children,
}: {
  id: string;
  me: string;
  children?: ReactNode;
}) {
  const profile = useData<Profile | null>(`/members/${id}/profile`);
  return (
    <ProfileCanvas key={id} profile={profile} me={me} peerId={id}>
      {children}
    </ProfileCanvas>
  );
}
