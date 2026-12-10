import type { PatentDetail } from '../../types/index.ts';
import { cleanText, cleanBulletItem, normalizeNasaImageUrl } from './text.ts';

function extractMatch(html: string, pattern: RegExp): string | null {
  const match = html.match(pattern);
  return match?.[1] ?? null;
}

function extractMatches(html: string, pattern: RegExp): string[] {
  const results: string[] = [];
  let match: RegExpExecArray | null;
  const global = new RegExp(
    pattern.source,
    pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`
  );
  while ((match = global.exec(html)) !== null) {
    if (match[1]) results.push(match[1]);
  }
  return results;
}

function extractListItems(html: string): string[] {
  const items = extractMatches(html, /<li[^>]*>(.*?)<\/li>/gis)
    .map(cleanBulletItem)
    .filter(Boolean);
  return [...new Set(items)];
}

export function isSoftNotFoundDetail(detail: PatentDetail): boolean {
  if (/page not found|404 not found/i.test(detail.title)) return true;
  return (
    !detail.fullDescription &&
    detail.benefits.length === 0 &&
    detail.applications.length === 0 &&
    detail.images.length === 0
  );
}

export function parsePatentDetail(html: string, caseNumber: string): PatentDetail {
  const rawTitle = extractMatch(html, /<h1[^>]*>(.*?)<\/h1>/is);
  const title = rawTitle ? cleanText(rawTitle) : caseNumber;

  const abstractRaw = extractMatch(html, /<div class="abstract body-text">(.*?)<\/div>/is) ?? '';
  const abstract = cleanText(abstractRaw);

  const techDescRaw = extractMatch(html, /<div class="tech_desc body-text">(.*?)<\/div>/is) ?? '';
  const techDesc = cleanText(techDescRaw);

  const descParts: string[] = [];
  if (abstract) descParts.push(abstract);
  if (techDesc && techDesc !== abstract) descParts.push(techDesc);
  const fullDescription = descParts.join('\n\n');

  const benefitsSection =
    extractMatch(html, /<div class="benefits">(.*?)<\/div>\s*(?:<\/div>|<hr)/is) ?? '';
  const benefits = extractListItems(benefitsSection);

  const appsSection =
    extractMatch(html, /<div class="applications">(.*?)<\/div>\s*(?:<\/div>|<hr)/is) ?? '';
  const applications = extractListItems(appsSection);

  const relatedSection = extractMatch(html, /<div class="related">(.*?)<\/div>/is) ?? '';
  const relatedTechnologies = [
    ...new Set(extractMatches(relatedSection, /href="\/patent\/([^"]+)"/g)),
  ];

  // Strip related section before scraping images so related-patent thumbnails never pollute the gallery
  const htmlWithoutRelated = html.replace(/<div class="related">.*?<\/div>/gis, '');
  const rawImages = extractMatches(
    htmlWithoutRelated,
    /src=["']((?:https?:\/\/technology\.nasa\.gov)?\/t2media\/(?:tops|faa_tops)\/img\/[^"']+)["']/gi
  );
  const images = [
    ...new Set(
      rawImages
        .map((url) => normalizeNasaImageUrl(url))
        .filter((u): u is string => Boolean(u))
    ),
  ];

  const youtubeEmbedIDs = extractMatches(
    html,
    /src=["']https?:\/\/(?:www\.)?youtube\.com\/embed\/([^"'?]+)/gi
  );
  const youtubeWatchIDs = extractMatches(
    html,
    /href=["']https?:\/\/(?:www\.)?youtube\.com\/watch\?v=([^"'&]+)/gi
  );
  const videoIDs = [...new Set([...youtubeEmbedIDs, ...youtubeWatchIDs])];
  const videos = videoIDs.map((id) => `https://www.youtube.com/watch?v=${id}`);

  const patentNumbers = [
    ...new Set(
      extractMatches(html, />([0-9,D][0-9,]+)<\/a>/g)
        .map((n) => n.replace(/,/g, ''))
        .filter((n) => n.length >= 6)
    ),
  ];

  return {
    id: caseNumber,
    caseNumber,
    title,
    fullDescription,
    benefits,
    applications,
    images,
    videos,
    patentNumbers,
    relatedTechnologies,
  };
}
