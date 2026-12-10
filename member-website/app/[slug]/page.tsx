import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { ContentPage, SiteFooter } from "@/components/site/legal-document"
import { legalSlugs, sitePages } from "@/lib/site-content"

export function generateStaticParams() { return Object.keys(sitePages).map((slug) => ({ slug })) }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const page = sitePages[slug]
  if (!page) return { title: "Page not found | HBN" }
  return { title: `${page.title} | Hindu Business Network`, description: page.summary, ...(legalSlugs.includes(slug) ? { robots: { index: false, follow: true } } : {}) }
}

export default async function ContentRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const page = sitePages[slug]
  if (!page) notFound()
  return <><ContentPage page={page} draft={legalSlugs.includes(slug)} /><SiteFooter /></>
}
