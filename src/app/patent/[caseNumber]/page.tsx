import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getEnrichedPatentDetail } from '@/lib/server/nasa-catalog';
import { safeDecodeURIComponent } from '@/lib/utils/text';
import { PatentDetailClient } from '@/components/patent-detail-client';

interface PatentPageProps {
  params: Promise<{ caseNumber: string }>;
  searchParams: Promise<{ from?: string | string[] }>;
}

export async function generateMetadata({ params }: PatentPageProps): Promise<Metadata> {
  const { caseNumber: rawCase } = await params;
  const caseNumber = safeDecodeURIComponent(rawCase);
  const detail = caseNumber ? await getEnrichedPatentDetail(caseNumber) : null;

  if (!detail) {
    return {
      title: 'Patent Not Found',
      robots: { index: false, follow: false },
    };
  }

  const title = `${detail.title} (${detail.caseNumber})`;
  const description =
    detail.excerpt ||
    `NASA technology ${detail.caseNumber} from ${detail.centerLabel} available for licensing.`;

  return {
    title,
    description,
    alternates: {
      canonical: `/patent/${encodeURIComponent(detail.caseNumber)}`,
    },
    openGraph: {
      title: `${title} | PatentRadar`,
      description,
      type: 'article',
      url: `https://patentradar.app/patent/${encodeURIComponent(detail.caseNumber)}`,
      images: detail.images[0] ? [{ url: detail.images[0], alt: detail.title }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | PatentRadar`,
      description,
      images: detail.images[0] ? [detail.images[0]] : undefined,
    },
  };
}

export default async function PatentDetailPage({
  params,
  searchParams,
}: PatentPageProps) {
  const { caseNumber: rawCase } = await params;
  const sp = await searchParams;
  const caseNumber = safeDecodeURIComponent(rawCase);
  if (!caseNumber) {
    notFound();
  }
  const fromParam = Array.isArray(sp.from) ? sp.from[0] : sp.from;

  const detail = await getEnrichedPatentDetail(caseNumber);
  if (!detail) {
    notFound();
  }

  // Support both legacy `?from=aeronautics` and new full query `?from=category=aeronautics&q=lidar`
  let returnQuery: string | undefined;
  if (fromParam) {
    returnQuery = fromParam.includes('=')
      ? fromParam
      : `category=${encodeURIComponent(fromParam)}`;
  }

  return <PatentDetailClient detail={detail} returnQuery={returnQuery} />;
}
