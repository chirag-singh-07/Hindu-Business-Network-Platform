import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { apiBaseUrl } from '@/lib/public-businesses';

type Group = { id: string; slug: string; title: string; city: string; state: string; description: string };
type Event = { id: string; title: string; description: string; venue: string; startsAt: string; capacity: number; rsvpCount: number };
type Params = Promise<{ slug: string }>;
async function load(slug: string): Promise<{ group: Group; events: Event[] } | null> {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
  try {
    const response = await fetch(`${apiBaseUrl()}/city-groups/public/${slug}`, { cache: 'no-store' });
    if (!response.ok) return null;
    const group = await response.json() as Group;
    const eventsResponse = await fetch(`${apiBaseUrl()}/city-groups/public/${group.id}/events`, { cache: 'no-store' });
    const events = eventsResponse.ok ? (await eventsResponse.json() as { items: Event[] }).items : [];
    return { group, events };
  } catch { return null; }
}
export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const data = await load((await params).slug);
  return data ? { title: `${data.group.title} events`, description: data.group.description.slice(0, 155), alternates: { canonical: `/city-groups/${data.group.slug}` } } : { title: 'Group unavailable', robots: { index: false } };
}
export default async function GroupPage({ params }: { params: Params }) {
  const data = await load((await params).slug);
  if (!data) notFound();
  const { group, events } = data;
  const memberBase = process.env.NEXT_PUBLIC_MEMBER_SITE_URL || 'http://localhost:3005';
  return <><SiteHeader /><main className="directory-main section-wrap" id="main-content"><nav className="directory-breadcrumb"><Link href="/city-groups">City groups</Link><span aria-hidden="true">/</span><span aria-current="page">{group.title}</span></nav><section className="directory-hero"><div><p className="eyebrow">{group.city.toUpperCase()}, {group.state.toUpperCase()}</p><h1>{group.title}</h1><p>{group.description}</p><p>Open city group · No exclusive chapter membership</p></div><a className="button button-dark" href={new URL('/register', memberBase).toString()}>Create a free profile ↗</a></section><section className="directory-results"><h2>Upcoming events</h2>{events.length === 0 ? <div className="directory-empty"><p>No published events are scheduled yet.</p></div> : <div className="directory-grid">{events.map(event => <article className="directory-card" key={event.id}><p className="directory-kicker">{new Date(event.startsAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} · {event.venue}</p><h3><Link href={`/events/${event.id}`}>{event.title}</Link></h3><p className="directory-card-copy">{event.description.slice(0, 220)}</p><p>{event.rsvpCount} of {event.capacity} places reserved</p><div className="directory-card-actions"><Link className="button button-dark" href={`/events/${event.id}`}>View event ↗</Link></div></article>)}</div>}</section></main><SiteFooter /></>;
}
