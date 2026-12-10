import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeElasticResult, queryCatalog, mergePatentDetail } from '../src/lib/server/catalog-query.ts';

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
      img1: 'https://technology.nasa.gov/t2media/tops/img/MFS-TOPS-75/Front_MFS-3115_HybridUltracap_1388x1050.jpg',
    },
  })!,
  normalizeElasticResult({
    _id: 'LAR-TOPS-260',
    _source: {
      title: 'Single Crystal SiGe/Sapphire Epitaxy',
      abstract: 'NASA&#39s Langley wafer growth process.',
      category: 'Materials and Coatings',
      client_record_id: 'LAR-TOPS-260',
      center: 'LARC',
      patent_number: '10651034',
      trl: 'TRL 6',
      img1: 'https://technology.nasa.gov/t2media/tops/img/LAR-TOPS-260/LAR 18573_front.jpg',
    },
  })!,
  normalizeElasticResult({
    _id: 'US8604965B2',
    _source: {
      title: 'Virtual Aircraft Target Generator for ADS-B Testing',
      abstract: 'Developed by the FAA for avionics testing.',
      category: 'AEROSPACE',
      client_record_id: 'US8604965B2',
      center: 'faa',
      patent_number: '8604965',
      img1: '/t2media/faa_tops/img/US8604965B2/img1.jpg',
    },
  })!,
];

test('exact case number search ranks #1 regardless of casing', () => {
  const res = queryCatalog(FIXTURES, { q: 'mfs-tops-75' });
  assert.equal(res.total, 1);
  assert.equal(res.items[0].caseNumber, 'MFS-TOPS-75');
});

test('cross-faceted categoryCounts and centers update cleanly and clamp out-of-range page', () => {
  const res = queryCatalog(FIXTURES, { category: 'materials', page: 99, pageSize: 24 });
  assert.equal(res.page, 1);
  assert.equal(res.totalPages, 1);
  assert.equal(res.total, 1);
  assert.equal(res.categoryCounts.all, 3);
  assert.equal(res.categoryCounts.materials, 1);
  assert.equal(res.categoryCounts.power, 1);
  assert.deepEqual(res.centers.map((c) => [c.code, c.count]), [['LaRC', 1]]);
});

test('sort by trl orders highest numeric TRL first and FAA record sets isNasaCenter false', () => {
  const res = queryCatalog(FIXTURES, { sort: 'trl' });
  assert.equal(res.items[0].caseNumber, 'LAR-TOPS-260');
  assert.equal(res.items[1].caseNumber, 'MFS-TOPS-75');
  const faa = FIXTURES.find((p) => p.caseNumber === 'US8604965B2')!;
  assert.equal(faa.isNasaCenter, false);
});

test('mergePatentDetail falls back to catalog img1 and metadata when detail lacks images, and returns null when both missing', () => {
  const merged = mergePatentDetail(
    'MFS-TOPS-75',
    {
      id: 'MFS-TOPS-75',
      caseNumber: 'MFS-TOPS-75',
      title: 'Novel, Solid-State Hybrid Ultracapacitor Battery',
      fullDescription: 'Full prose.',
      benefits: ['Safe'],
      applications: ['EVs'],
      images: [],
      videos: [],
      patentNumbers: ['10325724'],
      relatedTechnologies: [],
    },
    FIXTURES[0]
  );
  assert.ok(merged);
  assert.equal(merged.images.length, 1);
  assert.equal(merged.center, 'MSFC');
  assert.equal(merged.categoryKey, 'power');
  assert.equal(merged.isNasaCenter, true);
  assert.equal(mergePatentDetail('INVALID-TEST-999', null, null), null);
});
