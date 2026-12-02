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
];

export default function PlatformPlanPage() {
  return <MarketingPageShell eyebrow="What’s planned" title="A platform for discovery, connection, and growth." summary="Here’s the direction for HBN: practical business tools wrapped in a community experience rooted in trust and respect." sections={sections} ctaTitle="Membership is still taking shape." ctaCopy="Compare the planned free and premium directions. Pricing and availability will be published before enrollment." ctaHref="/membership" ctaLabel="See membership plans" />;
}
