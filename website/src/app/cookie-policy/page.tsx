import type { Metadata } from 'next';
import LegalPageShell, { type LegalSection } from '@/components/LegalPageShell';

export const metadata: Metadata = {
  title: 'Cookie and storage notice',
  description: 'Information about cookies and browser storage used by the HBN public website and planned member services.',
  robots: { index: false, follow: true },
};

const sections: LegalSection[] = [
  {
    id: 'what-they-are',
    title: 'What cookies and browser storage do',
    paragraphs: [
      'Cookies and similar browser storage can help a website remember a session or preference, protect a service, measure usage, or support advertising. This page describes the current HBN website code and the planned approach; hosting and browser infrastructure may have separate technical behavior.',
    ],
  },
  {
    id: 'current-site',
    title: 'Current public website',
    paragraphs: [
      'The public landing site is not configured in its application code with analytics or advertising tags, cross-site tracking pixels, or non-essential browser storage. It does not have a sign-in or member session.',
      'The hosting provider may use technical mechanisms or process access logs for delivery and security. Its exact practices, cookies, and retention periods must be confirmed with the selected host before final publication.',
    ],
  },
  {
    id: 'future-features',
    title: 'If member features are added',
    paragraphs: [
      'A future authenticated service may need essential session or security storage. Analytics, personalization, or advertising technologies are not currently selected. HBN will update this notice and provide any required choices before introducing non-essential technologies.',
    ],
  },
  {
    id: 'controls',
    title: 'Your controls',
    paragraphs: [
      'You can manage cookies through your browser settings. Blocking all storage may affect future account or preference features if they are introduced. The current public informational pages do not require a member account.',
    ],
  },
  {
    id: 'updates',
    title: 'Changes and questions',
    paragraphs: [
      'This draft is dated 28 November 2026. It will be updated after the deployment host and any browser storage technologies are confirmed. A privacy contact has not yet been provided; see the Legal Centre for the current pre-launch status.',
    ],
  },
  {
    id: 'storage-types',
    title: 'Types of storage that may be used',
    paragraphs: [
      'A future service could use browser cookies, local or session storage, or similar mechanisms for functions such as sign-in, security, preferences, or optional measurement. The public website source currently does not configure analytics or advertising storage.',
      'Any storage added later will be inventoried and described by purpose before it is used. Essential and optional technologies will be distinguished where required.',
    ],
  },
  {
    id: 'duration',
    title: 'How long information may remain in a browser',
    paragraphs: [
      'Browser storage may last only for a visit or remain until a set expiry or until a person clears it. HBN has not selected member-service storage technologies or durations.',
      'The final notice will identify the duration or the criteria used to determine it for each technology, where that information is available and required.',
    ],
  },
  {
    id: 'third-party-technologies',
    title: 'Third-party technologies',
    paragraphs: [
      'The deployed host or future service providers may use technical mechanisms needed to deliver or secure pages. The hosting provider and its browser-facing behavior must be confirmed for the live deployment.',
      'HBN has not selected analytics, advertising, or social-media tracking providers for this website. Any future third-party technology will be described with its purpose and relevant provider details before introduction.',
    ],
  },
  {
    id: 'consent-preferences',
    title: 'Choices and consent preferences',
    paragraphs: [
      'The current informational pages do not offer a cookie preference panel because the application code does not configure optional analytics or advertising technologies. Browser controls can also be used to clear or block storage.',
      'If optional technologies are added, HBN will assess whether a preference or consent control is required and provide a way to change choices where applicable before enabling them.',
    ],
  },
];

export default function CookiePolicyPage() {
  return <LegalPageShell eyebrow="HBN · Cookies" title="Cookie and storage notice" summary="What the public website is configured to use today, and what must be disclosed if that changes." sections={sections} />;
}
