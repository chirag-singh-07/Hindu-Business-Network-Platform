import type { ReactNode } from 'react';
import Link from 'next/link';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';

export type LegalSection = {
  id: string;
  title: string;
  paragraphs?: string[];
  bullets?: string[];
  children?: ReactNode;
};

type LegalPageShellProps = {
  eyebrow: string;
  title: string;
  summary: string;
  sections: LegalSection[];
};

export default function LegalPageShell({ eyebrow, title, summary, sections }: LegalPageShellProps) {
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="legal-main section-wrap">
        <nav className="legal-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/legal">Legal centre</Link><span aria-hidden="true">/</span><span aria-current="page">{title}</span>
        </nav>
        <header className="legal-hero">
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="legal-summary">{summary}</p>
          <div className="legal-meta">
            <span className="legal-status"><span aria-hidden="true"></span> Draft for review</span>
            <time dateTime="2026-11-28">Working draft · 28 November 2026</time>
          </div>
          <aside className="legal-draft-notice" aria-label="Important draft notice">
            <span className="legal-notice-mark" aria-hidden="true">✳</span>
            <p><strong>Pre-launch draft.</strong> HBN member registration, payments, advertising placements, and member content are not live. The operator’s legal name and contact details, data retention periods, service providers, and launch procedures must be confirmed before these documents are treated as final.</p>
          </aside>
        </header>

        <div className="legal-layout">
          <nav className="legal-toc" aria-label="On this page">
            <p className="legal-toc-title">On this page</p>
            {sections.map((section, index) => (
              <a href={`#${section.id}`} key={section.id}><span>{String(index + 1).padStart(2, '0')}</span>{section.title}</a>
            ))}
          </nav>
          <article className="legal-content">
            {sections.map((section, index) => (
              <section className="legal-section" id={section.id} key={section.id} aria-labelledby={`${section.id}-title`}>
                <span className="legal-section-number">{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <h2 id={`${section.id}-title`}>{section.title}</h2>
                  {section.paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                  {section.bullets && (
                    <ul>{section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>
                  )}
                  {section.children}
                </div>
              </section>
            ))}
            <div className="legal-bottom-note">
              <strong>Need another policy?</strong>
              <p>Visit the legal centre for the related HBN policy drafts.</p>
              <Link className="underlined-link" href="/legal">Browse legal centre <span aria-hidden="true">→</span></Link>
            </div>
          </article>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
