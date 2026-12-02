import type { Metadata } from 'next';
import MarketingPageShell, { type MarketingSection } from '@/components/MarketingPageShell';

export const metadata: Metadata = {
  title: 'How it works',
  description: 'A look at the planned member journey for finding and building professional connections through HBN.',
};

const sections: MarketingSection[] = [
  {
    eyebrow: 'A clear path to connection',
    title: 'Start with your work. Grow through relationships.',
    copy: 'The planned experience is designed to help people move from a useful introduction to a professional connection at their own pace.',
    cards: [
      { number: '01', title: 'Introduce your business', copy: 'Create a business profile with the details you choose to share and a clear description of what you offer.', tone: 'sun' },
      { number: '02', title: 'Discover relevant people', copy: 'Explore businesses and professionals by category and location, with enough context to understand what they do.', tone: 'blue' },
      { number: '03', title: 'Connect with intention', copy: 'Take a respectful next step, build a connection, and develop the relationship through meaningful participation.', tone: 'coral' },
    ],
  },
  {
    eyebrow: 'Designed for confidence',
    title: 'Useful connections need clear expectations.',
    copy: 'HBN is planning the supporting details that help members participate with confidence—not only the profile and discovery screens.',
    bullets: [
      'Privacy controls that explain which business and contact details are visible.',
      'Community standards that set expectations for respectful professional conduct.',
      'Clear membership information before any paid plan or restricted feature is offered.',
      'A report and support process before member content or messaging becomes available.',
    ],
    note: 'The account, directory, connection, messaging, and membership journeys are not live. Final screens, rules, and availability will be shared before onboarding opens.',
  },
  {
    eyebrow: 'A profile with purpose',
    title: 'Help people understand what you do.',
    copy: 'A useful business profile should answer the basic questions a potential connection has before reaching out.',
    bullets: [
      'Describe the work, products, or services you offer in plain language.',
      'Share relevant experience and the kinds of relationships you are looking for.',
      'Choose which business details are visible in discovery.',
      'Keep claims accurate and update information when it changes.',
    ],
  },
  {
    eyebrow: 'Discovery with context',
    title: 'Find people by what matters to your work.',
    copy: 'The planned directory is intended to make discovery more considered than a long list of names.',
    cards: [
      { title: 'Relevant categories', copy: 'Narrow discovery around fields and services that match your needs.', tone: 'sun' },
      { title: 'Useful location context', copy: 'Understand where a business works or serves customers, based on details it chooses to share.', tone: 'blue' },
      { title: 'A clearer next step', copy: 'Review a profile and decide whether to connect at your own pace.', tone: 'coral' },
    ],
    note: 'Search filters and directory behavior are planned and may change before launch.',
  },
  {
    eyebrow: 'Connections that respect choice',
    title: 'An introduction should open a door, not create pressure.',
    copy: 'HBN plans to make professional outreach useful while giving members control over their availability and contact details.',
    bullets: [
      'Share contact information only through clear visibility choices.',
      'Keep requests relevant and explain why you are reaching out.',
      'Accept that another member may not be available or interested.',
      'Use reporting and blocking tools if those features are introduced.',
    ],
  },
  {
    eyebrow: 'Support behind the experience',
    title: 'Clear rules are part of the journey.',
    copy: 'Profiles, discovery, and connections need dependable supporting processes to help members participate with confidence.',
    cards: [
      { title: 'Visible expectations', copy: 'Community guidelines explain how members should treat one another.', tone: 'gold' },
      { title: 'Privacy by choice', copy: 'Members should understand which information is public and what stays private.', tone: 'blue' },
      { title: 'Help when needed', copy: 'Support and reporting routes must be ready before interactive features open.', tone: 'coral' },
    ],
    note: 'These support features are not operating yet. HBN will publish the final process before onboarding.',
  },
];

export default function HowItWorksPage() {
  return <MarketingPageShell eyebrow="How it works" title="A clearer way to find your people." summary="HBN is planned as a professional journey that begins with a thoughtful business profile and grows through relevant discovery and trusted connections." sections={sections} ctaTitle="See what the network is becoming." ctaCopy="Explore the planned platform features, with what is and is not available clearly marked." ctaHref="/platform" ctaLabel="View the platform plan" />;
}
