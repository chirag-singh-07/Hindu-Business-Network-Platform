import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { apiBaseUrl, type PublicBusinessPage, type PublicBusiness } from '@/lib/public-businesses';

export const metadata: Metadata = {
  title: 'Business directory',
  description: 'Discover HBN businesses that have chosen to share a public business profile.',
  alternates: { canonical: '/businesses' },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const filters = ['q', 'city', 'state', 'industry', 'category'] as const;
const memberSiteUrl = process.env.NEXT_PUBLIC_MEMBER_SITE_URL || 'http://localhost:3005';
const registerUrl = new URL('/register', memberSiteUrl).toString();

function valueOf(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] || '' : value || '';
}

function locationOf(business: PublicBusiness) {
  return [business.city, business.state, business.countryCode].filter(Boolean).join(', ');
}

function businessUrl(business: PublicBusiness) {
  return `/businesses/${business.id}`;
}

async function loadBusinesses(query: URLSearchParams) {
  try {
    const response = await fetch(`${apiBaseUrl()}/businesses?${query}`, { cache: 'no-store' });
    if (!response.ok) return null;
    return (await response.json()) as PublicBusinessPage;
  } catch {
    return null;
  }
}

function BusinessCard({ business }: { business: PublicBusiness }) {
  const location = locationOf(business);
  const shareText = `${business.businessName}${location ? ` · ${location}` : ''} — ${shareUrlForBusiness(business)}`;
  return (
    <article className="directory-card">
      <div className="directory-card-top">
        <Link className="directory-logo" href={businessUrl(business)} aria-label={`View ${business.businessName} profile`}>
          <Image src={`/api/businesses/${business.id}/logo`} alt={`${business.businessName} logo`} fill sizes="88px" unoptimized />
        </Link>
        <div className="directory-card-heading">
          <p className="directory-kicker">{business.industry}</p>
          <h2><Link href={businessUrl(business)}>{business.businessName}</Link></h2>
          <p className="directory-location">{location || 'India'}</p>
        </div>
        {business.reviewed && <span className="directory-reviewed" title="HBN reviewed this business profile; this is not a legal identity certification.">✓ Profile reviewed</span>}
      </div>
      {(business.category || business.description?.trim()) && (
        <div className="directory-card-copy">
          {business.category && <span className="directory-category">{business.category}</span>}
          {business.description?.trim() && <p>{business.description.trim()}</p>}
        </div>
      )}
      {business.productsAndServices?.length > 0 && (
        <ul className="directory-tags" aria-label="Products and services">
          {business.productsAndServices.slice(0, 4).map((item) => <li key={item}>{item}</li>)}
        </ul>
      )}
      <div className="directory-card-actions">
        <Link className="button button-dark directory-view" href={businessUrl(business)}>View business <span aria-hidden="true">↗</span></Link>
        {business.contactPhone && <a href={`tel:${business.contactPhone}`} className="directory-contact">Call</a>}
        {business.contactEmail && <a href={`mailto:${business.contactEmail}`} className="directory-contact">Email</a>}
        <a href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer" className="directory-share">Share <span aria-hidden="true">↗</span></a>
      </div>
    </article>
  );
}

function shareUrlForBusiness(business: PublicBusiness) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001';
  return new URL(`/businesses/${business.id}`, siteUrl).toString();
}

export default async function BusinessesPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const query = new URLSearchParams();
  const selected: Record<(typeof filters)[number], string> = { q: '', city: '', state: '', industry: '', category: '' };
  for (const key of filters) {
    selected[key] = valueOf(params[key]).slice(0, 80);
    if (selected[key]) query.set(key, selected[key]);
  }
  const before = valueOf(params.before);
  if (/^[a-f\d]{24}$/i.test(before)) query.set('before', before);
  query.set('limit', '20');
  const result = await loadBusinesses(query);
  const hasFilters = filters.some((key) => selected[key]);
  const nextQuery = new URLSearchParams(query);
  if (result?.nextCursor) nextQuery.set('before', result.nextCursor);

  return (
    <>
      <SiteHeader />
      <main className="directory-main section-wrap" id="main-content">
        <nav className="directory-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Business directory</span></nav>
        <section className="directory-hero" aria-labelledby="directory-title">
          <div>
            <p className="eyebrow"><span className="eyebrow-dot" /> HBN BUSINESS DIRECTORY</p>
            <h1 id="directory-title">Good work deserves <em>to be found.</em></h1>
            <p>Explore business profiles shared publicly by their owners. Each listing is here by choice, with contact details shown only when the business has chosen to share them.</p>
          </div>
          <a className="button button-dark" href={registerUrl}>Create a free profile <span aria-hidden="true">↗</span></a>
        </section>
        <form className="directory-filters" action="/businesses" method="get" aria-label="Filter business directory">
          <label className="directory-search-field"><span>Business name</span><input name="q" defaultValue={selected.q} placeholder="Search a business" maxLength={80} /></label>
          <label><span>City</span><input name="city" defaultValue={selected.city} placeholder="e.g. Jaipur" maxLength={80} /></label>
          <label><span>State</span><input name="state" defaultValue={selected.state} placeholder="e.g. Rajasthan" maxLength={80} /></label>
          <label><span>Industry</span><input name="industry" defaultValue={selected.industry} placeholder="e.g. textiles" maxLength={80} /></label>
          <label><span>Category</span><input name="category" defaultValue={selected.category} placeholder="Filter by category" maxLength={80} /></label>
          <div className="directory-filter-actions"><button className="button button-dark" type="submit">Find businesses <span aria-hidden="true">⌕</span></button>{hasFilters && <Link href="/businesses" className="directory-clear">Clear filters</Link>}</div>
        </form>
        <section className="directory-results" aria-labelledby="directory-results-title">
          <div className="directory-results-heading"><div><p className="eyebrow">DISCOVER WITH CONTEXT</p><h2 id="directory-results-title">Businesses to know</h2></div>{result && <span>Showing {result.items.length}</span>}</div>
          {!result ? (
            <div className="directory-empty"><span className="directory-empty-mark" aria-hidden="true">↻</span><h3>The directory is taking a moment.</h3><p>Please try again shortly. Your search has not been saved.</p><Link className="directory-contact" href="/businesses">Retry</Link></div>
          ) : result.items.length ? (
            <><div className="directory-grid">{result.items.map((business) => <BusinessCard key={business.id} business={business} />)}</div>{result.nextCursor && <nav className="directory-pagination" aria-label="Business directory pages"><Link className="button button-dark" href={`/businesses?${nextQuery.toString()}`}>Show more businesses <span aria-hidden="true">↓</span></Link></nav>}</>
          ) : (
            <div className="directory-empty"><span className="directory-empty-mark" aria-hidden="true">⌕</span><h3>{hasFilters ? 'No businesses match those filters yet.' : 'The public directory is just getting started.'}</h3><p>{hasFilters ? 'Try a broader location, industry, or category.' : 'As owners choose to share their business profiles publicly, they will appear here.'}</p>{hasFilters && <Link className="directory-contact" href="/businesses">Clear filters</Link>}</div>
          )}
        </section>
        <aside className="directory-privacy"><span aria-hidden="true">✳</span><p><strong>Shared by choice.</strong> Public listings include business information only. Personal account details and home addresses stay private.</p></aside>
      </main>
      <SiteFooter />
    </>
  );
}
