import Link from 'next/link';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';

export type MarketingCard = {
  number?: string;
  title: string;
  copy: string;
  tone?: 'sun' | 'blue' | 'coral' | 'gold';
};

export type MarketingSection = {
  eyebrow: string;
  title: string;
  copy: string;
  cards?: MarketingCard[];
  bullets?: string[];
  note?: string;
};

type MarketingPageShellProps = {
  eyebrow: string;
  title: string;
  summary: string;
  sections: MarketingSection[];
  ctaTitle: string;
  ctaCopy: string;
  ctaHref: string;
  ctaLabel: string;
};

export default function MarketingPageShell({
  eyebrow,
  title,
  summary,
  sections,
  ctaTitle,
  ctaCopy,
  ctaHref,
  ctaLabel,
}: MarketingPageShellProps) {
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="marketing-page">
        <div className="section-wrap">
          <nav className="legal-breadcrumb marketing-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">{eyebrow}</span>
          </nav>
          <header className="marketing-hero" data-reveal>
            <p className="eyebrow">{eyebrow}</p>
            <h1>{title}</h1>
            <p className="marketing-summary">{summary}</p>
            <div className="marketing-status"><span aria-hidden="true">✳</span> A product in development · Member onboarding is not open</div>
          </header>
        </div>

        {sections.map((section, sectionIndex) => (
          <section className={`marketing-section marketing-section-${sectionIndex % 2}`} key={section.eyebrow}>
            <div className="section-wrap marketing-section-inner">
              <div className="marketing-section-head" data-reveal>
                <p className="eyebrow">{section.eyebrow}</p>
                <h2>{section.title}</h2>
                <p>{section.copy}</p>
              </div>
              {section.cards && (
                <div className="marketing-card-grid" data-reveal="stagger">
                  {section.cards.map((card, cardIndex) => (
                    <article className={`marketing-card marketing-card-${card.tone ?? 'sun'}`} key={card.title}>
                      <span className="marketing-card-number">{card.number ?? String(cardIndex + 1).padStart(2, '0')}</span>
                      <h3>{card.title}</h3>
                      <p>{card.copy}</p>
                    </article>
                  ))}
                </div>
              )}
              {section.bullets && (
                <ul className="marketing-bullet-list" data-reveal="stagger">
                  {section.bullets.map((bullet, index) => <li key={bullet}><span>{String(index + 1).padStart(2, '0')}</span>{bullet}</li>)}
                </ul>
              )}
              {section.note && <p className="marketing-section-note">{section.note}</p>}
            </div>
          </section>
        ))}

        <section className="marketing-cta section-wrap" data-reveal>
          <div>
            <p className="eyebrow eyebrow-light">The next step</p>
            <h2>{ctaTitle}</h2>
            <p>{ctaCopy}</p>
          </div>
          <Link className="button button-light" href={ctaHref}>{ctaLabel}<span aria-hidden="true">↗</span></Link>
          <span className="marketing-cta-watermark" aria-hidden="true">HBN</span>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
