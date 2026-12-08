/**
 * Citation-only previews for days the USCCB feed does not hold yet.
 *
 * The USCCB feed never carries future days, so these come from the MIT-licensed
 * catholic-readings-api (static JSON on GitHub Pages). It lists English citations
 * only: no text, no alleluia verse. The day's title and color come from the
 * liturgical calendar. The USCCB feed replaces the preview once the day is
 * published (04:30 US Eastern).
 */
import { liturgicalColor, liturgicalDayTitle, liturgicalSeason, type Season } from './liturgical-calendar.ts';
import type { ParsedReadings, Reading, ReadingLanguage, ReadingType } from './usccb-readings.ts';

const PREVIEW_BASE_URL = 'https://cpbjr.github.io/catholic-readings-api/readings';

interface PreviewDay {
  readings: Partial<Record<'firstReading' | 'psalm' | 'secondReading' | 'gospel', string>>;
}

const SLOTS: { key: keyof PreviewDay['readings']; type: ReadingType; en: string; es: string }[] = [
  { key: 'firstReading', type: 'first', en: 'First Reading', es: 'Primera Lectura' },
  { key: 'psalm', type: 'psalm', en: 'Responsorial Psalm', es: 'Salmo Responsorial' },
  { key: 'secondReading', type: 'second', en: 'Second Reading', es: 'Segunda Lectura' },
  { key: 'gospel', type: 'gospel', en: 'Gospel', es: 'Evangelio' },
];

const SEASON_NAMES: Record<Season, Record<ReadingLanguage, string>> = {
  advent: { en: 'Advent', es: 'Adviento' },
  christmas: { en: 'Christmas', es: 'Navidad' },
  lent: { en: 'Lent', es: 'Cuaresma' },
  triduum: { en: 'Easter Triduum', es: 'Triduo Pascual' },
  easter: { en: 'Easter', es: 'Pascua' },
  ordinary: { en: 'Ordinary Time', es: 'Tiempo Ordinario' },
};

/** Fetch the citation preview for a date; null when the source has no entry. */
export async function fetchReadingsPreview(
  isoDate: string,
  lang: ReadingLanguage
): Promise<ParsedReadings | null> {
  const [year, month, day] = isoDate.split('-');
  const response = await fetch(`${PREVIEW_BASE_URL}/${year}/${month}-${day}.json`);
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Readings preview returned ${response.status}`);
  }
  return buildReadingsPreview((await response.json()) as PreviewDay, isoDate, lang);
}

export function buildReadingsPreview(
  day: PreviewDay,
  isoDate: string,
  lang: ReadingLanguage
): ParsedReadings | null {
  const readings: Reading[] = [];
  for (const slot of SLOTS) {
    const citation = day.readings?.[slot.key]?.trim();
    if (!citation) continue;
    readings.push({
      citation: lang === 'es' ? toSpanishCitation(citation) : citation,
      label: slot[lang],
      content: '',
      type: slot.type,
    });
  }
  if (!readings.length) return null;

  return {
    readings,
    liturgicalColor: liturgicalColor(isoDate),
    season: liturgicalDayTitle(isoDate, lang) ?? SEASON_NAMES[liturgicalSeason(isoDate)][lang],
  };
}

// Book names as the USCCB Spanish lectionary prints them.
const SPANISH_BOOKS: Record<string, string> = {
  Genesis: 'Génesis', Exodus: 'Éxodo', Leviticus: 'Levítico', Numbers: 'Números',
  Deuteronomy: 'Deuteronomio', Joshua: 'Josué', Judges: 'Jueces', Ruth: 'Rut',
  '1 Samuel': '1 Samuel', '2 Samuel': '2 Samuel', '1 Kings': '1 Reyes', '2 Kings': '2 Reyes',
  '1 Chronicles': '1 Crónicas', '2 Chronicles': '2 Crónicas', Ezra: 'Esdras', Nehemiah: 'Nehemías',
  Tobit: 'Tobías', Judith: 'Judit', Esther: 'Ester', '1 Maccabees': '1 Macabeos',
  '2 Maccabees': '2 Macabeos', Job: 'Job', Psalm: 'Salmo', Psalms: 'Salmo', Proverbs: 'Proverbios',
  Ecclesiastes: 'Eclesiastés', 'Song of Songs': 'Cantar de los Cantares', Wisdom: 'Sabiduría',
  Sirach: 'Sirácide', Isaiah: 'Isaías', Jeremiah: 'Jeremías', Lamentations: 'Lamentaciones',
  Baruch: 'Baruc', Ezekiel: 'Ezequiel', Daniel: 'Daniel', Hosea: 'Oseas', Joel: 'Joel',
  Amos: 'Amós', Obadiah: 'Abdías', Jonah: 'Jonás', Micah: 'Miqueas', Nahum: 'Nahúm',
  Habakkuk: 'Habacuc', Zephaniah: 'Sofonías', Haggai: 'Ageo', Zechariah: 'Zacarías',
  Malachi: 'Malaquías', Matthew: 'Mateo', Mark: 'Marcos', Luke: 'Lucas', John: 'Juan',
  Acts: 'Hechos de los Apóstoles', 'Acts of the Apostles': 'Hechos de los Apóstoles',
  Romans: 'Romanos', '1 Corinthians': '1 Corintios', '2 Corinthians': '2 Corintios',
  Galatians: 'Gálatas', Ephesians: 'Efesios', Philippians: 'Filipenses', Colossians: 'Colosenses',
  '1 Thessalonians': '1 Tesalonicenses', '2 Thessalonians': '2 Tesalonicenses',
  '1 Timothy': '1 Timoteo', '2 Timothy': '2 Timoteo', Titus: 'Tito', Philemon: 'Filemón',
  Hebrews: 'Hebreos', James: 'Santiago', '1 Peter': '1 Pedro', '2 Peter': '2 Pedro',
  '1 John': '1 Juan', '2 John': '2 Juan', '3 John': '3 Juan', Jude: 'Judas', Revelation: 'Apocalipsis',
};

/** Hebrew psalm number (English lectionary) to the Greek numbering the Spanish lectionary uses. */
function toGreekPsalm(chapter: number, firstVerse: number): number {
  if (chapter <= 8 || chapter >= 148) return chapter;
  if (chapter <= 10) return 9;
  if (chapter <= 113) return chapter - 1;
  if (chapter <= 115) return 113;
  if (chapter === 116) return firstVerse <= 9 ? 114 : 115;
  if (chapter <= 146) return chapter - 1;
  return firstVerse <= 11 ? 146 : 147;
}

/** "Psalm 145:1 and 9, 10-11" → "Salmo 144, 1 y 9. 10-11" */
export function toSpanishCitation(citation: string): string {
  const match = citation.match(/^((?:[1-3]\s)?[A-Za-z][A-Za-z ]*?)\s+(\d[\s\S]*)$/);
  if (!match) return citation;

  const [, book, reference] = match;
  const spanishBook = SPANISH_BOOKS[book];
  if (!spanishBook) return citation;

  let spanishReference = reference;
  if (spanishBook === 'Salmo') {
    const [, chapter, verse] = reference.match(/^(\d+)(?::(\d+))?/) ?? [];
    spanishReference = reference.replace(/^\d+/, String(toGreekPsalm(Number(chapter), Number(verse ?? 1))));
  }

  spanishReference = spanishReference
    .replace(/,\s*/g, '. ')
    .replace(/\s+and\s+/g, ' y ')
    .replace(/:/g, ', ');

  return `${spanishBook} ${spanishReference}`;
}
