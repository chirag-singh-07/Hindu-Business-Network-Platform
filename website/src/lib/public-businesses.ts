export type PublicBusiness = {
  id: string;
  businessName: string;
  businessType: string;
  industry: string;
  category: string;
  description: string;
  website: string;
  productsAndServices: string[];
  city: string;
  state: string;
  countryCode: string;
  logoUrl: string;
  reviewed: boolean;
  contactEmail?: string;
  contactPhone?: string;
};

export type PublicBusinessPage = {
  items: PublicBusiness[];
  nextCursor: string | null;
};

export function apiBaseUrl() {
  return (process.env.HBN_API_BASE_URL || 'http://localhost:3000/api/v1').replace(/\/$/, '');
}

export async function getPublicBusiness(id: string) {
  if (!/^[a-f\d]{24}$/i.test(id)) return null;
  try {
    const response = await fetch(`${apiBaseUrl()}/businesses/${id}`, { cache: 'no-store' });
    if (!response.ok) return null;
    return (await response.json()) as PublicBusiness;
  } catch {
    return null;
  }
}

export function shareUrl(path: string) {
  return new URL(path, process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001').toString();
}
