import type { Metadata } from 'next';
import LegalPageShell, { type LegalSection } from '@/components/LegalPageShell';

export const metadata: Metadata = {
  title: 'Terms of use',
  description: 'Pre-launch draft terms for use of the Hindu Business Network public website and planned member service.',
  robots: { index: false, follow: true },
};

const sections: LegalSection[] = [
  {
    id: 'status-scope',
    title: 'Status and scope of this draft',
    paragraphs: [
      'This page is a working draft for the Hindu Business Network (HBN) public website. It is not a completed membership agreement or a checkout offer. HBN has not opened registration, paid memberships, messaging, or advertising services.',
      'Before a member service launches, the operating organization, effective date, contact details, governing law, dispute process, and final service rules must be confirmed and presented to members.',
    ],
  },
  {
    id: 'public-website',
    title: 'Using the public website',
    paragraphs: [
      'You may browse the public pages for general information about the HBN project. Do not attempt to disrupt the website, bypass its security controls, scrape it in a way that harms service availability, or use its content to mislead others.',
      'The website may be updated, moved, or temporarily unavailable as the project develops. Public copy describes the current product direction and should not be read as a promise that planned features are available.',
    ],
  },
  {
    id: 'planned-membership',
    title: 'Planned member accounts and features',
    paragraphs: [
      'The product plan includes business profiles, discovery, connections, posts, membership options, messaging, and advertising features. None of these member functions is offered through this website today.',
      'If onboarding opens, the final terms will explain eligibility, accurate profile information, account security, acceptable use, suspension and appeals, and how members may close an account.',
    ],
  },
  {
    id: 'fees',
    title: 'Membership fees, renewals, and cancellation',
    paragraphs: [
      'The product plan mentions free and premium membership, but pricing, taxes, billing frequency, renewal, cancellation, refunds, and payment providers have not been finalized. No membership purchase is available now.',
      'Before checkout is introduced, the applicable price and payment, renewal, cancellation, and refund terms will be shown clearly and confirmed through an appropriate acceptance flow.',
    ],
  },
  {
    id: 'directory-content',
    title: 'Business information and member content',
    paragraphs: [
      'Any future directory will depend on the information members choose to submit and display. Users should verify business details and make their own decisions before entering a commercial relationship. HBN does not currently publish member listings or verify any business through this public site.',
      'Final terms will explain content rights, permitted reuse, reporting, moderation, and the responsibilities of members who submit information. Do not upload or publish another person’s private information without authority.',
    ],
  },
  {
    id: 'community',
    title: 'Community standards and prohibited use',
    paragraphs: [
      'Any future member area will require respectful professional conduct and compliance with the Community Guidelines. Fraud, impersonation, harassment, unlawful content, spam, privacy violations, or attempts to manipulate reviews or reputation may be prohibited under the final service rules.',
      'The final moderation procedure, reporting channel, response process, and appeal route must be operational before member-generated content is enabled.',
    ],
  },
  {
    id: 'intellectual-property',
    title: 'Website materials',
    paragraphs: [
      'The HBN name, emblem, page copy, and other materials may be protected by intellectual-property rights. Unless a page says otherwise, do not reproduce or commercially reuse HBN materials without permission. Third-party names and marks remain with their respective owners.',
    ],
  },
  {
    id: 'contact-disputes',
    title: 'Contact and dispute terms',
    paragraphs: [
      'The legal operator, service address, support contact, governing law, and dispute venue are not yet confirmed. They must be added and reviewed before these terms are finalized or used as an agreement.',
    ],
  },
];

export default function TermsOfServicePage() {
  return <LegalPageShell eyebrow="HBN · Terms" title="Terms of use" summary="Working terms for the public website and a checklist of the service terms that must be settled before membership opens." sections={sections} />;
}
