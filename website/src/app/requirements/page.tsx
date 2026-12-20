import type { Metadata } from 'next';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { apiBaseUrl } from '@/lib/public-businesses';

type Requirement = { id: string; kind: string; title: string; description: string; city: string; state: string; createdAt: string };
type Page = { items: Requirement[]; nextCursor: string | null };
type Params = Promise<Record<string, string | string[] | undefined>>;
export const metadata: Metadata = { title: 'Business opportunities', description: 'Explore public buy requirements, sell offers and supplier needs shared by HBN members.', alternates: { canonical: '/requirements' } };
const memberBase = process.env.NEXT_PUBLIC_MEMBER_SITE_URL || 'http://localhost:3005';
export default async function RequirementsPage({ searchParams }: { searchParams: Params }) {
  const params = await searchParams;
  const rawKind = Array.isArray(params.kind) ? params.kind[0] : params.kind;
  const kind = ['buy', 'sell', 'supplier'].includes(rawKind ?? '') ? rawKind! : '';
  const rawBefore = Array.isArray(params.before) ? params.before[0] : params.before;
  const before = /^[a-fA-F0-9]{24}$/.test(rawBefore ?? '') ? rawBefore! : '';
  const query = new URLSearchParams(); if (kind) query.set('kind', kind); if (before) query.set('before', before);
  let page: Page | null = null;
  try { const response = await fetch(`${apiBaseUrl()}/requirements/public?${query}`, { cache: 'no-store' }); if (response.ok) page = await response.json() as Page; } catch {}
  return <><SiteHeader /><main className="directory-main section-wrap" id="main-content">
    <nav className="directory-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Business opportunities</span></nav>
    <section className="directory-hero"><div><p className="eyebrow">BUSINESS EXCHANGE</p><h1>Find your next <em>opportunity.</em></h1><p>Explore requirements and offers shared by members across India. Listings are reviewed before publication.</p></div><a className="button button-dark" href={new URL('/member/requirements', memberBase).toString()}>Post a requirement ↗</a></section>
    <nav className="directory-filter-actions" aria-label="Filter opportunities">{[['', 'All'], ['buy', 'Buy requirements'], ['sell', 'Sell offers'], ['supplier', 'Supplier needs']].map(([value, label]) => <Link key={value} className="directory-contact" href={value ? `/requirements?kind=${value}` : '/requirements'} aria-current={kind === value ? 'page' : undefined}>{label}</Link>)}</nav>
    <section className="directory-results" aria-label="Public business requirements">
      {!page ? <div className="directory-empty"><h2>Opportunities are unavailable right now.</h2><p>Try again shortly.</p><Link href="/requirements">Retry</Link></div> : page.items.length === 0 ? <div className="directory-empty"><h2>No opportunities yet.</h2><p>New member listings will appear after review.</p></div> : <div className="directory-grid">{page.items.map(item => <article className="directory-card" key={item.id}><p className="directory-kicker">{item.kind} · {item.city}, {item.state}</p><h2><Link href={`/requirements/${item.id}`}>{item.title}</Link></h2><p className="directory-card-copy">{item.description.slice(0, 260)}{item.description.length > 260 ? '…' : ''}</p><div className="directory-card-actions"><Link className="button button-dark" href={`/requirements/${item.id}`}>View opportunity ↗</Link></div></article>)}</div>}
      {page?.nextCursor && <nav className="directory-pagination"><Link className="button button-dark" href={`/requirements?${new URLSearchParams({ ...(kind ? { kind } : {}), before: page.nextCursor }).toString()}`}>More opportunities ↓</Link></nav>}
    </section>
  </main><SiteFooter /></>;
}
