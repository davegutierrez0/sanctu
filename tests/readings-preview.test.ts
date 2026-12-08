import assert from 'node:assert/strict';
import test from 'node:test';

import { buildReadingsPreview, toSpanishCitation } from '../lib/readings-preview.ts';

test('writes Spanish citations the way the USCCB Spanish lectionary does', () => {
  // Expected values match USCCB lecturas.rss headings for the same days.
  assert.equal(toSpanishCitation('Isaiah 40:1-5, 9-11'), 'Isaías 40, 1-5. 9-11');
  assert.equal(toSpanishCitation('2 Peter 3:8-14'), '2 Pedro 3, 8-14');
  assert.equal(toSpanishCitation('Isaiah 63:16b-17, 19b; 64:2-7'), 'Isaías 63, 16b-17. 19b; 64, 2-7');
  assert.equal(toSpanishCitation('Psalm 145:1 and 9, 10-11, 12-13ab'), 'Salmo 144, 1 y 9. 10-11. 12-13ab');
});

test('renumbers psalms to the Greek numbering, including split psalms', () => {
  assert.equal(toSpanishCitation('Psalm 23:1-3a'), 'Salmo 22, 1-3a');
  assert.equal(toSpanishCitation('Psalm 8:4-5'), 'Salmo 8, 4-5');
  assert.equal(toSpanishCitation('Psalm 116:12-13, 15-16'), 'Salmo 115, 12-13. 15-16');
  assert.equal(toSpanishCitation('Psalm 116:1-2, 3-4'), 'Salmo 114, 1-2. 3-4');
  assert.equal(toSpanishCitation('Psalm 147:12-13, 14-15'), 'Salmo 147, 12-13. 14-15');
  assert.equal(toSpanishCitation('Psalm 147:1-2, 3-4'), 'Salmo 146, 1-2. 3-4');
});

test('keeps a canticle used as the psalm and unknown books unchanged in form', () => {
  assert.equal(toSpanishCitation('Luke 1:46-48, 49-50, 53-54'), 'Lucas 1, 46-48. 49-50. 53-54');
  assert.equal(toSpanishCitation('Baruk 5:1-9'), 'Baruk 5:1-9');
});

test('builds a citation-only preview with labels, season and color for the day', () => {
  const day = {
    readings: {
      firstReading: 'Isaiah 61:1-2a, 10-11',
      psalm: 'Luke 1:46-48, 49-50, 53-54',
      secondReading: '1 Thessalonians 5:16-24',
      gospel: 'John 1:6-8, 19-28',
    },
  };

  const es = buildReadingsPreview(day, '2026-12-13', 'es');
  assert.deepEqual(es?.readings.map(({ label, citation, type, content }) => [label, citation, type, content]), [
    ['Primera Lectura', 'Isaías 61, 1-2a. 10-11', 'first', ''],
    ['Salmo Responsorial', 'Lucas 1, 46-48. 49-50. 53-54', 'psalm', ''],
    ['Segunda Lectura', '1 Tesalonicenses 5, 16-24', 'second', ''],
    ['Evangelio', 'Juan 1, 6-8. 19-28', 'gospel', ''],
  ]);
  assert.equal(es?.season, 'Tercer Domingo de Adviento');
  assert.equal(es?.liturgicalColor, 'rose'); // Gaudete Sunday

  assert.equal(buildReadingsPreview(day, '2026-12-13', 'en')?.readings[3].label, 'Gospel');
  assert.equal(buildReadingsPreview({ readings: {} }, '2026-12-13', 'en'), null);
});
