import test from 'node:test';
import assert from 'node:assert/strict';
import { exportSavedPatentsCsv } from '../src/lib/utils/csv.ts';

test('exportSavedPatentsCsv formats headers, escapes quotes/commas, and emits NASA T2 URL', () => {
  const csv = exportSavedPatentsCsv([
    {
      id: 'MFS-TOPS-75',
      caseNumber: 'MFS-TOPS-75',
      title: 'Novel, "Solid-State" Hybrid Ultracapacitor',
      description: 'desc',
      category: 'Power & Storage',
      center: 'MSFC',
      patentNumber: '10325724',
    },
  ]);
  const lines = csv.trim().split('\n');
  assert.equal(lines[0], 'Case Number,Title,Category,Center,US Patent,NASA T2 URL');
  assert.equal(
    lines[1],
    'MFS-TOPS-75,"Novel, ""Solid-State"" Hybrid Ultracapacitor",Power & Storage,MSFC,10325724,https://technology.nasa.gov/patent/MFS-TOPS-75'
  );
});
