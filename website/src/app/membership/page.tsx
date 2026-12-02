import type { Metadata } from 'next';
import MarketingPageShell, { type MarketingSection } from '@/components/MarketingPageShell';

export const metadata: Metadata = {
  title: 'Membership',
  description: 'Planned free and premium membership directions for Hindu Business Network. Registration and pricing are not live.',
};

const sections: MarketingSection[] = [
  {
    eyebrow: 'Two planned ways to participate',
    title: 'Start with a presence. Add more when it is useful.',
    copy: 'The product plan includes a free membership and a premium option. Their final features, eligibility, and prices have not been approved, and you cannot register or subscribe yet.',
    cards: [
      { number: '01 · PLANNED', title: 'Free membership', copy: 'A planned starting point for creating a business profile, discovering the community, participating in public features, and building professional connections. Final visibility rules and included features will be published before launch.', tone: 'sun' },
      { number: '02 · PLANNED', title: 'Premium membership', copy: 'Additional tools are being considered for advanced discovery, eligible messaging and contact access, profile customization, and analytics. Exact entitlements and prices are still to be decided.', tone: 'blue' },
    ],
  },
  {
    eyebrow: 'Before any plan opens',
    title: 'No surprises at checkout.',
    copy: 'Paid membership is not available. Before HBN offers a subscription, the details members need to make an informed choice will be visible.',
    bullets: [
      'The plan price, billing interval, applicable taxes, and any renewal terms.',
      'Included features and how premium access is checked across web and mobile.',
      'How to cancel, what happens when membership changes, and any refund rules.',
      'Where to get support and how to raise a billing or account question.',
    ],
    note: 'No account registration, payment, or subscription is available on this site today.',
  },
  {
    eyebrow: 'A considered free starting point',
    title: 'Build your presence before choosing extra tools.',
    copy: 'The planned free option is intended to let members introduce their work and explore the professional community.',
    bullets: [
      'Create a business profile with fields you choose to share.',
      'Discover businesses and professionals in the network.',
      'Learn the community rules and privacy choices before connecting.',
      'See clear information about any features reserved for another plan.',
    ],
    note: 'These features are under consideration and are not available for registration today.',
  },
  {
    eyebrow: 'Optional premium tools',
    title: 'Added value should be clear before anyone pays.',
    copy: 'A premium plan is being explored for members who may want additional business tools. Its final scope and suitability are still under review.',
    cards: [
      { title: 'More ways to present', copy: 'Profile customization ideas are being considered; final inclusions are not set.', tone: 'sun' },
      { title: 'Deeper discovery', copy: 'Advanced search or category tools may be explored as the directory develops.', tone: 'blue' },
      { title: 'Useful insights', copy: 'Any analytics feature would need clear definitions and privacy safeguards.', tone: 'coral' },
    ],
  },
  {
    eyebrow: 'Fair and clear pricing',
    title: 'Understand the full commitment upfront.',
    copy: 'If paid membership launches, the offer should make its price and terms easy to compare before checkout.',
    bullets: [
      'Show the total price, applicable taxes, and billing period.',
      'Explain renewal timing and how to cancel.',
      'State what happens to access when a plan ends or changes.',
      'Publish refund terms and a route for billing questions.',
    ],
    note: 'Pricing, payment provider, renewals, and refund terms have not been decided.',
  },
  {
    eyebrow: 'Choose when it is right for you',
    title: 'Membership should fit the way you work.',
    copy: 'The planned options are intended to support different business needs. No one should need to upgrade to understand the network or its rules.',
    cards: [
      { title: 'Explore first', copy: 'Review the community purpose and planned product before deciding whether to join.', tone: 'gold' },
      { title: 'Compare the details', copy: 'Check final plan features, limits, and terms when they are published.', tone: 'blue' },
      { title: 'Change with confidence', copy: 'Any live plan will need clear instructions for cancellation or changing membership.', tone: 'coral' },
    ],
    note: 'Membership is still in planning. There is no application, waitlist, or subscription form on this page.',
  },
];

export default function MembershipPage() {
  return <MarketingPageShell eyebrow="Membership" title="A network that grows with you." summary="HBN plans to keep useful business connections accessible while offering optional tools for members who want to deepen their reach." sections={sections} ctaTitle="Explore the idea behind HBN." ctaCopy="Learn why the network is being built and who it hopes to serve." ctaHref="/why-hbn" ctaLabel="Read our purpose" />;
}
