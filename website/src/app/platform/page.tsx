import type { Metadata } from 'next';
import MarketingPageShell, { type MarketingSection } from '@/components/MarketingPageShell';

export const metadata: Metadata = {
  title: 'What’s planned',
  description: 'A transparent overview of the product features planned for Hindu Business Network.',
};

const sections: MarketingSection[] = [
  {
    eyebrow: 'The planned platform',
    title: 'The essentials for a more connected business community.',
    copy: 'The product plan brings business identity, discovery, and member connection together. Every capability below is planned; none is available through the public website today.',
    cards: [
      { title: 'Business profiles', copy: 'A place to describe your business, work, services, and the information you choose to make visible.', tone: 'sun' },
      { title: 'Business discovery', copy: 'A directory intended to help members find businesses by relevant categories and locations.', tone: 'blue' },
      { title: 'Connections and community', copy: 'Tools for professional introductions and participation, with community guidelines and moderation.', tone: 'coral' },
      { title: 'Membership options', copy: 'A planned free starting point and additional premium tools, with exact entitlements and pricing still to be decided.', tone: 'gold' },
      { title: 'Messaging and notifications', copy: 'Member communication features are being considered with access rules, privacy, and membership entitlements in mind.', tone: 'blue' },
      { title: 'Advertising', copy: 'Business advertising is in the product plan. Formats, review rules, targeting, and prices are not finalized.', tone: 'sun' },
    ],
  },
  {
    eyebrow: 'Built in stages',
    title: 'Clarity before access.',
    copy: 'Each feature needs its policies, privacy behavior, and member experience defined before it is made available.',
    bullets: [
      'Publish membership scope and pricing before introducing a checkout.',
      'Explain profile visibility and contact controls before members list business details.',
      'Establish content reporting, moderation, and appeal procedures before opening member posts or messages.',
      'Use real product information and measured data; do not imply launches, reach, or business outcomes that have not happened.',
    ],
    note: 'Registration, business listings, messaging, paid membership, analytics, and advertising are not currently available.',
  },
  {
    eyebrow: 'A useful foundation',
    title: 'Start with the details that make discovery work.',
    copy: 'A dependable business profile and thoughtful directory can create a strong foundation for the wider network.',
    cards: [
      { title: 'A considered profile', copy: 'Present your business and the work you do in a clear, useful way.', tone: 'sun' },
      { title: 'Relevant discovery', copy: 'Find businesses using practical context such as category and location.', tone: 'blue' },
      { title: 'Member connections', copy: 'Build professional relationships with clear expectations and consent.', tone: 'coral' },
    ],
  },
  {
    eyebrow: 'Privacy and safety by design',
    title: 'Build the guardrails before opening the doors.',
    copy: 'Interactive features need privacy choices and working support processes alongside the interface.',
    bullets: [
      'Make profile visibility understandable before any details are published.',
      'Protect private contact information in discovery and communications.',
      'Prepare reporting, moderation, and appeal workflows before user content launches.',
      'Explain account, security, and data practices in accessible language.',
    ],
    note: 'These protections describe planning priorities; unfinished systems are not represented as active safeguards.',
  },
  {
    eyebrow: 'A staged roadmap',
    title: 'Introduce capabilities when their foundations are ready.',
    copy: 'HBN plans to develop core member tools before adding more complex commercial and communication features.',
    cards: [
      { title: 'First, the essentials', copy: 'Profile creation, discovery, and member controls need to work together.', tone: 'gold' },
      { title: 'Then, deeper exchange', copy: 'Connections and community features require clear rules and operational support.', tone: 'blue' },
      { title: 'Later, optional tools', copy: 'Messaging, premium features, and ads need final pricing, privacy, and service terms.', tone: 'coral' },
    ],
  },
  {
    eyebrow: 'A transparent product',
    title: 'Know what is ready and what is still being shaped.',
    copy: 'The platform pages will distinguish working features from ideas still under consideration so members can make informed choices.',
    bullets: [
      'No public launch dates or reach claims until they are confirmed.',
      'Publish membership entitlements and prices before enrollment.',
      'Explain any future advertising and sponsored placement clearly.',
      'Update product information as decisions are finalized.',
    ],
    note: 'All platform capabilities on this page are planned; the member product is not open.',
  },
];

export default function PlatformPlanPage() {
  return <MarketingPageShell eyebrow="What’s planned" title="A platform for discovery, connection, and growth." summary="Here’s the direction for HBN: practical business tools wrapped in a community experience rooted in trust and respect." sections={sections} ctaTitle="Membership is still taking shape." ctaCopy="Compare the planned free and premium directions. Pricing and availability will be published before enrollment." ctaHref="/membership" ctaLabel="See membership plans" />;
}
