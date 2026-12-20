import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!siteUrl || process.env.NODE_ENV !== 'production') return [];
  const baseUrl = siteUrl.replace(/\/$/, '');
  return [
    { url: baseUrl, changeFrequency: 'monthly', priority: 1 },
    { url: `${baseUrl}/businesses`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/requirements`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/why-hbn`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/how-it-works`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/platform`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/membership`, changeFrequency: 'monthly', priority: 0.8 },
  ];
}
