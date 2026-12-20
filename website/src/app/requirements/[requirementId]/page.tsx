import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { apiBaseUrl } from '@/lib/public-businesses';
type Requirement = { id: string; kind: string; title: string; description: string; city: string; state: string; createdAt: string };
type Params = Promise<{ requirementId: string }>;
async function load(id: string): Promise<Requirement | null> {
  if (!/^[a-fA-F0-9]{24}$/.test(id)) return null;
  try { const response = await fetch(`${apiBaseUrl()}/requirements/public/${id}`, { cache: 'no-store' }); return response.ok ? await response.json() as Requirement : null; } catch { return null; }
}
export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const item = await load((await params).requirementId);
  return item ? { title: item.title, description: item.description.slice(0, 155), alternates: { canonical: `/requirements/${item.id}` } } : { title: 'Opportunity unavailable', robots: { index: false } };
}
export default async function RequirementPage({ params }: { params: Params }) {
  const item = await load((await params).requirementId);
  if (!item) notFound();
  const memberBase = process.env.NEXT_PUBLIC_MEMBER_SITE_URL || 'http://localhost:3005';
  const siteBase = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001';
  const share = new URL(`/requirements/${item.id}`, siteBase).toString();
  return <><SiteHeader /><main className="directory-main section-wrap" id="main-content"><nav className="directory-breadcrumb"><Link href="/requirements">Business opportunities</Link><span aria-hidden="true">/</span><span aria-current="page">{item.title}</span></nav><article className="directory-card" style={{ maxWidth: 800 }}><p className="directory-kicker">{item.kind} · {item.city}, {item.state}</p><h1>{item.title}</h1><p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', lineHeight: 1.7 }}>{item.description}</p><div className="directory-card-actions"><a className="button button-dark" href={new URL('/member/requirements', memberBase).toString()}>Join or sign in to respond ↗</a><a className="directory-share" href={`https://wa.me/?text=${encodeURIComponent(`${item.title} — ${share}`)}`} target="_blank" rel="noopener noreferrer">Share on WhatsApp ↗</a></div></article></main><SiteFooter /></>;
}
