import type { CategoryDefinition } from '../../types/index.ts';

export const CATEGORIES: readonly CategoryDefinition[] = [
  { key: 'all', label: 'All Patents', apiSlug: null, aliases: ['all', 'all categories', 'all patents'] },
  {
    key: 'aeronautics',
    label: 'Aeronautics',
    apiSlug: 'aerospace',
    aliases: ['aeronautics', 'aerospace', 'aero'],
  },
  {
    key: 'materials',
    label: 'Materials & Coatings',
    apiSlug: 'materials and coatings',
    aliases: ['materials', 'materials and coatings', 'materials & coatings'],
  },
  {
    key: 'power',
    label: 'Power & Storage',
    apiSlug: 'power generation and storage',
    aliases: ['power', 'power generation and storage', 'power & storage', 'energy'],
  },
  {
    key: 'health',
    label: 'Health & Biotech',
    apiSlug: 'health medicine and biotechnology',
    aliases: ['health', 'health medicine and biotechnology', 'health & biotech', 'medicine'],
  },
  {
    key: 'optics',
    label: 'Optics',
    apiSlug: 'optics',
    aliases: ['optics'],
  },
  {
    key: 'sensors',
    label: 'Sensors',
    apiSlug: 'sensors',
    aliases: ['sensors'],
  },
  {
    key: 'manufacturing',
    label: 'Manufacturing',
    apiSlug: 'manufacturing',
    aliases: ['manufacturing', 'mfg'],
  },
  {
    key: 'electronics',
    label: 'Electronics',
    apiSlug: 'electrical and electronics',
    aliases: ['electronics', 'electrical and electronics'],
  },
  {
    key: 'software',
    label: 'Software & IT',
    apiSlug: 'information technology and software',
    aliases: ['software', 'information', 'information technology and software', 'software & it', 'it'],
  },
  {
    key: 'robotics',
    label: 'Robotics & Control',
    apiSlug: 'robotics automation and control',
    aliases: ['robotics', 'robotics automation and control', 'robotics & control'],
  },
  {
    key: 'mechanical',
    label: 'Mechanical & Fluid',
    apiSlug: 'mechanical and fluid systems',
    aliases: ['mechanical', 'mech', 'mechanical and fluid systems', 'mechanical & fluid'],
  },
  {
    key: 'instrumentation',
    label: 'Instrumentation',
    apiSlug: 'instrumentation',
    aliases: ['instrumentation', 'instrum'],
  },
  {
    key: 'communications',
    label: 'Communications',
    apiSlug: 'communications',
    aliases: ['communications', 'comms'],
  },
  {
    key: 'environment',
    label: 'Environment',
    apiSlug: 'environment',
    aliases: ['environment', 'enviro'],
  },
  {
    key: 'propulsion',
    label: 'Propulsion',
    apiSlug: 'propulsion',
    aliases: ['propulsion'],
  },
];

export const NASA_BROWSE_SLUGS: readonly string[] = CATEGORIES
  .map((c) => c.apiSlug)
  .filter((slug): slug is string => slug !== null);

const ALIAS_LOOKUP = new Map<string, CategoryDefinition>();
for (const cat of CATEGORIES) {
  ALIAS_LOOKUP.set(cat.key.toLowerCase(), cat);
  ALIAS_LOOKUP.set(cat.label.toLowerCase(), cat);
  if (cat.apiSlug) ALIAS_LOOKUP.set(cat.apiSlug.toLowerCase(), cat);
  for (const alias of cat.aliases) {
    ALIAS_LOOKUP.set(alias.toLowerCase(), cat);
  }
}

export function resolveCategory(raw: string | undefined | null): { key: string; label: string } {
  if (!raw) return { key: 'general', label: 'General' };
  const normalized = raw.trim().toLowerCase().replace(/\s+/g, ' ');
  const exact = ALIAS_LOOKUP.get(normalized);
  if (exact && exact.key !== 'all') return { key: exact.key, label: exact.label };

  // Prefix / contains fallback for occasional NASA compound labels
  for (const cat of CATEGORIES) {
    if (cat.key === 'all') continue;
    if (cat.aliases.some((a) => normalized.includes(a) || a.includes(normalized))) {
      return { key: cat.key, label: cat.label };
    }
  }

  return { key: 'general', label: raw.trim() };
}

interface CenterEntry {
  code: string;
  label: string;
  isNasaCenter: boolean;
}

const CENTER_MAP: Record<string, CenterEntry> = {
  ARC: { code: 'ARC', label: 'Ames Research Center', isNasaCenter: true },
  AFRC: { code: 'AFRC', label: 'Armstrong Flight Research Center', isNasaCenter: true },
  DRC: { code: 'AFRC', label: 'Armstrong Flight Research Center', isNasaCenter: true },
  GRC: { code: 'GRC', label: 'Glenn Research Center', isNasaCenter: true },
  GSFC: { code: 'GSFC', label: 'Goddard Space Flight Center', isNasaCenter: true },
  JPL: { code: 'JPL', label: 'Jet Propulsion Laboratory', isNasaCenter: true },
  JSC: { code: 'JSC', label: 'Johnson Space Center', isNasaCenter: true },
  KSC: { code: 'KSC', label: 'Kennedy Space Center', isNasaCenter: true },
  LARC: { code: 'LaRC', label: 'Langley Research Center', isNasaCenter: true },
  MSFC: { code: 'MSFC', label: 'Marshall Space Flight Center', isNasaCenter: true },
  SSC: { code: 'SSC', label: 'Stennis Space Center', isNasaCenter: true },
  HQ: { code: 'HQ', label: 'NASA Headquarters', isNasaCenter: true },
  NASA: { code: 'NASA', label: 'NASA Technology Transfer', isNasaCenter: true },
  FAA: { code: 'FAA', label: 'FAA (Partner Agency)', isNasaCenter: false },
};

export function resolveCenter(raw: string | undefined | null): CenterEntry {
  if (!raw || !raw.trim()) {
    return { code: 'NASA', label: 'NASA Technology Transfer', isNasaCenter: true };
  }
  const key = raw.trim().toUpperCase();
  const known = CENTER_MAP[key];
  if (known) return known;
  return { code: raw.trim().toUpperCase(), label: raw.trim(), isNasaCenter: true };
}
