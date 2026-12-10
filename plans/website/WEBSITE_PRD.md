# Website PRD
Next.js/TypeScript proposed for public SEO pages and authenticated member workspace, separated by route/data access boundaries. Member areas: onboarding/profile editor, directory/search, business detail, feed/composer, connections, membership/checkout/history, messages, reputation/reviews, rankings, ad dashboard, notifications, privacy/security. Public: home, how it works, membership comparison, trust/verification, policies, contact and intentionally public business pages. Never leak private fields through HTML, caches, search indexes or analytics. Responsive, keyboard/screen-reader accessible; loading/empty/error states and meaningful gate explanations. Checklist: [ ] routing/auth [ ] token/components [ ] public/private boundary [ ] metadata/robots/sitemap [ ] pagination/error patterns.

## Member website foundation (2026-12-10)
- `member-website/` is initialized as a Next.js 16 App Router / React 19 / TypeScript app with Tailwind CSS v4 and shadcn/ui `base-nova` Base UI components.
- The initial public-facing landing shell uses white surfaces and orange primary/accent semantic tokens. Login and registration links are placeholders; those routes and authentication/API integration are not implemented.
- Port is `3004`; theme tokens are in `member-website/app/globals.css`. See its README and Phase 12 checkpoint for verification and next steps.
