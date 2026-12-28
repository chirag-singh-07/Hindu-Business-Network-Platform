import type { Metadata } from 'next';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { apiBaseUrl } from '@/lib/public-businesses';

type Group = { id: string; slug: string; title: string; city: string; state: string; description: string };
type Page = { items: Group[]; nextCursor: string | null };
type Params = Promise<Record<string, string | string[] | undefined>>;
export const metadata: Metadata = { title: 'City groups and events', description: 'Explore open Hindu Business Network city groups and upcoming events across India.', alternates: { canonical: '/city-groups' } };
export default async function CityGroupsPage({ searchParams }: { searchParams: Params }) {
  const raw = await searchParams;
  const city = typeof raw.city === 'string' ? raw.city.slice(0, 80) : '';
  const state = typeof raw.state === 'string' ? raw.state.slice(0, 80) : '';
  const before = typeof raw.before === 'string' && /^[a-fA-F0-9]{24}$/.test(raw.before) ? raw.before : '';
  const query = new URLSearchParams({ ...(city ? { city } : {}), ...(state ? { state } : {}), ...(before ? { before } : {}) });
  let page: Page | null = null;
  try { const response = await fetch(`${apiBaseUrl()}/city-groups/public?${query}`, { cache: 'no-store' }); if (response.ok) page = await response.json() as Page; } catch {}
  return <><SiteHeader /><main className="directory-main section-wrap" id="main-content"><nav className="directory-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">City groups</span></nav><section className="directory-hero"><div><p className="eyebrow">MEET LOCALLY</p><h1>Grow your network <em>in your city.</em></h1><p>Explore open city groups and upcoming events. HBN city groups are not exclusive chapters. Create a free verified profile to register for an event.</p></div></section><form action="/city-groups" className="directory-filter-actions"><label>City <input name="city" maxLength={80} defaultValue={city} placeholder="e.g. Jaipur" /></label><label>State <input name="state" maxLength={80} defaultValue={state} placeholder="e.g. Rajasthan" /></label><button className="button button-dark">Find groups</button></form><section className="directory-results" aria-label="City groups">{!page ? <div className="directory-empty"><h2>Groups are unavailable right now.</h2><p>Try again shortly.</p></div> : page.items.length === 0 ? <div className="directory-empty"><h2>No groups found.</h2><p>Try another city or state.</p></div> : <div className="directory-grid">{page.items.map(group => <article className="directory-card" key={group.id}><p className="directory-kicker">{group.city}, {group.state}</p><h2><Link href={`/city-groups/${group.slug}`}>{group.title}</Link></h2><p className="directory-card-copy">{group.description}</p><div className="directory-card-actions"><Link className="button button-dark" href={`/city-groups/${group.slug}`}>View group and events ↗</Link></div></article>)}</div>}{page?.nextCursor && <nav className="directory-pagination"><Link className="button button-dark" href={`/city-groups?${new URLSearchParams({ ...(city ? { city } : {}), ...(state ? { state } : {}), before: page.nextCursor }).toString()}`}>More groups ↓</Link></nav>}</section></main><SiteFooter /></>;
}
