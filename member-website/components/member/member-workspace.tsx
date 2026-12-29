"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  House,
  Compass,
  UsersRound,
  MessagesSquare,
  UserRound,
  UserRoundPlus,
  Star,
  Bell,
  PenLine,
  LogOut,
  Ticket,
  Newspaper,
  Bookmark,
  ChartNoAxesCombined,
  Settings,
  Megaphone,
  Trophy,
  Gift,
  ClipboardList,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ThemeControl } from "@/components/site/theme-control";
import { signOut } from "@/lib/member-session";
import { CreatePostForm } from "./create-post-form";
import {
  ConnectionsPage,
  Explore,
  Followers,
  Reviews,
  SavedPostList,
} from "./member-sections";
import { Feed } from "./feed";
import { Membership, Drafts } from "./services";
import { OwnProfile } from "./own-profile";
import { Messages, Notifications } from "./chat";
import {
  AccountSettings,
  MemberPosts,
  Reputation,
  Rankings,
} from "./account-tools";
import { AdCampaigns } from "./ad-campaigns";
import { NotificationCenter } from "./notification-center";
import { Referrals } from "./referrals";
import { Requirements } from "./requirements";
import { BusinessLeads } from "./business-leads";
import { NetworkingActivity } from "./networking-activity";
import { CityGroups } from "./city-groups";
import { Education } from "./education";
import { useMember } from "./session";
import { Person, useData, useAction, type Profile } from "./shared";

