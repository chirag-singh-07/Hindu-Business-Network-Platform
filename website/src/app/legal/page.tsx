import type { Metadata } from 'next';
import Link from 'next/link';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';

export const metadata: Metadata = {
  title: 'Legal centre',
  description: 'Hindu Business Network pre-launch policy and legal document drafts.',
  robots: { index: false, follow: true },
};

const documents = [
  { href: '/privacy-policy', number: '01', title: 'Privacy notice', copy: 'What this public site does today and the privacy approach planned for future member features.', tone: 'legal-card-sun' },
  { href: '/terms-of-service', number: '02', title: 'Terms of use', copy: 'Working terms for the public site and key membership, billing, and service topics still to be finalized.', tone: 'legal-card-blue' },
  { href: '/community-guidelines', number: '03', title: 'Community guidelines', copy: 'The draft conduct and safety standards intended for a respectful professional community.', tone: 'legal-card-coral' },
  { href: '/advertising-policy', number: '04', title: 'Advertising policy', copy: 'Proposed expectations for transparent and responsible business advertising if placements launch.', tone: 'legal-card-gold' },
  { href: '/cookie-policy', number: '05', title: 'Cookie and storage notice', copy: 'Current app-code settings and what will need to be disclosed if browser storage changes.', tone: 'legal-card-blue' },
];

export default function LegalCentrePage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="legal-center section-wrap">
        <nav className="legal-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Legal centre</span></nav>
        <header className="legal-center-hero">
          <p className="eyebrow">HBN · Legal centre</p>
          <h1>Clarity is part of <em>trust.</em></h1>
          <p>Find the current HBN policy drafts in one place. Each page distinguishes what the public website does today from features still planned for the member platform.</p>
          <div className="legal-center-status"><span aria-hidden="true">✳</span> Pre-launch drafts · Updated 28 November 2026</div>
        </header>
        <aside className="legal-center-notice">
          <strong>These documents are not final terms.</strong>
          <p>HBN has not opened member registration, payments, or advertising. The operating entity, legal and privacy contacts, service providers, and several operational policies still need to be confirmed. Each document must be completed and reviewed before it is used as a member agreement.</p>
        </aside>
        <section className="legal-document-grid" aria-label="Policy documents">
          {documents.map((document) => (
            <Link className={`legal-document-card ${document.tone}`} href={document.href} key={document.href}>
              <span className="legal-document-number">{document.number}</span>
              <span className="legal-document-arrow" aria-hidden="true">↗</span>
              <h2>{document.title}</h2>
              <p>{document.copy}</p>
              <span className="legal-document-link">Read draft <span aria-hidden="true">→</span></span>
            </Link>
          ))}
        </section>
        <section className="legal-readiness-grid" aria-label="Using and completing these drafts">
          <article className="legal-readiness-card legal-card-sun">
            <p className="legal-document-number">01 · PURPOSE</p>
            <h2>What these drafts cover</h2>
            <p>The documents describe the informational website as it exists today and outline topics that need decisions before accounts, community content, paid memberships, or advertising are introduced.</p>
          </article>
          <article className="legal-readiness-card legal-card-blue">
            <p className="legal-document-number">02 · OPEN ITEMS</p>
            <h2>What still needs confirmation</h2>
            <p>The operating organization, service and privacy contacts, hosting and other providers, retention practices, membership terms, and live support procedures have not all been confirmed.</p>
          </article>
          <article className="legal-readiness-card legal-card-coral">
            <p className="legal-document-number">03 · BEFORE LAUNCH</p>
            <h2>Complete an operational review</h2>
            <p>Match each policy to the actual product, test its support and reporting routes, confirm applicable requirements with qualified counsel, and publish accurate effective dates before collecting member information or payment.</p>
          </article>
          <article className="legal-readiness-card legal-card-gold">
            <p className="legal-document-number">04 · UPDATES</p>
            <h2>Review changes before relying on them</h2>
            <p>These are working drafts and may change as product decisions are made. Check the date and draft status on each policy; no page in this centre should be treated as a final member contract.</p>
          </article>
        </section>
        <section className="legal-source-note" aria-labelledby="legal-sources-title">
          <p className="eyebrow">Official reference material</p>
          <h2 id="legal-sources-title">Starting points for owner and counsel review.</h2>
          <p>These government publications informed the draft topics. Their inclusion does not determine which requirements apply to HBN or establish that the service is compliant.</p>
          <ul>
            <li><a href="https://egazette.gov.in/WriteReadData/2023/248045.pdf" target="_blank" rel="noreferrer">Digital Personal Data Protection Act, 2023 — Gazette of India <span aria-hidden="true">↗</span></a></li>
            <li><a href="https://www.meity.gov.in/documents/act-and-policies/digital-personal-data-protection-rules-2025-gDOxUjMtQWa?pageTitle=Digital-Personal-Data-Protection-Rules-2025" target="_blank" rel="noreferrer">Digital Personal Data Protection Rules, 2025 — MeitY <span aria-hidden="true">↗</span></a></li>
            <li><a href="https://www.meity.gov.in/static/uploads/2026/02/550681ab908f8afb135b0ad42816a1c9.pdf" target="_blank" rel="noreferrer">Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, updated 10 February 2026 — MeitY <span aria-hidden="true">↗</span></a></li>
          </ul>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
