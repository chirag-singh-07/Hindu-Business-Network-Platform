export type PageSection = {
  title: string;
  paragraphs?: string[];
  bullets?: string[];
};
export type SitePage = {
  title: string;
  eyebrow: string;
  summary: string;
  sections: PageSection[];
};

export const sitePages: Record<string, SitePage> = {
  about: {
    title: "A network for people who build.",
    eyebrow: "ABOUT HBN",
    summary:
      "Hindu Business Network is being shaped as a professional community where business owners can meet, share experience, and support one another.",
    sections: [
      {
        title: "Why we are building HBN",
        paragraphs: [
          "Building a business takes more than a good idea. It takes trusted relationships, practical knowledge, and people willing to make a meaningful introduction.",
          "HBN brings those parts together in one place, with a focus on useful connections and shared progress.",
        ],
      },
      {
        title: "A community with purpose",
        paragraphs: [
          "The platform is planned to help members present their businesses, discover other professionals, share updates, build connections, and learn from the wider network.",
          "Account sign-up, email verification, recovery, and sign-in now connect to backend authentication. Member profiles, directory discovery, social features, messaging, and paid services are still under development.",
        ],
      },
      {
        title: "Trust is built through clarity",
        paragraphs: [
          "Members should be able to understand what information is shared, how a connection works, and what is available at each stage. Profile visibility and privacy controls are part of the product plan.",
          "HBN has not yet finalized its eligibility, verification, or moderation rules. Those policies will be settled before the related features launch.",
        ],
      },
      {
        title: "Different experience, shared ambition",
        paragraphs: [
          "Every business has its own path. HBN is being shaped to make room for early ideas, established businesses, independent professionals, and people ready to learn from one another.",
          "The aim is to make participation useful at different stages, without expecting every member to approach business in the same way.",
        ],
      },
      {
        title: "What guides the community",
        bullets: [
          "Make introductions with care and respect people's time.",
          "Share experience honestly, including what you are still learning.",
          "Keep conversations constructive and give credit where it is due.",
          "Treat privacy and member choice as part of a trustworthy network.",
        ],
      },
      {
        title: "Built in thoughtful stages",
        paragraphs: [
          "HBN is being developed feature by feature. Account flows are connected for development testing, while member profiles, directory discovery, and community tools are being completed.",
          "We will explain each feature and its policies before opening it for general use.",
        ],
      },
    ],
  },
  "how-it-works": {
    title: "Meet. Connect. Grow together.",
    eyebrow: "HOW HBN WORKS",
    summary:
      "The member journey is being designed to make it easier to introduce your business and find people whose experience can help you move forward.",
    sections: [
      {
        title: "1. Build your member profile",
        paragraphs: [
          "Create a profile with the business details and introduction you choose to share. Planned visibility settings will let members review what appears to the community.",
          "Account registration and email verification now connect to backend auth. Profile creation and editing are still under development.",
        ],
      },
      {
        title: "2. Discover businesses and people",
        paragraphs: [
          "Explore a member directory to find businesses by their services, category, or location. Search, filters, and visibility rules are still being developed.",
        ],
      },
      {
        title: "3. Make useful connections",
        paragraphs: [
          "Request introductions, keep up with community updates, and learn from the experience members share. Connections and social features are planned, not live.",
        ],
      },
      {
        title: "4. Grow at your own pace",
        paragraphs: [
          "Membership options and additional tools may be introduced after the service scope, pricing, and operating policies are finalized. No paid plan is available on this site.",
        ],
      },
      {
        title: "A useful first introduction",
        paragraphs: [
          "A clear profile can help other members understand your work and the kind of connection you are looking for. Share only details you are comfortable making visible.",
        ],
      },
      {
        title: "Designed for considerate participation",
        bullets: [
          "You decide what business story to share.",
          "Connections should begin with a clear reason to reach out.",
          "Community updates should add value to other members.",
          "Platform policies and privacy choices should be easy to find.",
        ],
      },
      {
        title: "A staged launch",
        paragraphs: [
          "Member profile, directory, feed, and connection features are being developed in phases. Account sign-up, email verification, password recovery, and sign-in forms call backend auth; the complete member experience is not yet open.",
        ],
      },
    ],
  },
  membership: {
    title: "Membership built around community.",
    eyebrow: "MEMBERSHIP",
    summary:
      "HBN membership is planned to bring business owners and professionals into a shared network for discovery, relationships, and learning.",
    sections: [
      {
        title: "A place to start",
        paragraphs: [
          "The product plan includes a free starting tier and may include optional paid membership features in the future. Final benefits, eligibility, and availability are not confirmed.",
        ],
      },
      {
        title: "No payments are being collected",
        paragraphs: [
          "Pricing, taxes, billing frequency, renewal, cancellation, refunds, and payment provider have not been decided. This website has no checkout and does not accept membership payments.",
        ],
      },
      {
        title: "What we plan to build",
        bullets: [
          "Member and business profiles with visibility choices.",
          "A directory for discovering businesses and professionals.",
          "Community updates and member connections.",
          "Additional membership tools after product and policy decisions are complete.",
        ],
      },
      {
        title: "Before membership opens",
        paragraphs: [
          "HBN will publish the applicable terms, pricing, renewal and cancellation details, privacy information, and support contacts before asking anyone to join or pay.",
        ],
      },
      {
        title: "Participation comes first",
        paragraphs: [
          "The value of membership should come from useful relationships, thoughtful introductions, and knowledge shared across the community. Product features are being built to support those outcomes.",
        ],
      },
      {
        title: "Clear choices as the service grows",
        bullets: [
          "Understand which features are available at each stage.",
          "Review privacy and visibility information before sharing profile details.",
          "See complete pricing and renewal terms before any future purchase.",
          "Find support and policy information in one consistent place.",
        ],
      },
      {
        title: "No paid tier is available today",
        paragraphs: [
          "No membership fee is being collected through this website. The planned Free baseline and any possible paid tier remain subject to product, commercial, and policy decisions.",
        ],
      },
    ],
  },
  "privacy-policy": {
    title: "Privacy notice",
    eyebrow: "HBN · PRIVACY",
    summary:
      "What this public site does today and the privacy approach planned for future member features.",
    sections: [
      {
        title: "Who is responsible",
        paragraphs: [
          "Hindu Business Network (HBN) is currently a project name. The legal name and address of the organization responsible for the service have not been provided. This notice is a working pre-launch draft, not a final privacy notice.",
        ],
      },
      {
        title: "What this website collects today",
        paragraphs: [
          "The public website is informational. Its application source has no account registration, contact form, analytics tags, advertising pixels, checkout, or member posts. The hosting provider may process request and security information; provider, region, fields, and retention need confirmation.",
        ],
      },
      {
        title: "Information planned for member features",
        paragraphs: [
          "If member services launch, information may include account and verification details; business profile and contact fields selected for display; connections and member-submitted content; support and report records; and payment or campaign information if those services are introduced.",
        ],
      },
      {
        title: "Use, sharing, and visibility",
        paragraphs: [
          "Planned uses include providing requested features, service security, member support, handling reports, and administering memberships. Service providers may process information as needed, but providers and regions are not all selected. Private account fields should not appear in public directory responses.",
        ],
      },
      {
        title: "Retention, security, and requests",
        paragraphs: [
          "Retention periods, account deletion timelines, export procedures, privacy contact, and request process have not been finalized. The final notice will explain applicable choices and procedures before member information is collected. Do not send sensitive information through this public website.",
        ],
      },
      {
        title: "Children, recommendations, and updates",
        paragraphs: [
          "The planned member service is aimed at business owners and professionals; minimum age and eligibility remain to be confirmed. No member recommendation or ranking system is offered here. This draft was dated 28 November 2026 and must be reviewed against actual service practices before use.",
        ],
      },
    ],
  },
  "terms-of-service": {
    title: "Terms of use",
    eyebrow: "HBN · TERMS",
    summary:
      "Working terms for the public website and service topics that must be finalized before membership opens.",
    sections: [
      {
        title: "Status and scope",
        paragraphs: [
          "This is a pre-launch working draft for the HBN public website. It is not a completed membership agreement or checkout offer. Member registration, paid memberships, messaging, and advertising are not offered here.",
        ],
      },
      {
        title: "Using the public website",
        paragraphs: [
          "You may browse public pages for general information about the HBN project. Do not disrupt the site, bypass security controls, scrape in a way that harms availability, or use its content to mislead others. Pages may change while the project develops.",
        ],
      },
      {
        title: "Planned member accounts and content",
        paragraphs: [
          "The product plan includes profiles, discovery, connections, posts, membership options, messaging, and advertising. These functions are not offered through this site. Final rules for eligibility, account security, content rights, moderation, suspension, appeals, and account closure must be prepared before launch.",
        ],
      },
      {
        title: "Fees and cancellation",
        paragraphs: [
          "Prices, taxes, billing frequency, renewal, cancellation, refunds, and payment provider are not finalized. No membership purchase is available. Applicable terms will be shown before any checkout is introduced.",
        ],
      },
      {
        title: "Business information and third parties",
        paragraphs: [
          "Members should verify business information independently before entering a commercial relationship. A future directory listing or external link will not by itself guarantee or endorse a business. The public site currently has no member listings or transaction service.",
        ],
      },
      {
        title: "Operator and dispute details",
        paragraphs: [
          "The legal operator, service address, support contact, governing law, and dispute venue have not been supplied. They must be confirmed and reviewed before these draft terms are finalized or used as an agreement.",
        ],
      },
    ],
  },
  "community-guidelines": {
    title: "Community guidelines",
    eyebrow: "HBN · COMMUNITY",
    summary:
      "Draft principles for a respectful, useful, and privacy-conscious professional community.",
    sections: [
      {
        title: "Our purpose",
        paragraphs: [
          "HBN provides member profiles, posts, connections, reviews, and eligible direct messaging for useful introductions and business learning. These guidelines remain a draft and should be read alongside the current in-product policies.",
        ],
      },
      {
        title: "Participate with respect",
        bullets: [
          "Represent yourself and your business accurately.",
          "Disagree professionally; do not threaten, harass, or target other members.",
          "Ask before sharing another person’s contact details, messages, photographs, or non-public information.",
          "Keep introductions relevant and avoid repetitive solicitations or bulk messages.",
          "Disclose paid placements or material business relationships when they could affect a recommendation.",
        ],
      },
      {
        title: "Prohibited conduct",
        bullets: [
          "Fraud, impersonation, fake credentials, fabricated reviews, or reputation manipulation.",
          "Hateful conduct, discriminatory abuse, stalking, threats, or repeated unwanted contact.",
          "Sharing private information without permission or using member details for spam or harassment.",
          "Deceptive offers, unlawful content, phishing, malware, or attempts to bypass platform security.",
        ],
      },
      {
        title: "Reports and moderation",
        paragraphs: [
          "Members can report supported posts, comments, messages, and reviews for staff review. Response times, escalation, and appeals are still being defined; do not include unnecessary personal or sensitive information in a report.",
        ],
      },
      {
        title: "Inclusive professional community",
        paragraphs: [
          "Make room for different backgrounds, experience, and business perspectives. Do not use personal characteristics as a basis for abuse or exclusion. Final legal-notice and grievance contacts will be published when confirmed.",
        ],
      },
    ],
  },
  "advertising-policy": {
    title: "Advertising policy",
    eyebrow: "HBN · ADVERTISING",
    summary:
      "Draft standards for HBN’s limited free sponsored pilot. Paid placements are not available.",
    sections: [
      {
        title: "Free sponsored pilot",
        paragraphs: [
          "Eligible members may submit a saved ad draft for super-admin approval through the member workspace. Approval is required before a placement can appear. The pilot is free, limited, labeled Sponsored, and does not create a paid advertising contract or guarantee delivery.",
        ],
      },
      {
        title: "Advertiser responsibilities",
        bullets: [
          "Provide accurate business, product, service, pricing, and offer details.",
          "Have the rights and approvals needed for text, images, marks, and claims.",
          "Avoid deceptive claims, fake endorsements, and unsupported guarantees.",
          "Follow applicable law and any category rules published before campaigns open.",
        ],
      },
      {
        title: "Presentation, review, and targeting",
        paragraphs: [
          "Pilot placements are labeled Sponsored and reviewed before delivery. The pilot does not offer member targeting. Delivery is subject to daily limits, availability, and eligibility checks; advertiser reports do not reveal viewer identities.",
        ],
      },
      {
        title: "Restricted categories and substantiation",
        paragraphs: [
          "HBN plans to define restricted categories and review requirements before accepting campaigns. Advertisers may be asked to support material claims and confirm business identity. Those standards and document-handling practices are not yet set up.",
        ],
      },
      {
        title: "Billing, changes, and reporting",
        paragraphs: [
          "No campaign payment can be made through HBN. Paid advertising, pricing, taxes, billing, refunds, and paid campaign support remain deferred. Pilot members may cancel an open request, and aggregate delivery counts are not independently validated traffic.",
        ],
      },
      {
        title: "Contacts and draft status",
        paragraphs: [
          "The legal operator and advertising support contact are not yet supplied. This working draft must be reviewed and completed before ads are offered.",
        ],
      },
    ],
  },
  "cookie-policy": {
    title: "Cookie and storage notice",
    eyebrow: "HBN · COOKIES",
    summary:
      "What the public website is configured to use today and what must be disclosed if that changes.",
    sections: [
      {
        title: "Current public website",
        paragraphs: [
          "The public website source does not configure analytics or advertising tags, cross-site tracking pixels, or non-essential browser storage. It has no member sign-in session. A hosting provider may use technical mechanisms or access logs for delivery and security; its practices and retention need confirmation.",
        ],
      },
      {
        title: "What browser storage does",
        paragraphs: [
          "Cookies and similar browser storage can support a session, security, a preference, measurement, or advertising. A future member service may need essential session or security storage. Analytics, personalization, and advertising providers have not been selected.",
        ],
      },
      {
        title: "Choices and consent",
        paragraphs: [
          "You can manage storage through browser settings. The current public pages do not have a cookie preference panel because the app source does not configure optional analytics or advertising technologies. HBN will assess required choices before adding non-essential technologies.",
        ],
      },
      {
        title: "Duration and third parties",
        paragraphs: [
          "Future storage may last for one visit or persist until expiry or deletion. Member-service storage duration, hosting provider, and browser-facing behavior remain unknown. Any new technology should be inventoried and described before use.",
        ],
      },
      {
        title: "Questions and updates",
        paragraphs: [
          "This is a working draft dated 28 November 2026. It must be updated after deployment hosting and storage behavior are confirmed. A privacy contact has not been supplied; see the Legal Centre for pre-launch status.",
        ],
      },
    ],
  },
};

export const legalSlugs = [
  "privacy-policy",
  "terms-of-service",
  "community-guidelines",
  "advertising-policy",
  "cookie-policy",
];
