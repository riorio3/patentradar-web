import type { MetadataRoute } from 'next';
import { getCatalog } from '@/lib/server/nasa-catalog';

const SITE_URL = 'https://patentradar.app';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/solve`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/saved`, lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
  ];

  try {
    const patents = await getCatalog();
    const patentRoutes: MetadataRoute.Sitemap = patents.map((p) => ({
      url: `${SITE_URL}/patent/${encodeURIComponent(p.caseNumber)}`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    }));
    return [...staticRoutes, ...patentRoutes];
  } catch {
    return staticRoutes;
  }
}