const links = [
  ["feed", "Home", House],
  ["posts", "My posts", Newspaper],
  ["saved", "Saved", Bookmark],
  ["explore", "Explore", Compass],
  ["connections", "Connections", UsersRound],
  ["followers", "Followers", UserRoundPlus],
  ["messages", "Messages", MessagesSquare],
  ["notifications", "Notifications", Bell],
  ["reviews", "Reviews", Star],
  ["membership", "Membership", Ticket],
  ["ad-drafts", "Ad drafts", Newspaper],
  ["ad-campaigns", "Campaigns", Megaphone],
  ["impact", "Your impact", ChartNoAxesCombined],
  ["rankings", "Rankings", Trophy],
  ["referrals", "Referrals", Gift],
  ["requirements", "Requirements", ClipboardList],
  ["business-leads", "Business leads", Gift],
  ["networking", "Networking activity", UsersRound],
  ["city-groups", "City groups & events", UsersRound],
  ["education", "Learning & credits", Trophy],
  ["profile", "My profile", UserRound],
  ["settings", "Settings", Settings],
] as const;
type View = (typeof links)[number][0] | "create-post";
function Navigation({ view }: { view: View }) {
  return (
    <nav
      aria-label="Member navigation"
      className="member-scroll flex gap-1.5 overflow-x-auto lg:flex-col lg:overflow-visible"
    >
      {links.map(([slug, name, Icon]) => (
        <Link
          key={slug}
          href={slug === "feed" ? "/member" : "/member/" + slug}
          aria-current={view === slug ? "page" : undefined}
          ref={(node) => {
            if (node && slug === view && node.parentElement)
              node.parentElement.scrollLeft = node.offsetLeft - 24;
          }}
          className={cn(
            "flex min-h-11 shrink-0 items-center gap-2.5 rounded-2xl px-3.5 text-sm font-medium transition-[background-color,color,transform,box-shadow] duration-200 motion-safe:hover:translate-x-0.5",
            view === slug
              ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
              : "text-muted-foreground hover:bg-accent hover:text-foreground",
          )}
        >
          <Icon className="size-[18px]" />
          {name}
        </Link>
      ))}
    </nav>
  );
}
function DirectoryPage({ view, me }: { view: View; me: string }) {
  const params = useSearchParams();
  const raw = params.get("peer") ?? "";
  const peer = /^[a-f0-9]{24}$/i.test(raw) ? raw : undefined;
  if (view === "messages") return <Messages me={me} peer={peer} />;
  if (view === "posts")
    return <MemberPosts author={params.get("author") ?? "me"} me={me} />;
  if (view === "connections")
    return (
      <ConnectionsPage
        key={params.toString()}
        initial={params.get("tab") ?? ""}
      />
    );
  return (
    <Explore peer={peer} me={me} connected={params.get("connected") === "1"} />
  );
}
export function MemberWorkspace({ view }: { view: View }) {
  const me = useMember();
  const profile = useData<Profile | null>("/members/me/profile");
  const { run, busy } = useAction();
  return (
    <div className="member-stage min-h-svh text-foreground">
      <header className="member-glass sticky top-0 z-20 border-x-0 border-t-0 shadow-sm">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/member" className="flex min-w-0 items-center gap-3">
            <Image
              src="/hbn-logo.jpg"
              alt=""
              width={40}
              height={40}
              priority
              className="rounded-full ring-2 ring-primary/20"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight">
                <span className="sm:hidden">HBN</span>
                <span className="hidden sm:inline">Hindu Business Network</span>
              </p>
              <p className="truncate text-xs font-medium text-primary">Member space</p>
            </div>
          </Link>
          <div className="flex items-center gap-1 sm:gap-3">
            <ThemeControl />
            <Button
              nativeButton={false}
              render={<Link href="/member/create-post" />}
              aria-label="Create post"
              className="px-3"
            >
              <PenLine data-icon="inline-start" />
              <span className="hidden sm:inline">Create post</span>
            </Button>
            <Button
              nativeButton={false}
              render={<Link href="/member/notifications" />}
              aria-label="Notifications"
              size="icon"
              variant="ghost"
            >
              <Bell />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              disabled={busy}
              aria-label="Sign out"
              title="Sign out"
              onClick={() => void run(signOut)}
            >
              <LogOut />
            </Button>
          </div>
        </div>
        <div className="relative px-3 pb-2 lg:hidden">
          <Navigation view={view} />
        </div>
      </header>
      <div
        className={cn(
          "mx-auto grid max-w-7xl grid-cols-1 items-start gap-6 px-3 py-5 sm:px-6 sm:py-8 lg:grid-cols-[220px_minmax(0,1fr)]",
          view === "feed" && "xl:grid-cols-[220px_minmax(0,1fr)_268px]",
        )}
      >
        <aside className="member-glass member-scroll sticky top-24 hidden max-h-[calc(100dvh-7rem)] min-w-0 overflow-y-auto rounded-[28px] p-3 lg:grid lg:gap-4">
          <Link href="/member/profile" className="min-w-0 rounded-2xl bg-accent/50 p-3 transition-colors hover:bg-accent">
            <Person
              name={profile.data?.displayName || "My account"}
              info={profile.data?.headline || me.email}
            />
          </Link>
          <Navigation view={view} />
        </aside>
        <main className="mx-auto grid w-full max-w-3xl min-w-0 grid-cols-1 gap-5 pb-10">
          {view === "feed" ? (
            <Feed me={me.id} />
          ) : view === "create-post" ? (
            <CreatePostForm />
          ) : view === "profile" ? (
            <OwnProfile profile={profile} me={me.id} />
          ) : view === "followers" ? (
            <Followers />
          ) : view === "notifications" ? (
            <NotificationCenter />
          ) : view === "membership" ? (
            <Membership />
          ) : view === "reviews" ? (
            <Reviews subject={me.id} own />
          ) : view === "ad-drafts" ? (
            <Drafts />
          ) : view === "ad-campaigns" ? (
            <AdCampaigns />
          ) : view === "saved" ? (
            <SavedPostList me={me.id} />
          ) : view === "impact" ? (
            <Reputation />
          ) : view === "rankings" ? (
            <Rankings />
          ) : view === "referrals" ? (
            <Referrals />
          ) : view === "requirements" ? (
            <Requirements />
          ) : view === "business-leads" ? (
            <BusinessLeads />
          ) : view === "networking" ? (
            <NetworkingActivity meId={me.id} />
          ) : view === "city-groups" ? (
            <CityGroups />
          ) : view === "education" ? (
            <Education />
          ) : view === "settings" ? (
            <AccountSettings />
          ) : (
            <Suspense fallback={<p role="status" className="p-5 text-sm text-muted-foreground">Loading member space…</p>}>
              <DirectoryPage view={view} me={me.id} />
            </Suspense>
          )}
        </main>
        {view === "feed" && (
          <aside className="sticky top-24 hidden gap-4 xl:grid">
            <Notifications compact />
            <Card>
              <CardContent className="grid gap-3">
                <h2 className="font-semibold">Grow your network</h2>
                <p className="text-sm leading-6 text-muted-foreground">
                  Browse member profiles, follow people and send connection
                  requests.
                </p>
                <Button
                  nativeButton={false}
                  render={<Link href="/member/explore" />}
                  variant="secondary"
                >
                  Explore members
                </Button>
              </CardContent>
            </Card>
          </aside>
        )}
      </div>
    </div>
  );
}
