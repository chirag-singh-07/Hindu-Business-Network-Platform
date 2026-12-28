import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { apiBaseUrl } from '@/lib/public-businesses';

type Event = { id: string; groupId: string; title: string; description: string; venue: string; startsAt: string; endsAt: string; capacity: number; rsvpCount: number };
type Params = Promise<{ eventId: string }>;
async function load(id: string): Promise<Event | null> {
  if (!/^[a-fA-F0-9]{24}$/.test(id)) return null;
  try { const response = await fetch(`${apiBaseUrl()}/city-groups/public/events/${id}`, { cache: 'no-store' }); return response.ok ? await response.json() as Event : null; } catch { return null; }
}
export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const event = await load((await params).eventId);
  return event ? { title: event.title, description: event.description.slice(0, 155), alternates: { canonical: `/events/${event.id}` } } : { title: 'Event unavailable', robots: { index: false } };
}
export default async function EventPage({ params }: { params: Params }) {
  const event = await load((await params).eventId);
  if (!event) notFound();
  const memberBase = process.env.NEXT_PUBLIC_MEMBER_SITE_URL || 'http://localhost:3005';
  const siteBase = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001';
  const share = new URL(`/events/${event.id}`, siteBase).toString();
  return <><SiteHeader /><main className="directory-main section-wrap" id="main-content"><nav className="directory-breadcrumb"><Link href="/city-groups">City groups</Link><span aria-hidden="true">/</span><span aria-current="page">Event</span></nav><article className="directory-card" style={{ maxWidth: 800 }}><p className="directory-kicker">{new Date(event.startsAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} · {event.venue}</p><h1>{event.title}</h1><p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', lineHeight: 1.7 }}>{event.description}</p><p>{event.rsvpCount} of {event.capacity} places reserved. Registration is available to members with a free verified account.</p><div className="directory-card-actions"><a className="button button-dark" href={new URL(`/member/city-groups?event=${event.id}`, memberBase).toString()}>Register or sign in ↗</a><a className="directory-share" href={`https://wa.me/?text=${encodeURIComponent(`${event.title} — ${share}`)}`} target="_blank" rel="noopener noreferrer">Share on WhatsApp ↗</a></div></article></main><SiteFooter /></>;
}
