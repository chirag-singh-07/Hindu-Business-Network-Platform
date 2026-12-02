import Image from 'next/image';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

const pillars = [
  {
    number: '01',
    title: 'Be easier to find',
    copy: 'Bring your business story, work, and services into one thoughtful professional profile.',
  },
  {
    number: '02',
    title: 'Meet with purpose',
    copy: 'Discover people and businesses by the work they do and the places they serve.',
  },
  {
    number: '03',
    title: 'Build trust over time',
    copy: 'Create meaningful connections through consistent, respectful participation.',
  },
];

const audiences = [
  'Entrepreneurs & founders',
  'Independent professionals',
  'Traders & retailers',
  'Manufacturers & makers',
  'Service businesses',
  'Business organizations',
];

const experiences = [
  {
    number: '01',
    icon: '◉',
    title: 'A clearer business presence',
    copy: 'Give people a useful first picture of what you do, who you serve, and how to start a conversation.',
    color: 'sun',
  },
  {
    number: '02',
    icon: '⌕',
    title: 'Discovery with context',
    copy: 'Explore a directory shaped around business categories and locations, so the right introduction is easier to make.',
    color: 'blue',
  },
  {
    number: '03',
    icon: '↗',
    title: 'Connections that feel human',
    copy: 'Move from finding a business to building a professional relationship with a clear, respectful next step.',
    color: 'coral',
  },
  {
    number: '04',
    icon: '◌',
    title: 'Privacy by choice',
    copy: 'Plan your public presence with control over which business details and contact information you share.',
    color: 'gold',
  },
];

const faqs = [
  {
    question: 'What is Hindu Business Network?',
    answer: 'HBN is being built as a professional network where Hindu business owners and professionals can present their work, discover one another, and build trusted business relationships.',
  },
  {
    question: 'Who is the network for?',
    answer: 'The platform is designed for entrepreneurs, professionals, traders, manufacturers, service providers, and organizations. Membership and community policies will be published before onboarding opens.',
  },
  {
    question: 'Can I create an account today?',
    answer: 'Member onboarding is still in development. This page shares the product direction; account registration and member features are not live yet.',
  },
  {
    question: 'Will there be a free membership?',
    answer: 'The product plan includes free and premium memberships. Final plans, pricing, and availability will be shared before members can subscribe.',
  },
  {
    question: 'Will my personal contact information be public?',
    answer: 'The product is being designed around member-controlled visibility. Final profile fields, privacy controls, and contact rules will be published before onboarding opens.',
  },
  {
    question: 'Can I advertise my business through HBN?',
    answer: 'Advertising is part of the product plan. Campaign formats, review standards, pricing, and availability will be documented before that feature launches.',
  },
];

function ArrowMark() {
  return <span className="arrow-mark" aria-hidden="true">↗</span>;
}

