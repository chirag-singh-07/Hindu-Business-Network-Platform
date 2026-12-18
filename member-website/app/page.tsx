import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  BriefcaseBusiness,
  Check,
  Compass,
  Handshake,
  HeartHandshake,
  Lightbulb,
  MessageCircle,
  Search,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

const spaces = [
  {
    icon: UsersRound,
    title: "Member directory",
    description: "Find people and businesses across the network.",
    label: "Explore members",
  },
  {
    icon: BriefcaseBusiness,
    title: "Business profiles",
    description: "Share what you do and discover trusted services.",
    label: "View businesses",
  },
  {
    icon: MessageCircle,
    title: "Community feed",
    description: "Keep up with updates, ideas, and opportunities.",
    label: "Join the conversation",
  },
];

const values = [
  {
    icon: HeartHandshake,
    title: "Relationships first",
    description:
      "Build familiarity and trust through meaningful connections over time.",
  },
  {
    icon: Lightbulb,
    title: "Knowledge shared",
    description:
      "Learn from the experience, ideas, and perspective of fellow business owners.",
  },
  {
    icon: ShieldCheck,
    title: "A thoughtful community",
    description:
      "A clear code of conduct helps keep participation respectful and constructive.",
  },
];

const steps = [
  {
    number: "01",
    title: "Create your introduction",
    description:
      "Tell the community who you are, what you do, and the kind of connections you hope to make.",
  },
  {
    number: "02",
    title: "Explore the network",
    description:
      "Browse member stories, business profiles, and conversations that spark your interest.",
  },
  {
    number: "03",
    title: "Take part and grow",
    description:
      "Start a conversation, share what you have learned, and support other members.",
  },
];

