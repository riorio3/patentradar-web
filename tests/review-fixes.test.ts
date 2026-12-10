import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeNasaImageUrl,
  safeDecodeURIComponent,
  clampIndex,
} from '../src/lib/utils/text.ts';
import { parsePatentDetail, isSoftNotFoundDetail } from '../src/lib/utils/html-parser.ts';
import {
  normalizeElasticResult,
  queryCatalog,
  mergePatentDetail,
  buildCenterSelectOptions,
  ensureNonEmptyCatalog,
  interleavePatentBatches,
  parseCatalogSearchParams,
} from '../src/lib/server/catalog-query.ts';

const FIXTURES = [
  normalizeElasticResult({
    _id: 'MFS-TOPS-75',
    _source: {
      title: 'Novel, Solid-State Hybrid Ultracapacitor Battery',
      abstract: 'Solid-state ultracapacitor from Marshall.',
      category: 'Power Generation and Storage',
      client_record_id: 'MFS-TOPS-75',
      center: 'MSFC',
      patent_number: '10325724',
      trl: '5',
      img1: 'https://technology.nasa.gov/t2media/tops/img/MFS-TOPS-75/Front.jpg',
    },
  })!,
  normalizeElasticResult({
    _id: 'LAR-TOPS-260',
    _source: {
      title: 'Single Crystal SiGe/Sapphire Epitaxy',
      abstract: 'Low-temperature wafer growth process.',
      category: 'Materials and Coatings',
      client_record_id: 'LAR-TOPS-260',
      center: 'LARC',
      patent_number: '10651034',
      trl: '6',
      img1: 'https://technology.nasa.gov/t2media/tops/img/LAR-TOPS-260/LAR 18573_front.jpg',
    },
  })!,
];

test('Critical #1: parseCatalogSearchParams resets to defaults on empty URLSearchParams and canonicalizes center casing', () => {
  const empty = parseCatalogSearchParams(new URLSearchParams(''));
  assert.deepEqual(empty, {
    q: '',
    category: 'all',
    center: 'all',
    sort: 'relevance',
    page: 1,
    view: 'cards',
  });

  const cased = parseCatalogSearchParams(
    new URLSearchParams('q=lidar&category=OPTICS&center=larc&sort=trl&page=2&view=table')
  );
  assert.equal(cased.center, 'LaRC');
  assert.equal(cased.category, 'optics');
  assert.equal(cased.view, 'table');
  assert.equal(cased.page, 2);
});

test('Critical #2: buildCenterSelectOptions preserves active zero-count center so select never lies or traps', () => {
  const res = queryCatalog(FIXTURES, { q: 'SiGe', center: 'MSFC', page: 99 });
  assert.equal(res.total, 0);
  const options = buildCenterSelectOptions(res.centers, 'MSFC');
  const msfc = options.find((o) => o.code === 'MSFC');
  assert.ok(msfc, 'MSFC must remain present as a selectable option');
  assert.equal(msfc.count, 0);
  assert.equal(msfc.label, 'Marshall Space Flight Center');
});

test('Critical #3: ensureNonEmptyCatalog throws on empty array so unstable_cache never caches upstream outage', () => {
  assert.throws(() => ensureNonEmptyCatalog([]), /0 patents/i);
  assert.equal(ensureNonEmptyCatalog(FIXTURES).length, 2);
});

test('Important #1: normalizeNasaImageUrl enforces technology.nasa.gov host and handles protocol-relative & uppercase HTTP', () => {
  assert.equal(normalizeNasaImageUrl('https://evil.example.com/t2media/tops/img/x.jpg'), undefined);
  assert.equal(
    normalizeNasaImageUrl('//technology.nasa.gov/t2media/tops/img/A/B C.jpg'),
    'https://technology.nasa.gov/t2media/tops/img/A/B%20C.jpg'
  );
  assert.equal(
    normalizeNasaImageUrl('HTTP://technology.nasa.gov/t2media/tops/img/A/b.jpg'),
    'https://technology.nasa.gov/t2media/tops/img/A/b.jpg'
  );
});

test('Important #2: parsePatentDetail ignores non-patent /t2media/ icons and related-section thumbnails, and detects soft 404 titles', () => {
  const html = `
    <h1>Novel Battery</h1>
    <img src="/t2media/icons/nasa-badge.png" />
    <div class="abstract body-text">Valid text.</div>
    <div class="related"><img src="https://technology.nasa.gov/t2media/tops/img/OTHER-1/thumb.jpg" /></div>
  `;
  const detail = parsePatentDetail(html, 'MFS-TOPS-75');
  assert.deepEqual(detail.images, []);
  assert.equal(isSoftNotFoundDetail(parsePatentDetail('<h1>Page not found</h1>', 'BAD-999')), true);
});

