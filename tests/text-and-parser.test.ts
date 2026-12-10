import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeHtmlEntities, cleanBulletItem, makeExcerpt, normalizeNasaImageUrl } from '../src/lib/utils/text.ts';
import { resolveCategory, resolveCenter, CATEGORIES } from '../src/lib/utils/categories.ts';
import { parsePatentDetail } from '../src/lib/utils/html-parser.ts';

test('decodeHtmlEntities handles unterminated apostrophes, numeric dashes, hex, and named entities', () => {
  assert.equal(
    decodeHtmlEntities('NASA&#39s Langley Research Center &#8212; &quot;SiGe&quot; &amp; &#x27;test&#x27;'),
    `NASA's Langley Research Center — "SiGe" & 'test'`
  );
});

test('cleanBulletItem strips concatenated NASA lead-in prose prefixes', () => {
  assert.equal(
    cleanBulletItem('This technology has several potential applications including: Semiconductor manufacturing'),
    'Semiconductor manufacturing'
  );
  assert.equal(cleanBulletItem('Benefits include: Faster throughput'), 'Faster throughput');
});

test('makeExcerpt produces concise plain text within limit without cutting mid-entity', () => {
  const excerpt = makeExcerpt('<p>NASA&#39s team built a ' + 'very '.repeat(60) + 'fast device.</p>', 160);
  assert.ok(excerpt.startsWith("NASA's team built"));
  assert.ok(excerpt.length <= 165);
  assert.ok(excerpt.endsWith('…'));
});

test('normalizeNasaImageUrl encodes spaces once and resolves relative t2media URLs', () => {
  assert.equal(
    normalizeNasaImageUrl('https://technology.nasa.gov/t2media/tops/img/LAR-TOPS-260/LAR 18573_front.jpg'),
    'https://technology.nasa.gov/t2media/tops/img/LAR-TOPS-260/LAR%2018573_front.jpg'
  );
  assert.equal(
    normalizeNasaImageUrl('https://technology.nasa.gov/t2media/tops/img/LAR-TOPS-260/LAR%2018573_front.jpg'),
    'https://technology.nasa.gov/t2media/tops/img/LAR-TOPS-260/LAR%2018573_front.jpg'
  );
  assert.equal(
    normalizeNasaImageUrl('/t2media/faa_tops/img/US8604965B2/img1.jpg'),
    'https://technology.nasa.gov/t2media/faa_tops/img/US8604965B2/img1.jpg'
  );
});

test('resolveCategory unifies NASA aliases and keeps apiSlugs unencoded', () => {
  assert.deepEqual(resolveCategory('AEROSPACE'), { key: 'aeronautics', label: 'Aeronautics' });
  assert.deepEqual(resolveCategory('HEALTH MEDICINE AND BIOTECHNOLOGY'), { key: 'health', label: 'Health & Biotech' });
  assert.deepEqual(resolveCategory('Materials and Coatings'), { key: 'materials', label: 'Materials & Coatings' });
  for (const cat of CATEGORIES) {
    if (cat.apiSlug) assert.ok(!cat.apiSlug.includes('%20'), `apiSlug ${cat.apiSlug} must not be pre-encoded`);
  }
});

test('resolveCenter flags NASA centers vs FAA partner agency accurately', () => {
  assert.deepEqual(resolveCenter('LARC'), { code: 'LaRC', label: 'Langley Research Center', isNasaCenter: true });
  assert.deepEqual(resolveCenter('MSFC'), { code: 'MSFC', label: 'Marshall Space Flight Center', isNasaCenter: true });
  assert.deepEqual(resolveCenter('faa'), { code: 'FAA', label: 'FAA (Partner Agency)', isNasaCenter: false });
});

test('parsePatentDetail extracts relative images, faa_tops images, decoded prose, and cleaned bullets', () => {
  const html = `
    <h1>Single Crystal SiGe/Sapphire Epitaxy</h1>
    <div class="abstract body-text">NASA&#39s Langley team&#8212;faster growth.</div>
    <div class="tech_desc body-text">Low thermal load.</div>
    <div class="benefits"><ul><li>Benefits include: Faster throughput</li></ul></div><hr/>
    <div class="applications"><ul><li>This technology has several potential applications including: Semiconductor manufacturing</li></ul></div><hr/>
    <img src="/t2media/tops/img/LAR-TOPS-260/LAR 18573_front.jpg" />
    <img src="https://technology.nasa.gov/t2media/faa_tops/img/US8604965B2/img1.jpg" />
    <a href="https://patents.google.com">10,651,034</a>
  `;
  const detail = parsePatentDetail(html, 'LAR-TOPS-260');
  assert.equal(detail.fullDescription, "NASA's Langley team—faster growth.\n\nLow thermal load.");
  assert.deepEqual(detail.benefits, ['Faster throughput']);
  assert.deepEqual(detail.applications, ['Semiconductor manufacturing']);
  assert.deepEqual(detail.images, [
    'https://technology.nasa.gov/t2media/tops/img/LAR-TOPS-260/LAR%2018573_front.jpg',
    'https://technology.nasa.gov/t2media/faa_tops/img/US8604965B2/img1.jpg',
  ]);
  assert.deepEqual(detail.patentNumbers, ['10651034']);
});
