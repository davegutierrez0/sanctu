/**
 * USCCB daily Mass readings, read from USCCB's official RSS feeds.
 *
 * bible.usccb.org serves a proof-of-work bot challenge ("Obolus", HTTP 403) on
 * its readings pages, so server-side page scraping fails. The RSS feeds are not
 * challenged. Each feed holds today's readings (published 04:30 US Eastern) and
 * the nine days before; it never holds future days.
 */

export type ReadingLanguage = 'en' | 'es';
export type ReadingType = 'first' | 'psalm' | 'second' | 'gospel' | 'alleluia';

export interface Reading {
  citation: string;
  label: string;
  content: string;
  type: ReadingType;
}

export interface ParsedReadings {
  readings: Reading[];
  liturgicalColor: string;
  season: string;
}

export const USCCB_FEED_URLS: Record<ReadingLanguage, string> = {
  en: 'https://bible.usccb.org/readings.rss',
  es: 'https://bible.usccb.org/lecturas.rss',
};

const FEED_DAYS = 10;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Today's date (YYYY-MM-DD) in the time zone USCCB publishes in. */
export function usccbToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/** True when the feed can contain `isoDate`: today or one of the nine days before. */
export function isWithinFeedWindow(isoDate: string, todayIso: string): boolean {
  const daysBack = (Date.parse(todayIso) - Date.parse(isoDate)) / DAY_MS;
  return daysBack >= 0 && daysBack < FEED_DAYS;
}

/** Fetch one language's feed and return its readings keyed by YYYY-MM-DD. */
export async function fetchUSCCBFeed(lang: ReadingLanguage): Promise<Map<string, ParsedReadings>> {
  const response = await fetch(USCCB_FEED_URLS[lang], {
    headers: {
      'User-Agent': 'SanctuApp/1.0 (Catholic Prayer App; polite-caching)',
    },
  });

  if (!response.ok) {
    throw new Error(`USCCB feed returned ${response.status}`);
  }

  const byDate = parseUSCCBFeed(await response.text(), lang);
  if (!byDate.size) {
    throw new Error('Parsed zero days from USCCB feed');
  }
  return byDate;
}

export function parseUSCCBFeed(xml: string, lang: ReadingLanguage): Map<string, ParsedReadings> {
  const byDate = new Map<string, ParsedReadings>();

  for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)) {
    // Item links end in MMDDYY.cfm, the same date key the reading pages use.
    const dateMatch = item.match(/<link>[^<]*\/(\d{2})(\d{2})(\d{2})[^/<]*\.cfm\s*<\/link>/i);
    if (!dateMatch) continue;

    const [, month, day, year] = dateMatch;
    const isoDate = `20${year}-${month}-${day}`;
    if (byDate.has(isoDate)) continue;

    const title = decodeXML(item.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? '').trim();
    const description = decodeXML(item.match(/<description>([\s\S]*?)<\/description>/i)?.[1] ?? '');
    const readings = parseReadings(description, lang);
    if (!readings.length) continue;

    byDate.set(isoDate, {
      readings,
      liturgicalColor: determineLiturgicalColor(title, lang),
      season: title || (lang === 'es' ? 'Tiempo Ordinario' : 'Ordinary Time'),
    });
  }

  return byDate;
}

function decodeXML(value: string): string {
  const cdata = value.match(/^\s*<!\[CDATA\[([\s\S]*)\]\]>\s*$/);
  if (cdata) return cdata[1];

  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&amp;/g, '&');
}

function parseReadings(description: string, lang: ReadingLanguage): Reading[] {
  // Drop the " - - -" separator and the copyright notice after the last section.
  const body = description.replace(/<\/div>\s*-\s*-\s*-[\s\S]*$/i, '</div>');
  const readings: Reading[] = [];

  for (const [, heading, section] of body.matchAll(/<h4[^>]*>([\s\S]*?)<\/h4>([\s\S]*?)(?=<h4|$)/gi)) {
    const content = cleanHTML(section);
    if (!content) continue;

    const { rawLabel, citation } = splitHeading(heading);
    const label = normalizeLabel(rawLabel, lang);

    readings.push({
      citation: citation || label,
      label,
      content,
      type: mapLabelToType(rawLabel, lang),
    });
  }

  return readings;
}

// Spanish headings put the citation in plain text after the label, without a link.
const HEADING_LABEL =
  /^(primera lectura|segunda lectura|tercera lectura|salmo responsorial|aclamaci[oó]n antes del evangelio|aleluya|evangelio|secuencia|reading\s+\S+|responsorial psalm|alleluia|gospel|sequence)\b\s*(.*)$/i;

