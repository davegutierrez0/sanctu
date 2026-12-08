import assert from 'node:assert/strict';
import test from 'node:test';

import { liturgicalColor, liturgicalDayTitle } from '../lib/liturgical-calendar.ts';

test('titles match the USCCB feed for the same days', () => {
  // From readings.rss / lecturas.rss, December 2026.
  assert.equal(liturgicalDayTitle('2026-12-07', 'en'), 'Memorial of Saint Ambrose, Bishop and Doctor of the Church');
  assert.equal(liturgicalDayTitle('2026-12-07', 'es'), 'Memoria de San Ambrosio, obispo y doctor de la Iglesia');
  assert.equal(liturgicalDayTitle('2026-12-06', 'en'), 'Second Sunday of Advent');
  assert.equal(liturgicalDayTitle('2026-12-06', 'es'), 'Segundo Domingo de Adviento');
  assert.equal(liturgicalDayTitle('2026-12-04', 'en'), null); // Friday of the First Week of Advent
});

test('colors follow the celebration, then the season', () => {
  const cases: [string, string, string][] = [
    ['2026-12-07', 'white', 'obligatory memorial on an Advent weekday before Dec 17'],
    ['2026-12-08', 'white', 'Immaculate Conception'],
    ['2026-12-12', 'white', 'Our Lady of Guadalupe'],
    ['2026-12-13', 'rose', 'Gaudete Sunday outranks Saint Lucy'],
    ['2026-12-18', 'violet', 'late Advent weekday'],
    ['2026-11-30', 'red', 'Saint Andrew, Apostle'],
    ['2026-11-28', 'green', 'Ordinary Time weekday'],
    ['2026-11-22', 'white', 'Christ the King'],
    ['2026-03-07', 'violet', 'memorial in Lent is only a commemoration'],
    ['2027-01-24', 'green', 'a memorial on an Ordinary Time Sunday is omitted'],
    ['2027-01-08', 'white', 'Christmas season after Epiphany'],
    ['2027-02-10', 'violet', 'Ash Wednesday'],
    ['2027-03-07', 'rose', 'Laetare Sunday'],
    ['2027-03-14', 'violet', 'Fifth Sunday of Lent'],
    ['2027-03-26', 'red', 'Good Friday'],
    ['2027-04-13', 'white', 'Easter weekday'],
    ['2027-05-16', 'red', 'Pentecost'],
    ['2027-05-30', 'white', 'Corpus Christi on Sunday (US)'],
    ['2025-06-29', 'red', 'Peter and Paul replaces an Ordinary Time Sunday'],
    ['2028-08-06', 'white', 'Transfiguration replaces an Ordinary Time Sunday'],
  ];
  for (const [date, color, why] of cases) {
    assert.equal(liturgicalColor(date), color, `${date}: ${why}`);
  }
});

test('transfers solemnities the way the US calendar does', () => {
  // 2024: Dec 8 was the Second Sunday of Advent; the Immaculate Conception moved to Monday.
  assert.equal(liturgicalDayTitle('2024-12-08', 'en'), 'Second Sunday of Advent');
  assert.equal(liturgicalDayTitle('2024-12-09', 'en'), 'Solemnity of the Immaculate Conception of the Blessed Virgin Mary');
  // 2024: Mar 25 was Monday of Holy Week; the Annunciation moved to Monday, April 8.
  assert.equal(liturgicalDayTitle('2024-03-25', 'en'), 'Monday of Holy Week');
  assert.equal(liturgicalDayTitle('2024-04-08', 'en'), 'Solemnity of the Annunciation of the Lord');
  // 2028: Mar 19 is the Third Sunday of Lent; Saint Joseph moves to Monday.
  assert.equal(liturgicalDayTitle('2028-03-19', 'en'), 'Third Sunday of Lent');
  assert.equal(liturgicalDayTitle('2028-03-20', 'en'), 'Solemnity of Saint Joseph, Spouse of the Blessed Virgin Mary');
  // 2022: Christmas was a Sunday, so the Holy Family was Friday, Dec 30.
  assert.equal(liturgicalDayTitle('2022-12-30', 'en'), 'The Holy Family of Jesus, Mary and Joseph');
});
