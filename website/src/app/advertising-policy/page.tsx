import type { Metadata } from 'next';
import LegalPageShell, { type LegalSection } from '@/components/LegalPageShell';

export const metadata: Metadata = {
  title: 'Advertising policy',
  description: 'Pre-launch draft advertising standards for the planned Hindu Business Network platform.',
  robots: { index: false, follow: true },
};

const sections: LegalSection[] = [
  {
    id: 'availability',
    title: 'Advertising is not available yet',
    paragraphs: [
      'Advertising is part of the product plan, but HBN is not currently selling ad placements or running campaigns. Formats, prices, targeting, review timelines, billing, refunds, and advertiser support are still undecided.',
      'This draft describes proposed standards only. It does not offer inventory, promise approval, or create an advertising contract.',
    ],
  },
  {
    id: 'advertiser-responsibility',
    title: 'Advertiser responsibilities',
    paragraphs: ['If advertising launches, advertisers are expected to:'],
    bullets: [
      'Provide accurate business, product, service, pricing, and offer information.',
      'Hold the permissions and approvals needed for submitted text, images, marks, and claims.',
      'Avoid deceptive claims, fake endorsements, misleading comparisons, or guarantees that cannot be supported.',
      'Follow applicable law and any additional HBN category rules that are published before campaigns are accepted.',
    ],
  },
  {
    id: 'presentation-review',
    title: 'How advertisements should be presented',
    paragraphs: [
      'Paid placements should be clearly identified as advertising or sponsored content so members can distinguish them from ordinary community content. HBN will define formats and labels before accepting a campaign.',
      'HBN plans to review ads and may reject, pause, or remove material that does not meet final standards. The specific review criteria and notice or appeal process are not operational yet.',
    ],
  },
  {
    id: 'targeting-data',
    title: 'Targeting and personal data',
    paragraphs: [
      'No ad targeting system is live. Any future audience selection must be described before use, must respect member visibility choices, and must not expose private member information to advertisers. HBN has not finalized targeting options or data safeguards.',
    ],
  },
  {
    id: 'billing-complaints',
    title: 'Billing, complaints, and contact',
    paragraphs: [
      'Campaign pricing, taxes, billing, cancellation, refund terms, delivery reporting, complaints, and advertiser contacts will be disclosed before purchases begin. No campaign payment can be made through this website today.',
      'The legal operator and advertising support contact are not yet supplied and must be added before this policy is finalized.',
    ],
  },
];

export default function AdvertisingPolicyPage() {
  return <LegalPageShell eyebrow="HBN · Advertising" title="Advertising policy" summary="Proposed standards for clear, responsible business advertising if HBN introduces paid placements." sections={sections} />;
}