export default function HomePage() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const organization = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Hindu Business Network',
    ...(siteUrl ? { url: siteUrl, logo: `${siteUrl.replace(/\/$/, '')}/hbn-logo.jpg` } : {}),
  };

  return (
    <>
      <SiteHeader />
      <main id="main-content">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organization).replace(/</g, '\\u003c') }}
        />

        <section className="hero section-wrap" id="top" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow hero-eyebrow hero-enter hero-enter-1">
              <span className="eyebrow-dot"></span>
              A business community rooted in trust
            </p>
            <p className="hindi-line hero-enter hero-enter-2" lang="hi">विश्वास से विकास</p>
            <h1 id="hero-title" className="hero-title hero-enter hero-enter-3">
              Business grows<br /><em>stronger</em><br />together.
            </h1>
            <p className="hero-intro hero-enter hero-enter-4">
              A trusted place for Hindu entrepreneurs and professionals to find one another, build lasting relationships, and move business forward together.
            </p>
            <div className="hero-actions hero-enter hero-enter-5">
              <a className="button button-dark" href="#why-hbn">Discover the network <ArrowMark /></a>
              <a className="text-link" href="#our-belief">What we believe <span aria-hidden="true">↓</span></a>
            </div>
            <p className="hero-note hero-enter hero-enter-6"><span className="hero-note-mark" aria-hidden="true">✳</span> Rooted in community. Made for meaningful business.</p>
          </div>

          <div className="hero-art" aria-label="Hindu Business Network emblem and brand motifs">
            <div className="hero-art-wash"></div>
            <div className="orbit orbit-one"></div>
            <div className="orbit orbit-two"></div>
            <div className="hero-sunburst" aria-hidden="true"></div>
            <span className="orbit-label orbit-label-top animate__animated animate__fadeIn">विश्वास <i>•</i> भरोसा</span>
            <span className="orbit-label orbit-label-bottom">A community that moves business forward</span>
            <div className="seal-frame hero-art-enter">
              <Image
                className="hero-seal"
                src="/hbn-logo.jpg"
                alt="Hindu Business Network emblem with a trident, handshake, and HBN lettering"
                width={440}
                height={440}
                priority
                sizes="(max-width: 700px) 72vw, (max-width: 1100px) 48vw, 38vw"
              />
            </div>
            <span className="art-index">HBN <b>—</b> 01</span>
          </div>
        </section>

        <div className="principle-ribbon" aria-label="Our principles">
          <span>Trust before transaction</span><i aria-hidden="true">✳</i>
          <span>People before profiles</span><i aria-hidden="true">✳</i>
          <span>Progress through community</span>
        </div>

        <section className="intro-section section-wrap" id="why-hbn" aria-labelledby="why-title">
          <div className="section-aside" data-reveal>
            <p className="eyebrow">A network with intention</p>
            <span className="vertical-note">01 / THE IDEA</span>
          </div>
          <div className="intro-main" data-reveal>
            <h2 id="why-title" className="section-title">
              Good business starts with <em>good people.</em>
            </h2>
            <p className="section-lede">
              HBN is being created to make those introductions easier: a shared, professional home for people who value trust, community, and the work it takes to build something lasting.
            </p>
            <a className="underlined-link" href="#how-it-works">A clearer way to connect <span aria-hidden="true">→</span></a>
          </div>
          <div className="intro-astra" aria-hidden="true">
            <span>ॐ</span><i></i><b></b>
          </div>
        </section>

        <section className="audience-section section-wrap" aria-labelledby="audience-title">
          <div className="audience-heading" data-reveal>
            <p className="eyebrow">Many kinds of work. One shared network.</p>
            <h2 id="audience-title">Made for the people <em>who make things happen.</em></h2>
          </div>
          <ul className="audience-list" data-reveal>
            {audiences.map((audience, index) => (
              <li key={audience}>
                <span className="audience-number">0{index + 1}</span>
                <span>{audience}</span>
                <span className="audience-arrow" aria-hidden="true">↗</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="journey-section" id="how-it-works" aria-labelledby="journey-title">
          <div className="journey-inner section-wrap">
            <div className="journey-heading" data-reveal>
              <p className="eyebrow">Simple by design</p>
              <h2 id="journey-title">Good connections<br />start with <em>one clear step.</em></h2>
              <p>HBN is being shaped to make professional discovery feel welcoming, useful, and easy to understand.</p>
            </div>
            <ol className="journey-steps" data-reveal="stagger">
              <li><span className="journey-number">01</span><div><h3>Introduce your work</h3><p>Build a thoughtful business profile that tells people what you do.</p></div><span className="journey-arrow" aria-hidden="true">→</span></li>
              <li><span className="journey-number">02</span><div><h3>Find your people</h3><p>Explore businesses and professionals by category and location.</p></div><span className="journey-arrow" aria-hidden="true">→</span></li>
              <li><span className="journey-number">03</span><div><h3>Grow the relationship</h3><p>Start with a relevant introduction and let trust grow over time.</p></div><span className="journey-arrow" aria-hidden="true">✳</span></li>
            </ol>
            <p className="planned-note"><span aria-hidden="true">✳</span> Member features are in development. This website is an introduction to the vision.</p>
          </div>
        </section>

        <section className="discover-section section-wrap" id="discover" aria-labelledby="discover-title">
          <div className="discover-heading" data-reveal>
            <p className="eyebrow">A network built around your work</p>
            <h2 id="discover-title">Make it easier to<br /><em>be found, and to find.</em></h2>
            <p>We’re bringing the practical pieces of business discovery together in one place, with community and privacy in mind.</p>
          </div>
          <div className="experience-grid" data-reveal="stagger">
            {experiences.map((experience) => (
              <article className={`experience-card experience-${experience.color}`} key={experience.number}>
                <span className="experience-number">{experience.number}</span>
                <span className="experience-icon" aria-hidden="true">{experience.icon}</span>
                <h3>{experience.title}</h3>
                <p>{experience.copy}</p>
              </article>
            ))}
          </div>
          <p className="feature-status">Planned product direction · Final features and availability will be confirmed before launch.</p>
        </section>

        <section className="privacy-section" id="privacy" aria-labelledby="privacy-title">
          <div className="privacy-inner section-wrap">
            <div className="privacy-emblem" aria-hidden="true"><span>ॐ</span><i></i><b></b></div>
            <div className="privacy-copy" data-reveal>
              <p className="eyebrow">Built on respect</p>
              <h2 id="privacy-title">A stronger network<br />begins with <em>trust.</em></h2>
              <p>Good business relationships need more than visibility. They need clear expectations, considerate introductions, and confidence in how information is shared.</p>
              <ul>
                <li><span>01</span> Clear community standards</li>
                <li><span>02</span> Thoughtful control over profile visibility</li>
                <li><span>03</span> Privacy rules designed into the product</li>
              </ul>
              <p className="privacy-status">The detailed community and privacy policies will be published before member onboarding opens.</p>
            </div>
          </div>
        </section>

        <section className="belief-section" id="our-belief" aria-labelledby="belief-title">
          <div className="belief-inner section-wrap">
            <div className="belief-quote" data-reveal>
              <p className="eyebrow eyebrow-light">The HBN belief</p>
              <h2 id="belief-title">Trust is not a feature. It is the <em>foundation.</em></h2>
              <p>We want the network to feel personal, dependable, and worthy of the relationships built through it.</p>
              <span className="belief-seal" lang="hi">संबंध&nbsp; • &nbsp;विश्वास&nbsp; • &nbsp;विकास</span>
            </div>
            <div className="pillar-list">
              {pillars.map((pillar) => (
                <article className="pillar" key={pillar.number} data-reveal>
                  <span className="pillar-number">{pillar.number}</span>
                  <div>
                    <h3>{pillar.title}</h3>
                    <p>{pillar.copy}</p>
                  </div>
                  <span className="pillar-arrow" aria-hidden="true">↗</span>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="membership-section section-wrap" id="membership" aria-labelledby="membership-title">
          <div className="membership-heading" data-reveal>
            <p className="eyebrow">A network that grows with you</p>
            <h2 id="membership-title">Start open.<br /><em>Go further when you’re ready.</em></h2>
            <p className="membership-lede">The plan is simple: make useful connections accessible, then offer more tools to members who want to deepen their reach.</p>
          </div>
          <div className="membership-cards" data-reveal>
            <article className="membership-card free-card">
              <span className="membership-kicker">A place to begin</span>
              <h3>Free membership</h3>
              <p>Create your business presence, discover the community, and start building professional connections.</p>
              <div className="membership-rule"></div>
              <span className="membership-foot">Open doors. Meaningful beginnings.</span>
              <span className="card-stamp" aria-hidden="true">HBN<br /><b>01</b></span>
            </article>
            <article className="membership-card premium-card">
              <span className="membership-kicker">For the next stage</span>
              <h3>Premium membership</h3>
              <p>Planned tools for deeper discovery, richer visibility, and more direct ways to grow your network.</p>
              <div className="membership-rule"></div>
              <span className="membership-foot">More reach. On your terms.</span>
              <span className="premium-star" aria-hidden="true">✳</span>
            </article>
          </div>
          <p className="membership-disclaimer" data-reveal>Plans and exact features will be published before member onboarding opens. No account registration or subscriptions are available yet.</p>
        </section>

        <section className="closing-section section-wrap" aria-labelledby="closing-title">
          <div className="closing-panel" data-reveal>
            <div className="closing-mark" aria-hidden="true">ॐ</div>
            <p className="eyebrow eyebrow-light">The beginning of something shared</p>
            <h2 id="closing-title">Build your business.<br /><em>Build each other up.</em></h2>
            <p>Hindu Business Network is taking shape. The next step is a thoughtful community, built one real connection at a time.</p>
            <a className="button button-light" href="#top">Back to the beginning <span aria-hidden="true">↑</span></a>
            <span className="closing-watermark" aria-hidden="true">HBN</span>
          </div>
        </section>

        <section className="faq-section section-wrap" aria-labelledby="faq-title">
          <div className="faq-heading" data-reveal>
            <p className="eyebrow">A few good questions</p>
            <h2 id="faq-title">Before we <em>meet.</em></h2>
          </div>
          <div className="faq-list" data-reveal>
            {faqs.map((faq) => (
              <details key={faq.question} className="faq-item">
                <summary>{faq.question}<span aria-hidden="true"></span></summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