function splitHeading(heading: string): { rawLabel: string; citation: string } {
  const link = heading.match(/<a[^>]*>([\s\S]*?)<\/a>/i);
  if (link) {
    return {
      rawLabel: cleanHTML(heading.slice(0, link.index)),
      citation: cleanHTML(link[1]),
    };
  }

  const text = cleanHTML(heading);
  const known = text.match(HEADING_LABEL);
  return known ? { rawLabel: known[1], citation: known[2].trim() } : { rawLabel: text, citation: '' };
}

function determineLiturgicalColor(title: string, lang: ReadingLanguage): string {
  const lower = title.toLowerCase();

  // White: Christmas, Easter, feasts of Mary, etc.
  const whiteKeywords = lang === 'es'
    ? ['navidad', 'pascua', 'maría', 'inmaculada', 'asunción', 'natividad', 'epifanía', 'ascensión', 'corpus christi', 'sagrado corazón']
    : ['christmas', 'easter', 'mary', 'immaculate', 'assumption', 'nativity', 'epiphany', 'ascension', 'corpus christi', 'sacred heart'];

  if (whiteKeywords.some(kw => lower.includes(kw))) {
    return 'white';
  }

  // Red: Pentecost, Palm Sunday, martyrs
  const redKeywords = lang === 'es'
    ? ['pentecostés', 'domingo de ramos', 'viernes santo', 'pasión', 'mártir']
    : ['pentecost', 'palm sunday', 'good friday', 'passion', 'martyr'];

  if (redKeywords.some(kw => lower.includes(kw))) {
    return 'red';
  }

  // Violet: Advent, Lent
  const violetKeywords = lang === 'es'
    ? ['adviento', 'cuaresma']
    : ['advent', 'lent'];

  if (violetKeywords.some(kw => lower.includes(kw))) {
    return 'violet';
  }

  // Rose: Gaudete, Laetare
  if (lower.includes('gaudete') || lower.includes('laetare')) {
    return 'rose';
  }

  return 'green';
}

function cleanHTML(str: string): string {
  const withBreaks = str
    .replace(/<\s*br\s*\/?>\s*<\s*br\s*\/?>/gi, '\n\n') // double <br><br> → paragraph break
    .replace(/<\s*br\s*\/?>/gi, ' ') // single <br> → newline (will be flattened to space)
    .replace(/<\/p\s*>/gi, '\n') // </p> → single newline (not paragraph break)
    .replace(/<\/div\s*>/gi, '\n')
    .replace(/<\/h\d\s*>/gi, '\n');

  return withBreaks
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&lsquo;|&rsquo;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// Matches "Reading 2" and "Reading II" (USCCB uses both), but not "Reading I".
const SECOND_READING = /\b(lectura|reading)\s+(2|ii)\b/;
const FIRST_READING = /\b(lectura|reading)\s+(1|i)\b/;

function normalizeLabel(label: string, lang: ReadingLanguage): string {
  const lower = label.toLowerCase();

  if (lang === 'es') {
    if (lower.includes('salmo')) return 'Salmo Responsorial';
    if (lower.includes('aleluya') || lower.includes('aclamacion') || lower.includes('aclamación')) {
      return 'Aleluya';
    }
    if (lower.includes('evangelio')) return 'Evangelio';
    if (lower.includes('segunda') || SECOND_READING.test(lower)) return 'Segunda Lectura';
    if (lower.includes('primera') || FIRST_READING.test(lower)) return 'Primera Lectura';
    return label.trim() || 'Lectura';
  }

  // English
  if (lower.includes('psalm')) return 'Responsorial Psalm';
  if (lower.includes('gospel')) return 'Gospel';
  if (lower.includes('alleluia')) return 'Alleluia';
  if (lower.includes('second') || SECOND_READING.test(lower)) return 'Second Reading';
  if (FIRST_READING.test(lower)) return 'First Reading';
  return label.trim() || 'Reading';
}

function mapLabelToType(label: string, lang: ReadingLanguage): ReadingType {
  const lower = label.toLowerCase();

  if (lang === 'es') {
    if (lower.includes('salmo')) return 'psalm';
    if (lower.includes('aleluya') || lower.includes('aclamacion') || lower.includes('aclamación')) {
      return 'alleluia';
    }
    if (lower.includes('evangelio')) return 'gospel';
    if (lower.includes('segunda') || SECOND_READING.test(lower)) return 'second';
    return 'first';
  }

  // English
  if (lower.includes('psalm')) return 'psalm';
  if (lower.includes('gospel')) return 'gospel';
  if (lower.includes('alleluia')) return 'alleluia';
  if (lower.includes('second') || SECOND_READING.test(lower)) return 'second';
  return 'first';
}
