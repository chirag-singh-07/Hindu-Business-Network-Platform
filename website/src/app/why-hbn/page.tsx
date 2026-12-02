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
  {
    eyebrow: 'The value of a shared network',
    title: 'Make the first introduction feel more useful.',
    copy: 'A network can help people move beyond a name or logo and understand the work, experience, and needs behind a business.',
    cards: [
      { title: 'Show the context', copy: 'Present services, expertise, and business goals in one considered profile.', tone: 'sun' },
      { title: 'Find a closer fit', copy: 'Discover people whose work, location, or experience is relevant to what you need.', tone: 'blue' },
      { title: 'Start with respect', copy: 'Make introductions with clear intent and room for the other person to respond.', tone: 'coral' },
    ],
  },
  {
    eyebrow: 'Trust takes practice',
    title: 'A strong community is shaped by how people show up.',
    copy: 'Shared identity can create a starting point for connection. Long-term trust still comes from thoughtful business practices and reliable participation.',
    bullets: [
      'Keep business information clear and current.',
      'Be transparent about paid relationships and commercial interests.',
      'Respect privacy, boundaries, and different ways of doing business.',
      'Use community tools to support genuine professional exchange.',
    ],
    note: 'These expectations are being developed for a future member experience; community features are not live.',
  },
  {
    eyebrow: 'Built around real work',
    title: 'A home for businesses at different stages.',
    copy: 'HBN is intended to serve people building a first venture, growing an established company, or contributing specialist expertise.',
    cards: [
      { title: 'Early ideas', copy: 'Find peers and practical perspectives while shaping a new business.', tone: 'gold' },
      { title: 'Growing teams', copy: 'Build new relationships with customers, suppliers, and collaborators.', tone: 'blue' },
      { title: 'Deep experience', copy: 'Share specialist knowledge and create room for meaningful partnerships.', tone: 'coral' },
    ],
  },
  {
    eyebrow: 'A considered beginning',
    title: 'Useful before it is busy.',
    copy: 'The product is being planned around quality of discovery and clear participation rules, with a staged approach to new capabilities.',
    bullets: [
      'Start with clear business identity and useful discovery.',
      'Explain privacy and visibility before profile details are shared.',
      'Prepare support and community safeguards before member content opens.',
      'Publish confirmed membership details before enrollment begins.',
    ],
    note: 'HBN is in development. No member onboarding or business directory is available today.',
  },
];

export default function WhyHbnPage() {
  return <MarketingPageShell eyebrow="Our purpose" title="Business grows stronger when people grow together." summary="Hindu Business Network is being built to help entrepreneurs and professionals discover one another, share their work, and build lasting business relationships." sections={sections} ctaTitle="A network built around meaningful business." ctaCopy="See the membership direction and what is being planned for the community." ctaHref="/membership" ctaLabel="Explore membership" />;
}
