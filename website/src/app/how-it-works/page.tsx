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
];

export default function HowItWorksPage() {
  return <MarketingPageShell eyebrow="How it works" title="A clearer way to find your people." summary="HBN is planned as a professional journey that begins with a thoughtful business profile and grows through relevant discovery and trusted connections." sections={sections} ctaTitle="See what the network is becoming." ctaCopy="Explore the planned platform features, with what is and is not available clearly marked." ctaHref="/platform" ctaLabel="View the platform plan" />;
}