test('Important #3: US-prefixed and comma-formatted patent searches match #1, and bare "us" does not boost all patented items', () => {
  for (const q of ['US 10325724', 'US10325724', '10,325,724', 'US 10,325,724']) {
    const res = queryCatalog(FIXTURES, { q });
    assert.equal(res.total, 1, `Expected 1 result for "${q}"`);
    assert.equal(res.items[0].caseNumber, 'MFS-TOPS-75');
  }
  const bareUs = queryCatalog(FIXTURES, { q: 'us' });
  assert.equal(bareUs.total, 0);
});

test('Important #4: safeDecodeURIComponent returns null on malformed percent sequences instead of throwing URIError', () => {
  assert.equal(safeDecodeURIComponent('100%'), null);
  assert.equal(safeDecodeURIComponent('%E0%A4%A'), null);
  assert.equal(safeDecodeURIComponent('LAR-TOPS-260'), 'LAR-TOPS-260');
});

test('Important #5: clampIndex keeps image index in bounds when images shrink on error', () => {
  assert.equal(clampIndex(2, 2), 1);
  assert.equal(clampIndex(3, 0), 0);
  assert.equal(clampIndex(-1, 4), 0);
});

test('Important #6: interleavePatentBatches round-robins all 4 keyword batches and caps at 15', () => {
  const makeP = (id: string) => ({ ...FIXTURES[0], id, caseNumber: id });
  const b1 = Array.from({ length: 10 }, (_, i) => makeP(`K1-${i}`));
  const b2 = Array.from({ length: 10 }, (_, i) => makeP(`K2-${i}`));
  const b3 = Array.from({ length: 5 }, (_, i) => makeP(`K3-${i}`));
  const b4 = Array.from({ length: 5 }, (_, i) => makeP(`K4-${i}`));
  const merged = interleavePatentBatches([b1, b2, b3, b4], 15);
  assert.equal(merged.length, 15);
  assert.ok(merged.some((p) => p.caseNumber.startsWith('K3-')));
  assert.ok(merged.some((p) => p.caseNumber.startsWith('K4-')));
});

test('Important #7: mergePatentDetail detects FAA partner agency from /faa_tops/ images when catalogMatch is null', () => {
  const merged = mergePatentDetail(
    'US8604965B2',
    {
      id: 'US8604965B2',
      caseNumber: 'US8604965B2',
      title: 'Virtual Aircraft Target Generator',
      fullDescription: 'FAA avionics tool.',
      benefits: [],
      applications: [],
      images: ['https://technology.nasa.gov/t2media/faa_tops/img/US8604965B2/img1.jpg'],
      videos: [],
      patentNumbers: ['8604965'],
      relatedTechnologies: [],
    },
    null
  );
  assert.ok(merged);
  assert.equal(merged.isNasaCenter, false);
  assert.equal(merged.center, 'FAA');
  assert.equal(merged.centerLabel, 'FAA (Partner Agency)');
});

test('Visual QA #1: decodeHtmlEntities unwraps double-encoded NASA&amp;#39s cleanly', () => {
  assert.equal(
    parsePatentDetail('<div class="abstract body-text">NASA&amp;#39s Langley Research Center</div>', 'LAR-TOPS-260').fullDescription,
    "NASA's Langley Research Center"
  );
});

test('Visual QA #4: semicolon-delimited NASA patent_number splits and deduplicates cleanly across cards and detail', () => {
  const multi = normalizeElasticResult({
    _id: 'MFS-TOPS-75',
    _source: {
      title: 'Novel, Solid-State Hybrid Ultracapacitor Battery',
      abstract: 'Solid-state ultracapacitor.',
      category: 'Power Generation and Storage',
      client_record_id: 'MFS-TOPS-75',
      center: 'MSFC',
      patent_number: '10,325,724; 9745481; 10573464; 10573465; 10453621',
    },
  })!;
  assert.equal(multi.patentNumber, '10325724');
  const merged = mergePatentDetail(
    'MFS-TOPS-75',
    {
      id: 'MFS-TOPS-75',
      caseNumber: 'MFS-TOPS-75',
      title: 'Novel, Solid-State Hybrid Ultracapacitor Battery',
      fullDescription: 'Full prose.',
      benefits: [],
      applications: [],
      images: [],
      videos: [],
      patentNumbers: ['10325724'],
      relatedTechnologies: [],
    },
    multi
  )!;
  assert.deepEqual(merged.patentNumbers, ['10325724', '9745481', '10573464', '10573465', '10453621']);
});
