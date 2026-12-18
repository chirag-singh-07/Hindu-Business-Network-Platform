import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { getPublicBusiness, shareUrl } from '@/lib/public-businesses';

type Props = { params: Promise<{ businessId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { businessId } = await params;
  const business = await getPublicBusiness(businessId);
  if (!business) return { title: 'Business profile not found' };
  const location = [business.city, business.state].filter(Boolean).join(', ');
  return {
    title: business.businessName,
    description: [business.industry, location, business.description].filter(Boolean).join(' · ').slice(0, 155),
    alternates: { canonical: `/businesses/${business.id}` },
    openGraph: {
      type: 'website',
      title: business.businessName,
      description: [business.industry, location].filter(Boolean).join(' · '),
      images: [{ url: `/api/businesses/${business.id}/logo`, alt: `${business.businessName} logo` }],
    },
  };
}

export default async function PublicBusinessPage({ params }: Props) {
  const { businessId } = await params;
  const business = await getPublicBusiness(businessId);
  if (!business) notFound();

  const location = [business.city, business.state, business.countryCode].filter(Boolean).join(', ');
  const currentUrl = shareUrl(`/businesses/${business.id}`);
  const shareText = `${business.businessName}${location ? ` · ${location}` : ''} — ${currentUrl}`;
  const website = (() => {
    try {
      const url = new URL(business.website);
      return ['http:', 'https:'].includes(url.protocol) ? url.toString() : null;
    } catch {
      return null;
    }
  })();

  return (
    <>
      <SiteHeader />
      <main className="directory-main section-wrap" id="main-content">
        <nav className="directory-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/businesses">Business directory</Link><span aria-hidden="true">/</span><span aria-current="page">{business.businessName}</span></nav>
        <article className="business-profile-page">
          <div className="business-profile-identity">
            <div className="business-profile-logo"><Image src={`/api/businesses/${business.id}/logo`} alt={`${business.businessName} logo`} fill sizes="(max-width: 700px) 150px, 220px" unoptimized priority /></div>
            <div className="business-profile-heading">
              <p className="eyebrow">PUBLIC BUSINESS PROFILE</p>
              <h1>{business.businessName}</h1>
              <p className="business-profile-location">{location || 'India'}</p>
              {business.reviewed && <span className="directory-reviewed" title="HBN reviewed the profile content, not legal identity or tax registration.">✓ HBN profile reviewed</span>}
            </div>
          </div>
          <div className="business-profile-columns">
            <section className="business-profile-story">
              <p className="directory-kicker">{business.industry}{business.category ? ` · ${business.category}` : ''}</p>
              <h2>What they do</h2>
              <p>{business.description || `${business.businessName} is part of the HBN business directory.`}</p>
              {business.productsAndServices?.length > 0 && <><h3>Products and services</h3><ul className="directory-tags">{business.productsAndServices.map((item) => <li key={item}>{item}</li>)}</ul></>}
            </section>
            <aside className="business-profile-contact">
              <p className="eyebrow">START A CONVERSATION</p>
              <h2>Connect with this business</h2>
              <p>Contact options shown here were shared by the business owner.</p>
              {business.contactPhone && <a className="button button-dark" href={`tel:${business.contactPhone}`}>Call business <span aria-hidden="true">↗</span></a>}
              {business.contactEmail && <a className="button business-email-button" href={`mailto:${business.contactEmail}`}>Email business <span aria-hidden="true">↗</span></a>}
              {website && <a className="business-external-link" href={website} target="_blank" rel="noopener noreferrer">Visit business website <span aria-hidden="true">↗</span></a>}
              {!business.contactPhone && !business.contactEmail && !website && <p className="business-no-contact">This business has not shared public contact details yet.</p>}
              <a className="business-share-button" href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer">Share this profile on WhatsApp <span aria-hidden="true">↗</span></a>
            </aside>
          </div>
          <div className="business-profile-bottom"><p>Business listings and public contact details are shared at the owner’s discretion.</p><Link href="/businesses">← Back to the directory</Link></div>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
