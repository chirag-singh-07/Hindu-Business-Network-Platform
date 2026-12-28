[VPS installation, updates and rollback](../VPS-DEPLOYMENT.txt)

# HBN Public Landing Website

`/city-groups`, `/city-groups/[slug]`, and `/events/[eventId]` are public,
shareable city-group and event pages backed by anonymous read-only API routes.
Visitors create a free verified member account before registering for events.

The public landing page for Hindu Business Network, built with Next.js App Router, TypeScript, GSAP ScrollTrigger, and a small Animate.css entrance treatment. The page uses the approved HBN logo and its yellow, saffron, vermilion, and blue palette. The homepage points to free member registration, the public business directory and moderated business opportunities. Paid checkout stays disabled until gateway and legal release checks pass. The footer links to a legal centre containing policy drafts; those routes use `noindex` until finalized.

The main navbar links to `/businesses`, `/why-hbn`, `/how-it-works`, `/platform`, and `/membership`. The business directory at `/businesses` and shareable detail pages at `/businesses/:businessId` read only explicitly public listings from the Nest API. Each filter is bounded server-side; public contact details require a separate owner opt-in. Directory and profile pages appear in search indexing, while legal drafts remain excluded.

## Requirements

- Node.js 24.15 or newer on Node 24.x
- npm 11 or newer

## Local development

```powershell
cd website
npm install
npm run dev
```

Open `http://localhost:3001`. The public site uses port 3001 locally so the Nest API can run at its default port 3000 at the same time. Useful commands are `npm run lint`, `npm run typecheck`, and `npm run build`; `npm start` serves a production build locally at port 3001.

## Configuration

Set `NEXT_PUBLIC_SITE_URL` to the canonical HTTPS origin in production, for example `https://example.com`. This enables canonical metadata, the sitemap, and organization structured data. Set `NEXT_PUBLIC_MEMBER_SITE_URL` to the member site origin for signup links. `HBN_API_BASE_URL` is a server-only setting used by the public business directory and logo proxy; local development defaults to `http://localhost:3000/api/v1`, and the VPS release sets `https://api.hindubusinessnetwork.in/api/v1` in the shared website environment file for build and runtime. `NEXT_PUBLIC_HBN_WHATSAPP_NUMBER` accepts HBN's public international phone number using digits only; when it is blank or invalid, the floating contact button is hidden. The directory displays only public opt-in profiles, and business contacts appear only with a separate public opt-in.

## Performance and accessibility

The page is server-rendered, uses Next Image for the logo, stays with local system font stacks to avoid external font requests, and defers GSAP/ScrollTrigger loading until after the first render. GSAP only animates elements as they enter view and respects reduced-motion preferences. Semantic landmarks, skip navigation, visible keyboard focus, responsive layouts, native disclosure controls, and reduced-motion CSS are included.

## Security and deployment

`next.config.ts` sets baseline response headers and a restrictive Content Security Policy suitable for this page's current same-origin assets. Review and adjust policy sources deliberately if analytics, a CDN, remote images, or external embeds are added. Deploy behind HTTPS, set `NEXT_PUBLIC_SITE_URL`, and use the hosting provider's secret management for any future server-only credentials. Keep Next.js and dependencies updated and review advisories before releases.

Account onboarding and the member application are not implemented by this public landing site. The authenticated product will use the NestJS API and MongoDB; mobile clients are planned in Flutter.
# Public site environment

Copy `.env.example` to `.env.local` for local development. Set
`NEXT_PUBLIC_HBN_WHATSAPP_NUMBER` to HBN's official phone number in international
digits only to show the floating WhatsApp contact action; leave it blank to hide
the action. The production release reads public-site settings from
`/srv/hbn/shared/website.env`. The member-site URL is set to the production
members subdomain by the release script.
