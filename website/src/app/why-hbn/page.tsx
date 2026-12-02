import type { Metadata } from 'next';
import MarketingPageShell, { type MarketingSection } from '@/components/MarketingPageShell';

export const metadata: Metadata = {
  title: 'Our purpose',
  description: 'Why Hindu Business Network is being built and who the professional community is intended to serve.',
};

const sections: MarketingSection[] = [
  {
    eyebrow: 'The idea behind HBN',
    title: 'Good work deserves to be easier to discover.',
    copy: 'Many business relationships begin with a trusted introduction. HBN is being designed to help people share what they do, find relevant businesses, and create more room for those introductions to happen.',
    cards: [
      { title: 'Make your work visible', copy: 'A clear business presence can help people understand your services, experience, and the customers you serve.', tone: 'sun' },
      { title: 'Find useful connections', copy: 'A shared network can make it easier to discover businesses and professionals by their work and location.', tone: 'blue' },
      { title: 'Build trust over time', copy: 'Professional relationships grow through relevance, respect, and consistent participation—not a single profile view.', tone: 'coral' },
    ],
  },
  {
    eyebrow: 'A broad professional community',
    title: 'For many kinds of work, at every stage.',
    copy: 'The network is planned for Hindu business owners and professionals across different fields, business sizes, and stages of growth.',
    cards: [
      { title: 'Founders and entrepreneurs', copy: 'People starting, building, and growing businesses.', tone: 'gold' },
      { title: 'Professionals and specialists', copy: 'Independent practitioners and people offering professional services.', tone: 'blue' },
      { title: 'Traders and retailers', copy: 'Businesses serving customers, communities, and other businesses.', tone: 'coral' },
      { title: 'Makers and organizations', copy: 'Manufacturers, service providers, and business organizations.', tone: 'sun' },
    ],
  },
  {
    eyebrow: 'What we want to stand for',
    title: 'Community is strongest when it is built with care.',
    copy: 'Our direction is rooted in shared identity and cultural heritage, with a professional experience that welcomes useful participation and respects personal boundaries.',
    bullets: [
      'Put trust and respectful conduct at the heart of professional connection.',
      'Give people clarity about how their business details can be seen and shared.',
      'Make the network useful for members with different kinds of work and experience.',
      'Keep platform rules, membership choices, and paid placements transparent.',
    ],
    note: 'These are product principles in development. HBN has not opened membership or member services yet.',
  },
];

export default function WhyHbnPage() {
  return <MarketingPageShell eyebrow="Our purpose" title="Business grows stronger when people grow together." summary="Hindu Business Network is being built to help entrepreneurs and professionals discover one another, share their work, and build lasting business relationships." sections={sections} ctaTitle="A network built around meaningful business." ctaCopy="See the membership direction and what is being planned for the community." ctaHref="/membership" ctaLabel="Explore membership" />;
}
