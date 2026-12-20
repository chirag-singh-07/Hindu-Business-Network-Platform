import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

export const metadata: Metadata = {
  title: 'Connect. Collaborate. Grow. Across India.',
  description:
    'Create a free HBN business profile and discover a growing network for business leads, business exchange, and member savings.',
};

const memberSiteUrl =
  process.env.NEXT_PUBLIC_MEMBER_SITE_URL ||
  (process.env.NODE_ENV === 'production'
    ? 'https://members.hindubusinessnetwork.in'
    : 'http://localhost:3005');
const registerUrl = new URL('/register', memberSiteUrl).toString();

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
    answer: 'HBN is for entrepreneurs, professionals, traders, manufacturers, service providers, and organizations looking to build trusted business relationships.',
  },
  {
    question: 'Can I create a free account today?',
    answer: 'Yes. Create a free member account, verify your email, and complete your business profile to join the network.',
  },
  {
    question: 'Will there be a free membership?',
    answer: 'Free registration and business profile setup are available. Current paid prices and tax are shown below. The member billing page shows whether secure checkout is currently open.',
  },
  {
    question: 'Will my personal contact information be public?',
    answer: 'Your account email, home address, and GSTIN are not shown on peer profiles. You can choose whether to list your business publicly and separately choose who sees its business contact details.',
  },
  {
    question: 'Can I advertise my business through HBN?',
    answer: 'Advertising is part of the product plan. Campaign formats, review standards, pricing, and availability will be documented before that feature launches.',
  },
  {
    question: 'Are business leads and exchange available now?',
    answer: 'Members can submit buy requirements, sell offers, and supplier needs for review. Approved listings are public; a free member account is needed to respond. Member savings are planned separately.',
  },
];

function ArrowMark() {
  return <span className="arrow-mark" aria-hidden="true">↗</span>;
}