const questions = [
  {
    question: "Who is the network for?",
    answer:
      "HBN is being shaped for Hindu business owners, professionals, and people who want to build a stronger business community. Membership eligibility and community policies will be shared clearly as the platform develops.",
  },
  {
    question: "Is the member platform fully available?",
    answer:
      "Member accounts connect to the live HBN services for profiles, posts, discovery, connections, reviews, messaging where enabled, notifications, and account settings. Membership purchases and external push delivery are not available yet.",
  },
  {
    question: "What can I do as a member?",
    answer:
      "Share and discuss posts, manage your member and business profiles, discover people, build connections, save posts, message eligible connections, and manage your account and reviews.",
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen overflow-hidden">
      <section className="relative isolate border-b bg-card">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-44 -top-52 -z-10 size-[40rem] rounded-full border border-primary/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-32 -z-10 size-[30rem] rounded-full border border-primary/10"
        />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:gap-14 sm:px-8 sm:py-24 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-32">
          <div className="animate-enter max-w-2xl">
            <Badge
              variant="secondary"
              className="mb-6 gap-2 rounded-full px-3 py-1"
            >
              <Sparkles className="size-3.5" /> A community built on connection
            </Badge>
            <h1 className="text-balance text-[2.15rem] leading-[1.08] font-semibold tracking-tight min-[380px]:text-4xl sm:text-6xl">
              Good business starts with{" "}
              <span className="text-primary">good people.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground sm:mt-6 sm:text-lg sm:leading-8">
              Meet business owners, share what you are building, and grow
              through a network grounded in trust and community.
            </p>
            <div className="mt-7 flex flex-col gap-3 min-[420px]:flex-row min-[420px]:flex-wrap sm:mt-9">
              <Button
                size="lg"
                className="w-full min-[420px]:w-auto"
                render={<Link href="/register" />}
                nativeButton={false}
              >
                Join the network
                <ArrowRight data-icon="inline-end" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="w-full min-[420px]:w-auto"
                render={<Link href="#spaces" />}
                nativeButton={false}
              >
                Explore the community
                <Compass data-icon="inline-end" />
              </Button>
            </div>
            <div className="mt-8 flex min-w-0 items-center gap-3 text-sm text-muted-foreground sm:mt-10">
              <div className="flex -space-x-2">
                <Avatar className="size-9 border-2 border-card">
                  <AvatarFallback className="bg-accent text-accent-foreground">
                    A
                  </AvatarFallback>
                </Avatar>
                <Avatar className="size-9 border-2 border-card">
                  <AvatarFallback className="bg-secondary text-secondary-foreground">
                    R
                  </AvatarFallback>
                </Avatar>
                <Avatar className="size-9 border-2 border-card">
                  <AvatarFallback className="bg-muted">M</AvatarFallback>
                </Avatar>
              </div>
              <span className="min-w-0 text-pretty leading-5">
                A place to connect, contribute, and grow together
              </span>
            </div>
          </div>

          <div className="animate-enter animation-delay-150 relative mx-auto w-full max-w-xl">
            <div
              aria-hidden="true"
              className="float-soft absolute -right-4 -top-8 size-24 rounded-full bg-accent/70 blur-2xl sm:-right-8 sm:size-32"
            />
            <Card className="relative min-w-0 rounded-3xl border-border/70 shadow-2xl shadow-primary/10 transition-transform duration-500 hover:-translate-y-1">
              <CardHeader className="p-5 pb-4 sm:p-6 sm:pb-4">
                <div className="flex items-center justify-between gap-3">
                  <Badge variant="outline" className="rounded-full">
                    Your member space
                  </Badge>
                  <span className="flex size-10 items-center justify-center rounded-full bg-accent text-primary">
                    <Handshake />
                  </span>
                </div>
                <CardTitle className="pt-3 text-xl min-[380px]:text-2xl">
                  A network that moves with you
                </CardTitle>
                <CardDescription>
                  Thoughtful ways to take part in the community.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex min-w-0 flex-col gap-3 px-5 pb-5 sm:px-6 sm:pb-6">
                <div className="group flex min-w-0 items-center gap-3 rounded-xl bg-muted/70 p-3 transition-colors hover:bg-accent/60 sm:gap-4 sm:p-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-card text-primary shadow-sm">
                    <Search />
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium">Find your people</p>
                    <p className="text-sm text-muted-foreground">
                      Discover members by business and location.
                    </p>
                  </div>
                  <ArrowUpRight className="ml-auto size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </div>
                <div className="group flex min-w-0 items-center gap-3 rounded-xl bg-muted/70 p-3 transition-colors hover:bg-accent/60 sm:gap-4 sm:p-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-card text-primary shadow-sm">
                    <MessageCircle />
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium">Share what you are building</p>
                    <p className="text-sm text-muted-foreground">
                      Ideas, updates, and useful conversations.
                    </p>
                  </div>
                  <ArrowUpRight className="ml-auto size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </div>
                <Separator />
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-muted-foreground">
                    Made for shared progress
                  </span>
                  <span className="font-medium text-primary">
                    Together, we grow{" "}
                    <ArrowRight className="ml-1 inline size-4" />
                  </span>
                </div>
              </CardContent>
            </Card>
            <div className="animate-enter animation-delay-300 absolute -bottom-8 left-2 hidden items-center gap-3 rounded-2xl border bg-card p-3 shadow-lg sm:flex lg:-left-10">
              <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-primary">
                <HeartHandshake />
              </span>
              <div>
                <p className="text-sm font-medium">Rooted in community</p>
                <p className="text-xs text-muted-foreground">
                  Built for meaningful connections
                </p>
              </div>
            </div>
          </div>
        </div>
        <Link
          href="#spaces"
          className="mx-auto mb-6 flex w-fit items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowDown className="size-3.5 animate-bob" /> DISCOVER THE NETWORK
        </Link>
      </section>

      <section
        className="overflow-hidden bg-primary py-4 text-primary-foreground"
        aria-label="HBN community values"
      >
        <p className="sr-only">
          Connect, share knowledge, support one another, and grow together.
        </p>
        <div className="marquee-viewport" aria-hidden="true">
          <div className="marquee-track">
            {[0, 1].map((copy) => (
              <div
                key={copy}
                className="flex shrink-0 items-center gap-8 pr-8 text-sm font-semibold tracking-[0.16em] uppercase sm:gap-12 sm:text-base"
              >
                {(
                  [
                    "Connect with purpose",
                    "Share what you know",
                    "Support one another",
                    "Grow together",
                  ] as const
                ).map((phrase) => (
                  <span
                    key={phrase}
                    className="flex items-center gap-8 sm:gap-12"
                  >
                    <span>{phrase}</span>
                    <span className="size-1.5 rounded-full bg-primary-foreground/70" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="spaces"
        className="scroll-mt-24 mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24"
      >
        <div className="reveal-up mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Badge variant="secondary" className="mb-4 rounded-full">
              The member experience
            </Badge>
            <h2 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
              Your next opportunity can start here.
            </h2>
          </div>
          <p className="max-w-md text-muted-foreground">
            A welcoming space to meet, learn from, and support people building
            businesses in the community.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {spaces.map(({ icon: Icon, title, description, label }, index) => (
            <Card
              key={title}
              className={`hover-lift reveal-up rounded-2xl border-border/70 transition-shadow hover:shadow-lg hover:shadow-primary/5 animation-delay-${(index + 1) * 100}`}
            >
              <CardHeader>
                <span className="icon-nudge mb-2 flex size-11 items-center justify-center rounded-xl bg-accent text-primary">
                  <Icon />
                </span>
                <CardTitle>{title}</CardTitle>
                <CardDescription className="leading-6">
                  {description}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  variant="link"
                  className="h-auto p-0"
                  render={<Link href="/register" />}
                  nativeButton={false}
                >
                  {label}
                  <ArrowRight data-icon="inline-end" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="reveal-up mt-8 grid gap-5 overflow-hidden rounded-3xl border bg-card p-5 shadow-sm sm:p-7 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
          <div>
            <Badge variant="outline" className="mb-3 rounded-full">
              A network with room to grow
            </Badge>
            <h3 className="text-2xl font-semibold tracking-tight">
              Start with what matters to you.
            </h3>
            <p className="mt-3 leading-7 text-muted-foreground">
              Some members may be looking for a trusted introduction. Others
              want to share what they have learned or make their business easier
              to discover.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              {
                title: "Meet",
                detail: "Find people whose work and experience interest you.",
              },
              {
                title: "Share",
                detail: "Offer a useful idea, lesson, or perspective.",
              },
              {
                title: "Support",
                detail: "Help good work reach the right people.",
              },
            ].map((item, index) => (
              <div
                key={item.title}
                className={`rounded-2xl bg-muted/70 p-4 animation-delay-${(index + 1) * 100}`}
              >
                <span className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">
                  0{index + 1}
                </span>
                <h4 className="mt-3 font-semibold">{item.title}</h4>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y bg-card">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
          <div className="reveal-up">
            <Badge variant="secondary" className="mb-4 rounded-full">
              More than a directory
            </Badge>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              A community grows when everyone brings something.
            </h2>
            <p className="mt-5 leading-7 text-muted-foreground">
              HBN is being shaped around the simple idea that business can
              thrive when people share knowledge, open doors, and show up for
              one another.
            </p>
            <Button
              variant="outline"
              className="mt-7"
              render={<Link href="/about" />}
              nativeButton={false}
            >
              Our purpose
              <ArrowRight data-icon="inline-end" />
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {values.map(({ icon: Icon, title, description }, index) => (
              <Card
                key={title}
                className={`hover-lift reveal-up rounded-2xl bg-background animation-delay-${(index + 1) * 100}`}
              >
                <CardHeader>
                  <span className="mb-2 flex size-11 items-center justify-center rounded-xl bg-accent text-primary">
                    <Icon />
                  </span>
                  <CardTitle className="text-base">{title}</CardTitle>
                  <CardDescription className="leading-6">
                    {description}
                  </CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-[1fr_1fr] lg:items-center">
        <div className="group reveal-up relative aspect-[4/3] overflow-hidden rounded-3xl bg-muted shadow-xl shadow-primary/10">
          <Image
            src="/community-workshop.png"
            alt="Business owners sharing ideas around a table in a bright collaborative workspace"
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-foreground/70 via-transparent to-transparent"
          />
          <div className="absolute inset-x-0 bottom-0 p-6 text-background sm:p-8">
            <Badge variant="secondary" className="mb-3 rounded-full">
              Progress is shared
            </Badge>
            <p className="max-w-md text-xl font-semibold leading-snug sm:text-2xl">
              Every introduction can open a new door.
            </p>
          </div>
        </div>
        <div className="reveal-up lg:pl-6">
          <Badge variant="secondary" className="mb-4 rounded-full">
            People make the network
          </Badge>
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Bring your point of view. Leave room for someone else’s.
          </h2>
          <p className="mt-5 leading-7 text-muted-foreground">
            The most useful communities make space for different experiences.
            HBN is being designed to help members find common ground, exchange
            ideas, and create opportunities together.
          </p>
          <div className="mt-7 flex items-center gap-3 text-sm text-muted-foreground">
            <span className="flex size-9 items-center justify-center rounded-full bg-accent text-primary">
              <HeartHandshake className="size-4" />
            </span>
            <span>Respectful conversation. Shared momentum.</span>
          </div>
        </div>
      </section>

      <section
        id="how-it-works"
        className="scroll-mt-24 mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24"
      >
        <div className="reveal-up mx-auto mb-12 max-w-2xl text-center">
          <Badge variant="secondary" className="mb-4 rounded-full">
            A simple way to begin
          </Badge>
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Make your place in the network.
          </h2>
          <p className="mt-4 leading-7 text-muted-foreground">
            Start with an introduction. The rest grows from the conversations
            and connections you choose to make.
          </p>
        </div>
        <div className="relative grid gap-5 md:grid-cols-3">
          <div
            aria-hidden="true"
            className="absolute left-[17%] right-[17%] top-7 hidden border-t border-dashed border-primary/30 md:block"
          />
          {steps.map(({ number, title, description }, index) => (
            <div
              key={number}
              className={`reveal-up relative rounded-2xl bg-card p-6 ring-1 ring-border/70 transition-transform duration-300 hover:-translate-y-1 animation-delay-${(index + 1) * 100}`}
            >
              <div className="mb-6 flex items-center justify-between">
                <span className="relative z-10 flex size-14 items-center justify-center rounded-2xl border-4 border-background bg-accent font-semibold text-primary">
                  {number}
                </span>
                <span className="text-xs font-medium tracking-[0.18em] text-muted-foreground">
                  STEP {number}
                </span>
              </div>
              <h3 className="text-lg font-semibold">{title}</h3>
              <p className="mt-3 leading-6 text-muted-foreground">
                {description}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: "Introduce yourself",
              detail: "Tell people what you do and what you care about.",
            },
            {
              title: "Find your circle",
              detail: "Discover members whose experience fits your interests.",
            },
            {
              title: "Join the exchange",
              detail: "Ask a question or share something useful.",
            },
            {
              title: "Keep building",
              detail: "Let trust and familiarity grow over time.",
            },
          ].map((item, index) => (
            <div
              key={item.title}
              className={`reveal-up rounded-2xl border bg-card p-5 transition-colors hover:border-primary/30 hover:bg-accent/30 animation-delay-${(index + 1) * 100}`}
            >
              <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
                Part {index + 1}
              </p>
              <h3 className="mt-3 font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y bg-secondary/60">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 md:grid-cols-[1fr_auto] md:items-center">
          <div className="reveal-up max-w-3xl">
            <div className="mb-4 flex size-11 items-center justify-center rounded-xl bg-card text-primary shadow-sm">
              <BookOpen />
            </div>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Useful connections begin with a good conversation.
            </h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              Share a lesson, ask a thoughtful question, or introduce someone to
              a helpful contact. Small acts of support can strengthen the whole
              network.
            </p>
          </div>
          <Button
            size="lg"
            variant="outline"
            className="w-fit"
            render={<Link href="/how-it-works" />}
            nativeButton={false}
          >
            See how it works
            <ArrowRight data-icon="inline-end" />
          </Button>
        </div>
      </section>

      <section className="bg-primary text-primary-foreground">
        <div className="mx-auto grid max-w-7xl gap-7 px-5 py-16 sm:px-8 sm:py-20 md:grid-cols-[1fr_auto] md:items-center">
          <div className="reveal-up max-w-3xl">
            <Badge className="mb-4 rounded-full border-primary-foreground/30 bg-primary-foreground/10 text-primary-foreground">
              Built around belonging
            </Badge>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Business is stronger when progress is shared.
            </h2>
            <p className="mt-4 max-w-2xl leading-7 text-primary-foreground/80">
              Bring your experience, curiosity, and ambition. There is room to
              build something meaningful together.
            </p>
          </div>
          <Button
            size="lg"
            variant="secondary"
            className="w-fit transition-transform hover:-translate-y-0.5"
            render={<Link href="/register" />}
            nativeButton={false}
          >
            Take your first step
            <ArrowRight data-icon="inline-end" />
          </Button>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24">
        <div className="reveal-up grid gap-8 rounded-3xl border bg-card p-7 shadow-sm sm:p-10 lg:grid-cols-[1fr_0.9fr] lg:items-center lg:p-14">
          <div>
            <Badge variant="outline" className="mb-4 rounded-full">
              Membership
            </Badge>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Find the right way to take part.
            </h2>
            <p className="mt-4 max-w-xl leading-7 text-muted-foreground">
              Explore the membership approach and see how HBN is planning to
              support an active, connected business community.
            </p>
            <Button
              className="mt-7"
              render={<Link href="/membership" />}
              nativeButton={false}
            >
              Explore membership
              <ArrowRight data-icon="inline-end" />
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              "Build a profile for your work",
              "Discover businesses and people",
              "Learn through shared experience",
              "Contribute to the community",
            ].map((item) => (
              <div
                key={item}
                className="flex items-start gap-3 rounded-xl bg-muted/70 p-4 text-sm leading-6"
              >
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
                  <Check className="size-3" />
                </span>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y bg-card">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-[0.75fr_1.25fr]">
          <div className="reveal-up">
            <Badge variant="secondary" className="mb-4 rounded-full">
              A few helpful details
            </Badge>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Questions about HBN?
            </h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              Here is what to know as the member experience takes shape.
            </p>
            <Link
              href="/legal"
              className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
            >
              Visit the legal centre
              <ArrowUpRight className="size-4" />
            </Link>
          </div>
          <div className="grid content-start gap-3">
            {questions.map(({ question, answer }, index) => (
              <details
                key={question}
                className={`faq-row reveal-up group rounded-xl border bg-background px-5 py-4 animation-delay-${(index + 1) * 100}`}
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
                  {question}
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-primary transition-transform duration-300 group-open:rotate-45">
                    <span aria-hidden="true">+</span>
                  </span>
                </summary>
                <p className="max-w-2xl pt-3 leading-6 text-muted-foreground">
                  {answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section id="about" className="relative isolate overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br from-accent via-background to-secondary"
        />
        <div className="mx-auto flex max-w-7xl flex-col gap-7 px-5 py-16 sm:px-8 sm:py-20 md:flex-row md:items-center md:justify-between">
          <div className="reveal-up max-w-2xl">
            <p className="font-medium text-primary">
              A stronger network, together
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Bring your experience. Find new ways to grow.
            </h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              Take the first step toward a more connected business community.
            </p>
          </div>
          <Button
            size="lg"
            className="w-fit transition-transform hover:-translate-y-0.5"
            render={<Link href="/register" />}
            nativeButton={false}
          >
            Get started
            <ArrowRight data-icon="inline-end" />
          </Button>
        </div>
      </section>
    </main>
  );
}
