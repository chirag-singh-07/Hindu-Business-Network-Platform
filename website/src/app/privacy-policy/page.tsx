import type { Metadata } from 'next';
import LegalPageShell, { type LegalSection } from '@/components/LegalPageShell';

export const metadata: Metadata = {
  title: 'Privacy notice',
  description: 'Pre-launch draft privacy notice for the Hindu Business Network website and planned member platform.',
  robots: { index: false, follow: true },
};

const sections: LegalSection[] = [
  {
    id: 'operator',
    title: 'Who this notice is for',
    paragraphs: [
      'This draft explains the intended privacy approach for the Hindu Business Network (HBN) public website and the member platform being planned. HBN is currently a project name; the legal name and address of the organization responsible for the service have not yet been supplied.',
      'The public landing site is informational. Member accounts, directory listings, messaging, payments, and advertising tools are not open. This notice will be completed and reviewed before those features launch.',
    ],
  },
  {
    id: 'today',
    title: 'What the public website does today',
    paragraphs: [
      'The website source currently has no account registration, contact form, payment checkout, member posts, analytics tags, or advertising pixels. The site uses first-party pages and the HBN logo.',
      'The hosting provider may process basic request and security information to deliver the site. The provider, data fields, hosting region, retention period, and contact route must be confirmed and added before final publication.',
    ],
  },
  {
    id: 'planned-data',
    title: 'Information planned for member features',
    paragraphs: ['If and when the member platform launches, the information needed will depend on the features a member chooses to use. The current product plan anticipates categories such as:'],
    bullets: [
      'Account and verification details used to create and protect an account.',
      'Business profile information, including business category, location, description, and contact fields selected for display.',
      'Connections, member-submitted content, support requests, and reports needed to operate and moderate the network.',
      'Membership and payment records if a paid plan is introduced, and campaign information if advertising launches.',
    ],
  },
  {
    id: 'use-sharing',
    title: 'How planned information may be used and shared',
    paragraphs: [
      'The planned purposes include providing requested features, maintaining account and service security, supporting members, responding to reports, administering memberships, and meeting legal obligations. The final notice will describe the actual data collected and the applicable basis for each use.',
      'Service providers may process information only where needed for a selected service, such as hosting, communications, payment processing, or security. HBN has not selected all providers or regions yet. A final list and any relevant transfer details must be published before onboarding.',
      'A member’s private contact fields should not appear in public directory responses. The exact profile visibility controls and circumstances for sharing information will be explained before a member chooses to publish it.',
    ],
  },
  {
    id: 'retention-security',
    title: 'Retention and security',
    paragraphs: [
      'HBN has not finalized retention periods, account deletion timelines, or data export procedures. These will be documented before member data is collected. Some records may need to be kept for security, dispute, accounting, or legal reasons; the final policy will explain those limits.',
      'The product is being designed with access controls and privacy protections. This draft does not claim that unfinished member systems are already operating or that a security certification has been obtained.',
    ],
  },
  {
    id: 'choices-requests',
    title: 'Privacy choices and requests',
    paragraphs: [
      'Applicable privacy laws may give people rights concerning their personal data, including access, correction, erasure, or withdrawal of consent in relevant circumstances. The final process, identity checks, response timelines, and any grievance contact will be published before onboarding.',
      'A privacy contact and the legal identity of the service operator have not yet been provided. Do not send sensitive personal information through this public website; it has no privacy request form.',
    ],
  },
  {
    id: 'changes',
    title: 'Updates to this notice',
    paragraphs: [
      'This page is a working draft dated 28 November 2026. It will be revised when the operator, hosting and service providers, data practices, legal contacts, and member features are confirmed. A final notice will show its effective date and how material changes are communicated.',
    ],
  },
];

export default function PrivacyPolicyPage() {
  return <LegalPageShell eyebrow="HBN · Privacy" title="Privacy notice" summary="A clear account of what the public website does today and how privacy is planned for the member network." sections={sections} />;
}
