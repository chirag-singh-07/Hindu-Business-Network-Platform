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
  {
    id: 'inclusive-community',
    title: 'An inclusive professional community',
    bullets: [
      'Make room for people with different backgrounds, experience levels, and business perspectives.',
      'Do not use caste, language, region, gender, disability, or other personal characteristics as a basis for abuse or exclusion.',
      'Discuss business practices and ideas without turning disagreement into intimidation or personal attacks.',
    ],
  },
  {
    id: 'responsible-outreach',
    title: 'Responsible introductions and outreach',
    paragraphs: [
      'Ask before making an introduction that reveals someone’s identity or contact details. Give people room to decline a meeting or offer without repeated follow-up.',
      'If HBN introduces messaging or promotion tools, the final rules will explain frequency limits, blocking controls, and how people can report unwanted solicitation before those tools are enabled.',
    ],
  },
  {
    id: 'business-claims',
    title: 'Honest business claims and recommendations',
    paragraphs: [
      'Describe qualifications, pricing, results, and customer experiences honestly. Do not create fake testimonials, hide material conflicts, or present a paid placement as an independent recommendation.',
      'Members should make clear when a recommendation reflects a business relationship that could affect how others understand it.',
    ],
  },
  {
    id: 'moderation-principles',
    title: 'Fair and consistent enforcement',
    paragraphs: [
      'If moderation is introduced, HBN plans to apply published rules to the conduct and content involved, limit access to report information to people who need it for review, and consider the seriousness and context of a concern.',
      'The final rules will explain notice, urgent restrictions, review, and appeals. These are proposed principles only; no moderation team or report workflow is operating on the public website today.',
    ],
  },
];

export default function CommunityGuidelinesPage() {
  return <LegalPageShell eyebrow="HBN · Community" title="Community guidelines" summary="The standards HBN plans to use to support professional, respectful, and privacy-conscious participation." sections={sections} />;
}