export default async function HomePage() {
  const commerce = await fetch(`${process.env.HBN_API_BASE_URL || 'http://localhost:3000/api/v1'}/commerce/catalog`, { cache: 'no-store' })
    .then((response) => response.ok ? response.json() as Promise<{ checkoutAvailable: boolean; whatsappNumber: string; taxPercent: number; annualDiscountPercent: number; plans: { interval: string; subtotalMinor: number; totalMinor: number }[] }> : null)
    .catch(() => null);
  const whatsAppNumber = commerce?.whatsappNumber || '';
  const monthly = commerce?.plans.find((plan) => plan.interval === 'monthly');
  const annual = commerce?.plans.find((plan) => plan.interval === 'annual');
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
              Connect.<br />Collaborate.<br /><em>Grow.</em><br />Across India.
            </h1>
            <p className="hero-intro hero-enter hero-enter-4">
              Create your free business profile, explore member business requirements, and discover a network built for Business Leads, Business Exchange, and Member Savings. Member discounts are planned for a later phase.
            </p>
            <div className="hero-actions hero-enter hero-enter-5">
              <a className="button button-dark" href={registerUrl}>Create Free Business Profile <ArrowMark /></a>
              <Link className="button button-light hero-opportunities-button" href="/requirements">Explore Business Opportunities <ArrowMark /></Link>
            </div>
            <p className="hero-note hero-enter hero-enter-6"><span className="hero-note-mark" aria-hidden="true">✳</span> Free registration and business profiles are available now.</p>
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

        <div className="home-ticker">
          <p className="visually-hidden">Trust that travels. Business with purpose. Stronger through community. Growth, shared.</p>
          <div className="home-ticker-track" aria-hidden="true">
            {[0, 1].map((copy) => (
              <div className="home-ticker-group" key={copy}>
                <span>Trust that travels</span><i>✳</i><span>Business with purpose</span><i>✳</i>
                <span>Stronger through community</span><i>✳</i><span>Growth, shared</span><i>✳</i>
              </div>
            ))}
          </div>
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
            <p className="planned-note"><span aria-hidden="true">✳</span> Free registration and business profile setup are available. Public business listings and opportunity posts are still being prepared.</p>
          </div>
        </section>

        <section className="discover-section section-wrap" id="discover" aria-labelledby="discover-title">
          <div className="discover-heading" data-reveal>
            <p className="eyebrow">A network built around your work</p>
            <h2 id="discover-title">Make it easier to<br /><em>be found, and to find.</em></h2>
            <p>We’re bringing the practical pieces of business discovery together in one place, with community and privacy in mind.</p>
          </div>
          <div className="opportunity-preview" id="business-opportunities" data-reveal>
            <div>
              <p className="eyebrow">Business exchange</p>
              <h3>More ways to find the right opportunity.</h3>
              <p>Explore approved buy requirements, sell offers, and supplier needs. Members can post and respond after signing in. Member savings are planned separately.</p>
            </div>
            <ul aria-label="Business opportunities">
              <li><span>01</span> Buy requirements</li>
              <li><span>02</span> Sell offers</li>
              <li><span>03</span> Supplier requirements</li>
              <li><span>04</span> Member savings</li>
            </ul>
            <Link className="button button-dark" href="/requirements">Browse opportunities <ArrowMark /></Link>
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
              <p className="privacy-status">Review HBN’s policy drafts and profile visibility choices before joining. Contact information is shared only when a member opts in.</p>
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
            <p className="membership-lede">Start with a free profile today. Paid membership will be explained clearly before any subscription is offered.</p>
          </div>
          <div className="membership-cards" data-reveal>
            <article className="membership-card free-card">
              <span className="membership-kicker">Available now</span>
              <h3>Free membership</h3>
              <p>Create a free account, verify your email, and set up a basic business profile.</p>
              <ul className="membership-features">
                <li>Free member account</li>
                <li>Basic business profile</li>
                <li>Member network access</li>
              </ul>
              <div className="membership-rule"></div>
              <a className="membership-link" href={registerUrl}>Create your free profile <span aria-hidden="true">↗</span></a>
              <span className="card-stamp" aria-hidden="true">HBN<br /><b>01</b></span>
            </article>
            <article className="membership-card premium-card">
              <span className="membership-kicker">Not available yet</span>
              <h3>Paid membership</h3>
              <p>{monthly && annual ? `₹${(monthly.subtotalMinor / 100).toLocaleString('en-IN')}/month or ₹${(annual.subtotalMinor / 100).toLocaleString('en-IN')}/year before ${commerce!.taxPercent}% tax. Save ${commerce!.annualDiscountPercent}% annually.` : 'Pricing is temporarily unavailable. Please check again shortly.'}</p>
              <div className="membership-rule"></div>
              <span className="membership-foot">{commerce?.checkoutAvailable ? 'Secure checkout is available to signed-in members.' : 'Checkout is not available yet.'}</span>
              <span className="premium-star" aria-hidden="true">✳</span>
            </article>
          </div>
          <p className="membership-disclaimer" data-reveal>Free profile registration is available. Paid memberships and later-phase opportunity features will be announced when they are ready.</p>
        </section>

        <section className="mobile-app-section" id="mobile-app" aria-labelledby="mobile-app-title">
          <div className="mobile-app-inner section-wrap">
            <div className="mobile-app-copy" data-reveal>
              <p className="eyebrow eyebrow-light">HBN in your pocket</p>
              <h2 id="mobile-app-title">Take your network <em>with you.</em></h2>
              <p>We’re planning a dedicated HBN mobile app for Android and iPhone, so discovering businesses and keeping up with your professional community can feel natural wherever the day takes you.</p>
              <ul className="mobile-app-features">
                <li><span>01</span> A thoughtful business profile</li>
                <li><span>02</span> Relevant people and businesses to discover</li>
                <li><span>03</span> Connections that stay on your terms</li>
              </ul>
              <div className="app-store-badges" aria-label="Mobile app availability">
                <div className="app-store-badge" aria-label="Google Play — coming soon">
                  <svg className="play-store-icon" viewBox="0 0 48 48" aria-hidden="true">
                    <path fill="#34A853" d="M7 4.8c-.6.7-1 1.6-1 2.7v33c0 1.1.4 2 1 2.7L25.6 24 7 4.8Z" />
                    <path fill="#4285F4" d="m7 43.2 22.8-13.1-4.2-6.1L7 43.2Z" />
                    <path fill="#FBBC04" d="m29.8 29.9 9.1-5.2c2-1.1 2-2.3 0-3.4l-9.1-5.2L25.6 24l4.2 5.9Z" />
                    <path fill="#EA4335" d="M7 4.8 29.8 18l-4.2 6L7 4.8Z" />
                  </svg>
                  <span><small>Coming soon on</small><strong>Google Play</strong></span>
                </div>
                <div className="app-store-badge" aria-label="Apple App Store — coming soon">
                  <svg className="apple-store-icon" viewBox="0 0 48 48" aria-hidden="true">
                    <path d="M32.4 25.3c0-4.1 3.4-6.1 3.6-6.2-1.9-2.8-4.8-3.2-5.8-3.2-2.5-.3-4.9 1.5-6.2 1.5-1.3 0-3.3-1.5-5.4-1.4-2.8 0-5.4 1.6-6.9 4.1-3 5-.8 12.4 2.1 16.5 1.4 2 3.1 4.2 5.2 4.1 2.1-.1 2.9-1.3 5.4-1.3s3.2 1.3 5.4 1.3c2.2 0 3.7-2 5.1-4 1.6-2.3 2.2-4.6 2.2-4.7-.1 0-4.7-1.8-4.7-6.7ZM28.4 13.3c1.1-1.3 1.8-3.1 1.6-4.9-1.6.1-3.5 1.1-4.7 2.4-1 1.1-1.9 2.9-1.7 4.7 1.8.1 3.7-.9 4.8-2.2Z" />
                  </svg>
                  <span><small>Coming soon on the</small><strong>App Store</strong></span>
                </div>
              </div>
              <p className="app-availability-note">The app is in development. Store listings and downloads are not live yet.</p>
            </div>
            <div className="mobile-app-visual" aria-hidden="true" data-reveal>
              <div className="app-orbit app-orbit-one"></div>
              <div className="app-orbit app-orbit-two"></div>
              <div className="app-phone">
                <div className="app-phone-camera"></div>
                <div className="app-phone-screen">
                  <div className="app-phone-topline"><span>HBN</span><i>✳</i></div>
                  <Image src="/hbn-logo.jpg" alt="" width={76} height={76} className="app-phone-logo" />
                  <span className="app-phone-kicker">BUSINESS, TOGETHER</span>
                  <strong>Meet your<br />next connection.</strong>
                  <span className="app-phone-search">⌕ &nbsp; Find a business</span>
                  <span className="app-phone-card"><i>✳</i><b>Built on trust</b><small>Discover your community</small></span>
                </div>
              </div>
              <span className="app-visual-label app-label-top">DESIGNED FOR YOUR DAY</span>
              <span className="app-visual-label app-label-bottom">ANDROID · iOS</span>
            </div>
          </div>
        </section>

        <section className="closing-section section-wrap" aria-labelledby="closing-title">
          <div className="closing-panel" data-reveal>
            <div className="closing-mark" aria-hidden="true">ॐ</div>
            <p className="eyebrow eyebrow-light">The beginning of something shared</p>
            <h2 id="closing-title">Build your business.<br /><em>Build each other up.</em></h2>
            <p>Build a free business profile and join a network that puts trust before transactions.</p>
            <a className="button button-light" href={registerUrl}>Create Free Business Profile <ArrowMark /></a>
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

      {/^[1-9]\d{7,14}$/.test(whatsAppNumber) ? (
        <a
          className="whatsapp-contact"
          href={`https://wa.me/${whatsAppNumber}?text=${encodeURIComponent('Hello HBN, I would like to learn more about joining the network.')}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Contact HBN on WhatsApp"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11.8a8.5 8.5 0 0 1-12.6 7.4L3 20.5l1.3-4.7a8.5 8.5 0 1 1 16.2-4Zm-8.5-7a7 7 0 0 0-6 10.6l.2.4-.8 2.7 2.8-.8.4.2A7 7 0 1 0 12 4.8Zm3.9 10.1c-.2-.1-1.3-.7-1.5-.8-.2-.1-.4-.1-.5.1-.2.2-.6.8-.8.9-.1.2-.3.2-.5.1-.2-.1-.9-.3-1.8-1.1-.7-.6-1.1-1.3-1.2-1.5-.1-.2 0-.4.1-.5l.4-.4.2-.4c.1-.2 0-.3 0-.5l-.7-1.6c-.2-.4-.4-.3-.5-.3h-.5c-.2 0-.5.1-.7.3-.2.2-.9.9-.9 2.1s.9 2.3 1 2.5c.1.2 1.8 2.7 4.3 3.7.6.3 1.1.4 1.5.5.6.2 1.2.1 1.6.1.5-.1 1.3-.5 1.4-1 .2-.5.2-1 .1-1.1-.1-.2-.2-.2-.4-.3Z" /></svg>
          <span>Chat with HBN</span>
        </a>
      ) : null}

      <SiteFooter />
    </>
  );
}
