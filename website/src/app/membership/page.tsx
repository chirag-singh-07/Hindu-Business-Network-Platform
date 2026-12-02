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
];

export default function MembershipPage() {
  return <MarketingPageShell eyebrow="Membership" title="A network that grows with you." summary="HBN plans to keep useful business connections accessible while offering optional tools for members who want to deepen their reach." sections={sections} ctaTitle="Explore the idea behind HBN." ctaCopy="Learn why the network is being built and who it hopes to serve." ctaHref="/why-hbn" ctaLabel="Read our purpose" />;
}
