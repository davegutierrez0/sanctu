import assert from 'node:assert/strict';
import test from 'node:test';

import { isWithinFeedWindow, parseUSCCBFeed, usccbToday } from '../lib/usccb-readings.ts';

// Item markup mirrors bible.usccb.org/readings.rss and /lecturas.rss (December 2026),
// with the scripture text shortened.
const xmlEscape = (html: string) =>
  html.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const footer = '\n\n - - -<br>\n\t<p>Lectionary for Mass for Use in the Dioceses of the United States. All rights reserved.</p>\n';

function feed(items: { title: string; link: string; description: string }[]): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>USCCB Daily Readings</title>
<copyright>Lectionary for Mass, Copyright &#169; 2001 Confraternity of Christian Doctrine. All rights reserved.</copyright>
${items
  .map(
    (item) => `<item>
  <title>${xmlEscape(item.title)}</title>
  <link>${item.link}</link>
  <description>\n\n\n\n          ${xmlEscape(item.description)}</description>
  <pubDate>Sun, 06 Dec 2026 04:30:00 EST</pubDate>
</item>`
  )
  .join('\n')}
</channel></rss>`;
}

const englishSunday = feed([
  {
    title: 'Second Sunday of Advent',
    link: 'https://bible.usccb.org/bible/readings/120626.cfm',
    description: [
      '<h4>Reading 1  <a href="https://bible.usccb.org/bible/isaiah/40?1 ">Isaiah 40:1-5, 9-11</a></h4> \n<div class="poetry"> \n  <p>Comfort, give comfort to my people,<br>says your God.</p>\n</div>\n',
      '<h4>Responsorial Psalm  <a href="https://bible.usccb.org/bible/psalms/85?9 ">Psalm 85:9-10-11-12, 13-14 </a></h4> \n<div class="poetry"> \n  <p>R. (8) Lord, let us see your kindness.</p>\n</div>\n',
      '<h4>Reading II  <a href="https://bible.usccb.org/bible/2peter/3?8 ">2 Peter 3:8-14 </a></h4> \n<div class="poetry"> \n  <p>Do not ignore this one fact, beloved.</p>\n</div>\n',
      '<h4>Alleluia  </h4> \n<div class="poetry"> \n  <p>R. Alleluia, alleluia.<br>Prepare the way of the Lord.</p>\n</div>\n',
      '<h4>Gospel  <a href="https://bible.usccb.org/bible/mark/1?1 ">Mark 1:1-8</a></h4> \n<div class="poetry"> \n  <p>The beginning of the gospel of Jesus Christ.&nbsp;</p>\n</div>',
      footer,
    ].join(''),
  },
]);

const spanishFeed = feed([
  {
    title: 'Memoria de San Ambrosio, obispo y doctor de la Iglesia',
    link: 'https://bible.usccb.org/es/bible/lecturas/120726.cfm',
    description: [
      '<ul class="nested"><li>Readings for the <a href="https://bible.usccb.org/es/bible/lecturas/1207-memoria.cfm" class="item" hreflang="es">Memoria de San Ambrosio</a></li></ul>\n',
      '<h4>Primera lectura Isaías 35, 1-10</h4> \n<div class="poetry"> \n  <p>Esto dice el Señor.</p>\n</div>\n',
      '<h4>Salmo Responsorial Salmo 84, 9ab-10. 11-12. 13-14</h4> \n<div class="poetry"> \n  <p>R. Ven, Señor, a salvarnos.</p>\n</div>\n',
      '<h4>Aclamación antes del Evangelio  </h4> \n<div class="poetry"> \n  <p>R. Aleluya, aleluya.</p>\n</div>\n',
      '<h4>Evangelio Lucas 5, 17-26</h4> \n<div class="poetry"> \n  <p>Un día Jesús estaba enseñando.</p>\n</div>',
      footer,
    ].join(''),
  },
  {
    title: 'Segundo Domingo de Adviento',
    link: 'https://bible.usccb.org/es/bible/lecturas/120626.cfm',
    description: '<h4>Primera lectura Isaías 40, 1-5. 9-11</h4> \n<div class="poetry"><p>Consuelen a mi pueblo.</p></div>' + footer,
  },
]);

test('reads every section of the English feed, not just the psalm', () => {
  const day = parseUSCCBFeed(englishSunday, 'en').get('2026-12-06');
  assert.ok(day, 'missing 2026-12-06');

  assert.deepEqual(
    day.readings.map(({ label, citation, type }) => ({ label, citation, type })),
    [
      { label: 'First Reading', citation: 'Isaiah 40:1-5, 9-11', type: 'first' },
      { label: 'Responsorial Psalm', citation: 'Psalm 85:9-10-11-12, 13-14', type: 'psalm' },
      { label: 'Second Reading', citation: '2 Peter 3:8-14', type: 'second' },
      { label: 'Alleluia', citation: 'Alleluia', type: 'alleluia' },
      { label: 'Gospel', citation: 'Mark 1:1-8', type: 'gospel' },
    ]
  );
  assert.equal(day.season, 'Second Sunday of Advent');
  assert.equal(day.liturgicalColor, 'violet');
});

test('leaves the copyright footer out of the Gospel text', () => {
  const gospel = parseUSCCBFeed(englishSunday, 'en').get('2026-12-06')?.readings.at(-1);
  assert.equal(gospel?.content, 'The beginning of the gospel of Jesus Christ.');
});

test('keeps the notice out of the Gospel on optional-memorial days', () => {
  // USCCB adds a "Readings for the Optional Memorial" link list after the Gospel (Dec 10, 2026).
  const xml = feed([
    {
      title: 'Thursday of the Second Week of Advent',
      link: 'https://bible.usccb.org/bible/readings/121026.cfm',
      description:
        '<h4>Gospel  <a href="https://bible.usccb.org/bible/matthew/11?11 ">Matthew 11:11-15</a></h4> \n<div class="poetry"><p>Jesus said to the crowds.</p>\n</div>\n' +
        '<ul class="nested"><li>Readings for the <a href="https://bible.usccb.org/bible/readings/1210-memorial-our-lady-of-loreto.cfm" class="item" hreflang="en">Optional Memorial of Our Lady of Loreto</a></li></ul>\n' +
        footer,
    },
  ]);
  assert.equal(parseUSCCBFeed(xml, 'en').get('2026-12-10')?.readings[0].content, 'Jesus said to the crowds.');
});

test('runs sense lines together as the app has always shown them, and carries the acknowledgment', () => {
  const day = parseUSCCBFeed(englishSunday, 'en').get('2026-12-06');
  assert.equal(day?.readings[0].content, 'Comfort, give comfort to my people, says your God.');
  assert.equal(day?.copyright, 'Lectionary for Mass, Copyright © 2001 Confraternity of Christian Doctrine. All rights reserved.');
});

test('splits Spanish headings into label and citation and keys each item by its date', () => {
  const days = parseUSCCBFeed(spanishFeed, 'es');
  assert.deepEqual([...days.keys()], ['2026-12-07', '2026-12-06']);

  assert.deepEqual(
    days.get('2026-12-07')?.readings.map(({ label, citation, type }) => ({ label, citation, type })),
    [
      { label: 'Primera Lectura', citation: 'Isaías 35, 1-10', type: 'first' },
      { label: 'Salmo Responsorial', citation: 'Salmo 84, 9ab-10. 11-12. 13-14', type: 'psalm' },
      { label: 'Aleluya', citation: 'Aleluya', type: 'alleluia' },
      { label: 'Evangelio', citation: 'Lucas 5, 17-26', type: 'gospel' },
    ]
  );
});

test('treats a bot-challenge page as an empty feed', () => {
  const challenge = '<!DOCTYPE html><html><body><p>Checking connection...</p><script>var PROOF_COOKIE_NAME = "X_Obolus_Proof";</script></body></html>';
  assert.equal(parseUSCCBFeed(challenge, 'en').size, 0);
});

test('feed window covers today and the nine days before, in US Eastern time', () => {
  assert.equal(isWithinFeedWindow('2026-12-07', '2026-12-07'), true);
  assert.equal(isWithinFeedWindow('2026-11-28', '2026-12-07'), true);
  assert.equal(isWithinFeedWindow('2026-11-27', '2026-12-07'), false);
  assert.equal(isWithinFeedWindow('2026-12-08', '2026-12-07'), false);

  // 03:00 UTC on Dec 8 is still Dec 7 in New York.
  assert.equal(usccbToday(new Date('2026-12-08T03:00:00Z')), '2026-12-07');
});
