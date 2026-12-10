import type { Patent } from '../../types/index.ts';

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportSavedPatentsCsv(patents: readonly Patent[]): string {
  const header = ['Case Number', 'Title', 'Category', 'Center', 'US Patent', 'NASA T2 URL'];
  const rows = patents.map((p) => [
    p.caseNumber,
    p.title,
    p.category || '',
    p.center || '',
    p.patentNumber || '',
    `https://technology.nasa.gov/patent/${encodeURIComponent(p.caseNumber)}`,
  ]);
  return [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n') + '\n';
}
