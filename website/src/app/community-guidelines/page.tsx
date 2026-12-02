import type { Metadata } from 'next';
import LegalPageShell, { type LegalSection } from '@/components/LegalPageShell';

export const metadata: Metadata = {
  title: 'Community guidelines',
  description: 'Pre-launch draft conduct and safety guidelines for the planned Hindu Business Network community.',
  robots: { index: false, follow: true },
};

const sections: LegalSection[] = [
  {
    id: 'purpose',
    title: 'Why these guidelines exist',
    paragraphs: [
      'HBN is being designed as a professional network built on trust, useful introductions, and mutual respect. These draft guidelines set expectations for a future member community; member profiles, posts, messaging, and reports are not active today.',
    ],
  },
  {
    id: 'good-participation',
    title: 'How to take part well',
    bullets: [
      'Represent yourself and your business accurately. Be clear about offers, experience, and relevant commercial relationships.',
      'Treat other members with respect. Disagree with ideas professionally and avoid personal attacks, threats, or targeted harassment.',
      'Ask before sharing someone else’s contact details, messages, photographs, or other non-public information.',
      'Keep introductions relevant. Do not send repetitive solicitations, bulk messages, or unsolicited promotional campaigns.',
      'Disclose paid placements or other material connections when they could affect how a business recommendation is understood.',
    ],
  },
  {
    id: 'not-allowed',
    title: 'Conduct that will not be allowed',
    bullets: [
      'Fraud, scams, impersonation, fake credentials, fabricated reviews, or manipulation of reputation features.',
      'Threats, hateful conduct, discriminatory abuse, stalking, or repeated unwanted contact.',
      'Publishing private or sensitive information without permission, or using member details for harassment or spam.',
      'Illegal offers, deceptive business claims, malware, phishing, or attempts to bypass platform security.',
      'Coordinated activity that disrupts the service or artificially inflates connections, reactions, rankings, or reviews.',
    ],
  },
  {
    id: 'moderation',
    title: 'Reports and moderation',
    paragraphs: [
      'When member content launches, HBN plans to provide a way to report suspected abuse and to review reports under published rules. Possible responses may include requesting a correction, limiting visibility, removing content, or restricting an account, depending on the issue and applicable requirements.',
      'The report channel, review timelines, evidence handling, escalation steps, and appeal process have not been set up yet. They must be published and operational before member content or messaging is enabled. This informational site currently has no member reporting form.',
    ],
  },
  {
    id: 'legal-requests',
    title: 'Legal requests and urgent safety concerns',
    paragraphs: [
      'The final policy will explain how HBN handles valid legal notices and urgent safety concerns, including the contact route and any applicable response process. The responsible legal operator and grievance contact have not yet been identified.',
    ],
  },
  {
    id: 'updates',
    title: 'Updates',
    paragraphs: [
      'These are draft principles dated 28 November 2026, not an active moderation contract. HBN will publish final guidelines, contact information, and enforcement details before opening community features.',
    ],
  },
];

export default function CommunityGuidelinesPage() {
  return <LegalPageShell eyebrow="HBN · Community" title="Community guidelines" summary="The standards HBN plans to use to support professional, respectful, and privacy-conscious participation." sections={sections} />;
}
