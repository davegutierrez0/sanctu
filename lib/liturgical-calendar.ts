/**
 * General Roman Calendar as observed in the United States: seasons, the Easter
 * cycle, US transfers (Epiphany, Ascension and Corpus Christi on Sunday), fixed
 * solemnities, feasts and obligatory memorials, and their precedence. Optional
 * memorials are left out: they do not change the day's color.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

export type Season = 'advent' | 'christmas' | 'lent' | 'triduum' | 'easter' | 'ordinary';
export type LiturgicalColor = 'white' | 'red' | 'violet' | 'rose' | 'green';
type Rank = 'principal' | 'solemnity' | 'lordFeast' | 'feast' | 'memorial';

interface Celebration {
  rank: Rank;
  color: LiturgicalColor;
  en: string;
  es: string;
}

const day = (rank: Rank, en: string, es: string, color: LiturgicalColor = 'white'): Celebration => ({ rank, color, en, es });
const solemnity = (en: string, es: string, color: LiturgicalColor = 'white') =>
  day('solemnity', `Solemnity of ${en}`, `Solemnidad de ${es}`, color);
const lordFeast = (en: string, es: string, color: LiturgicalColor = 'white') =>
  day('lordFeast', `Feast of ${en}`, `Fiesta de ${es}`, color);
const feast = (en: string, es: string, color: LiturgicalColor = 'white') =>
  day('feast', `Feast of ${en}`, `Fiesta de ${es}`, color);
const memorial = (en: string, es: string, color: LiturgicalColor = 'white') =>
  day('memorial', `Memorial of ${en}`, `Memoria de ${es}`, color);

// Keyed MM-DD. Christmas and Mary, Mother of God are in the Easter-independent cycle below.
const FIXED: Record<string, Celebration> = {
  '01-02': memorial('Saints Basil the Great and Gregory Nazianzen, Bishops and Doctors of the Church', 'San Basilio Magno y San Gregorio Nacianceno, obispos y doctores de la Iglesia'),
  '01-04': memorial('Saint Elizabeth Ann Seton, Religious', 'Santa Isabel Ana Seton, religiosa'),
  '01-05': memorial('Saint John Neumann, Bishop', 'San Juan Neumann, obispo'),
  '01-17': memorial('Saint Anthony, Abbot', 'San Antonio, abad'),
  '01-21': memorial('Saint Agnes, Virgin and Martyr', 'Santa Inés, virgen y mártir', 'red'),
  '01-24': memorial('Saint Francis de Sales, Bishop and Doctor of the Church', 'San Francisco de Sales, obispo y doctor de la Iglesia'),
  '01-25': feast('the Conversion of Saint Paul the Apostle', 'la Conversión de San Pablo, Apóstol'),
  '01-26': memorial('Saints Timothy and Titus, Bishops', 'San Timoteo y San Tito, obispos'),
  '01-28': memorial('Saint Thomas Aquinas, Priest and Doctor of the Church', 'Santo Tomás de Aquino, presbítero y doctor de la Iglesia'),
  '01-31': memorial('Saint John Bosco, Priest', 'San Juan Bosco, presbítero'),
  '02-02': lordFeast('the Presentation of the Lord', 'la Presentación del Señor'),
  '02-05': memorial('Saint Agatha, Virgin and Martyr', 'Santa Águeda, virgen y mártir', 'red'),
  '02-06': memorial('Saint Paul Miki and Companions, Martyrs', 'San Pablo Miki y compañeros, mártires', 'red'),
  '02-10': memorial('Saint Scholastica, Virgin', 'Santa Escolástica, virgen'),
  '02-14': memorial('Saints Cyril, Monk, and Methodius, Bishop', 'San Cirilo, monje, y San Metodio, obispo'),
  '02-22': feast('the Chair of Saint Peter the Apostle', 'la Cátedra de San Pedro, Apóstol'),
  '02-23': memorial('Saint Polycarp, Bishop and Martyr', 'San Policarpo, obispo y mártir', 'red'),
  '03-07': memorial('Saints Perpetua and Felicity, Martyrs', 'Santas Perpetua y Felicidad, mártires', 'red'),
  '03-19': solemnity('Saint Joseph, Spouse of the Blessed Virgin Mary', 'San José, esposo de la Santísima Virgen María'),
  '03-25': solemnity('the Annunciation of the Lord', 'la Anunciación del Señor'),
  '04-07': memorial('Saint John Baptist de la Salle, Priest', 'San Juan Bautista de la Salle, presbítero'),
  '04-11': memorial('Saint Stanislaus, Bishop and Martyr', 'San Estanislao, obispo y mártir', 'red'),
  '04-25': feast('Saint Mark, Evangelist', 'San Marcos, evangelista', 'red'),
  '04-29': memorial('Saint Catherine of Siena, Virgin and Doctor of the Church', 'Santa Catalina de Siena, virgen y doctora de la Iglesia'),
  '05-02': memorial('Saint Athanasius, Bishop and Doctor of the Church', 'San Atanasio, obispo y doctor de la Iglesia'),
  '05-03': feast('Saints Philip and James, Apostles', 'San Felipe y Santiago, Apóstoles', 'red'),
  '05-14': feast('Saint Matthias, Apostle', 'San Matías, Apóstol', 'red'),
  '05-26': memorial('Saint Philip Neri, Priest', 'San Felipe Neri, presbítero'),
  '05-31': feast('the Visitation of the Blessed Virgin Mary', 'la Visitación de la Santísima Virgen María'),
  '06-01': memorial('Saint Justin, Martyr', 'San Justino, mártir', 'red'),
  '06-03': memorial('Saint Charles Lwanga and Companions, Martyrs', 'San Carlos Lwanga y compañeros, mártires', 'red'),
  '06-05': memorial('Saint Boniface, Bishop and Martyr', 'San Bonifacio, obispo y mártir', 'red'),
  '06-11': memorial('Saint Barnabas, Apostle', 'San Bernabé, Apóstol', 'red'),
  '06-13': memorial('Saint Anthony of Padua, Priest and Doctor of the Church', 'San Antonio de Padua, presbítero y doctor de la Iglesia'),
  '06-21': memorial('Saint Aloysius Gonzaga, Religious', 'San Luis Gonzaga, religioso'),
  '06-24': solemnity('the Nativity of Saint John the Baptist', 'la Natividad de San Juan Bautista'),
  '06-28': memorial('Saint Irenaeus, Bishop, Martyr and Doctor of the Church', 'San Ireneo, obispo, mártir y doctor de la Iglesia', 'red'),
  '06-29': solemnity('Saints Peter and Paul, Apostles', 'San Pedro y San Pablo, Apóstoles', 'red'),
  '07-03': feast('Saint Thomas, Apostle', 'Santo Tomás, Apóstol', 'red'),
  '07-11': memorial('Saint Benedict, Abbot', 'San Benito, abad'),
  '07-14': memorial('Saint Kateri Tekakwitha, Virgin', 'Santa Catalina Tekakwitha, virgen'),
  '07-15': memorial('Saint Bonaventure, Bishop and Doctor of the Church', 'San Buenaventura, obispo y doctor de la Iglesia'),
  '07-22': feast('Saint Mary Magdalene', 'Santa María Magdalena'),
  '07-25': feast('Saint James, Apostle', 'Santiago, Apóstol', 'red'),
  '07-26': memorial('Saints Joachim and Anne, Parents of the Blessed Virgin Mary', 'San Joaquín y Santa Ana, padres de la Santísima Virgen María'),
  '07-29': memorial('Saints Martha, Mary and Lazarus', 'Santa Marta, María y Lázaro'),
  '07-31': memorial('Saint Ignatius of Loyola, Priest', 'San Ignacio de Loyola, presbítero'),
  '08-01': memorial('Saint Alphonsus Liguori, Bishop and Doctor of the Church', 'San Alfonso María de Ligorio, obispo y doctor de la Iglesia'),
  '08-04': memorial('Saint John Vianney, Priest', 'San Juan María Vianney, presbítero'),
  '08-06': lordFeast('the Transfiguration of the Lord', 'la Transfiguración del Señor'),
  '08-08': memorial('Saint Dominic, Priest', 'Santo Domingo, presbítero'),
  '08-10': feast('Saint Lawrence, Deacon and Martyr', 'San Lorenzo, diácono y mártir', 'red'),
  '08-11': memorial('Saint Clare, Virgin', 'Santa Clara, virgen'),
  '08-14': memorial('Saint Maximilian Kolbe, Priest and Martyr', 'San Maximiliano María Kolbe, presbítero y mártir', 'red'),
  '08-15': solemnity('the Assumption of the Blessed Virgin Mary', 'la Asunción de la Santísima Virgen María'),
  '08-20': memorial('Saint Bernard, Abbot and Doctor of the Church', 'San Bernardo, abad y doctor de la Iglesia'),
  '08-21': memorial('Saint Pius X, Pope', 'San Pío X, papa'),
  '08-22': memorial('the Queenship of the Blessed Virgin Mary', 'Santa María Reina'),
  '08-24': feast('Saint Bartholomew, Apostle', 'San Bartolomé, Apóstol', 'red'),
  '08-27': memorial('Saint Monica', 'Santa Mónica'),
  '08-28': memorial('Saint Augustine, Bishop and Doctor of the Church', 'San Agustín, obispo y doctor de la Iglesia'),
  '08-29': memorial('the Passion of Saint John the Baptist', 'el Martirio de San Juan Bautista', 'red'),
  '09-03': memorial('Saint Gregory the Great, Pope and Doctor of the Church', 'San Gregorio Magno, papa y doctor de la Iglesia'),
  '09-08': feast('the Nativity of the Blessed Virgin Mary', 'la Natividad de la Santísima Virgen María'),
  '09-09': memorial('Saint Peter Claver, Priest', 'San Pedro Claver, presbítero'),
  '09-13': memorial('Saint John Chrysostom, Bishop and Doctor of the Church', 'San Juan Crisóstomo, obispo y doctor de la Iglesia'),
  '09-14': lordFeast('the Exaltation of the Holy Cross', 'la Exaltación de la Santa Cruz', 'red'),
  '09-15': memorial('Our Lady of Sorrows', 'Nuestra Señora de los Dolores'),
  '09-16': memorial('Saints Cornelius, Pope, and Cyprian, Bishop, Martyrs', 'San Cornelio, papa, y San Cipriano, obispo, mártires', 'red'),
  '09-20': memorial('Saints Andrew Kim Tae-gŏn, Priest, and Paul Chŏng Ha-sang, and Companions, Martyrs', 'San Andrés Kim Taegon, presbítero, San Pablo Chong Hasang y compañeros, mártires', 'red'),
  '09-21': feast('Saint Matthew, Apostle and Evangelist', 'San Mateo, Apóstol y evangelista', 'red'),
  '09-23': memorial('Saint Pius of Pietrelcina, Priest', 'San Pío de Pietrelcina, presbítero'),
  '09-27': memorial('Saint Vincent de Paul, Priest', 'San Vicente de Paúl, presbítero'),
  '09-29': feast('Saints Michael, Gabriel and Raphael, Archangels', 'San Miguel, San Gabriel y San Rafael, arcángeles'),
  '09-30': memorial('Saint Jerome, Priest and Doctor of the Church', 'San Jerónimo, presbítero y doctor de la Iglesia'),
  '10-01': memorial('Saint Thérèse of the Child Jesus, Virgin and Doctor of the Church', 'Santa Teresa del Niño Jesús, virgen y doctora de la Iglesia'),
  '10-02': memorial('the Holy Guardian Angels', 'los Santos Ángeles Custodios'),
  '10-04': memorial('Saint Francis of Assisi', 'San Francisco de Asís'),
  '10-07': memorial('Our Lady of the Rosary', 'Nuestra Señora del Rosario'),
  '10-15': memorial('Saint Teresa of Jesus, Virgin and Doctor of the Church', 'Santa Teresa de Jesús, virgen y doctora de la Iglesia'),
  '10-17': memorial('Saint Ignatius of Antioch, Bishop and Martyr', 'San Ignacio de Antioquía, obispo y mártir', 'red'),
  '10-18': feast('Saint Luke, Evangelist', 'San Lucas, evangelista', 'red'),
  '10-19': memorial('Saints John de Brébeuf and Isaac Jogues, Priests, and Companions, Martyrs', 'San Juan de Brébeuf, San Isaac Jogues, presbíteros, y compañeros, mártires', 'red'),
  '10-28': feast('Saints Simon and Jude, Apostles', 'San Simón y San Judas, Apóstoles', 'red'),
  '11-01': solemnity('All Saints', 'Todos los Santos'),
  '11-02': day('solemnity', 'The Commemoration of All the Faithful Departed (All Souls)', 'Conmemoración de todos los fieles difuntos', 'violet'),
  '11-04': memorial('Saint Charles Borromeo, Bishop', 'San Carlos Borromeo, obispo'),
  '11-09': lordFeast('the Dedication of the Lateran Basilica', 'la Dedicación de la Basílica de Letrán'),
  '11-10': memorial('Saint Leo the Great, Pope and Doctor of the Church', 'San León Magno, papa y doctor de la Iglesia'),
  '11-11': memorial('Saint Martin of Tours, Bishop', 'San Martín de Tours, obispo'),
  '11-12': memorial('Saint Josaphat, Bishop and Martyr', 'San Josafat, obispo y mártir', 'red'),
  '11-13': memorial('Saint Frances Xavier Cabrini, Virgin', 'Santa Francisca Javier Cabrini, virgen'),
  '11-17': memorial('Saint Elizabeth of Hungary, Religious', 'Santa Isabel de Hungría, religiosa'),
  '11-21': memorial('the Presentation of the Blessed Virgin Mary', 'la Presentación de la Santísima Virgen María'),
  '11-22': memorial('Saint Cecilia, Virgin and Martyr', 'Santa Cecilia, virgen y mártir', 'red'),
  '11-24': memorial('Saint Andrew Dũng-Lạc, Priest, and Companions, Martyrs', 'San Andrés Dung-Lac, presbítero, y compañeros, mártires', 'red'),
  '11-30': feast('Saint Andrew, Apostle', 'San Andrés, Apóstol', 'red'),
  '12-03': memorial('Saint Francis Xavier, Priest', 'San Francisco Javier, presbítero'),
  '12-07': memorial('Saint Ambrose, Bishop and Doctor of the Church', 'San Ambrosio, obispo y doctor de la Iglesia'),
  '12-08': solemnity('the Immaculate Conception of the Blessed Virgin Mary', 'la Inmaculada Concepción de la Santísima Virgen María'),
  '12-12': feast('Our Lady of Guadalupe', 'Nuestra Señora de Guadalupe'),
  '12-13': memorial('Saint Lucy, Virgin and Martyr', 'Santa Lucía, virgen y mártir', 'red'),
  '12-14': memorial('Saint John of the Cross, Priest and Doctor of the Church', 'San Juan de la Cruz, presbítero y doctor de la Iglesia'),
  '12-26': feast('Saint Stephen, the First Martyr', 'San Esteban, protomártir', 'red'),
  '12-27': feast('Saint John, Apostle and Evangelist', 'San Juan, Apóstol y evangelista'),
  '12-28': feast('the Holy Innocents, Martyrs', 'los Santos Inocentes, mártires', 'red'),
};

/** Easter Sunday (UTC midnight) for a Gregorian year: anonymous Gregorian algorithm. */
function easterSunday(year: number): number {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const dayOfMonth = ((h + l - 7 * m + 114) % 31) + 1;
  return Date.UTC(year, month - 1, dayOfMonth);
}

/** The first Sunday on or after a date. */
function sundayOnOrAfter(time: number): number {
  return time + ((7 - new Date(time).getUTCDay()) % 7) * DAY_MS;
}

/** First Sunday of Advent: the Sunday from Nov 27 to Dec 3. */
const adventStart = (year: number) => sundayOnOrAfter(Date.UTC(year, 10, 27));

/** Epiphany: the Sunday from Jan 2 to Jan 8 (US). */
const epiphany = (year: number) => sundayOnOrAfter(Date.UTC(year, 0, 2));

/** Baptism of the Lord: the Sunday after Epiphany, or the Monday after when Epiphany is Jan 7 or 8. */
function baptism(year: number): number {
  const epiphanyTime = epiphany(year);
  return epiphanyTime + (new Date(epiphanyTime).getUTCDate() >= 7 ? 1 : 7) * DAY_MS;
}

/** Celebrations that move with Christmas, Epiphany, Easter or Advent, keyed by UTC time. */
function movableCelebrations(year: number): Map<number, Celebration> {
  const easter = easterSunday(year);
  const at = (offsetDays: number) => easter + offsetDays * DAY_MS;
  const pentecost = at(49);
  const christmas = Date.UTC(year, 11, 25);
  const holyFamily = christmas === sundayOnOrAfter(christmas) ? Date.UTC(year, 11, 30) : sundayOnOrAfter(christmas + DAY_MS);

  const entries: [number, Celebration][] = [
    [Date.UTC(year, 0, 1), day('principal', 'Solemnity of Mary, the Holy Mother of God', 'Solemnidad de Santa María, Madre de Dios')],
    [epiphany(year), day('principal', 'The Epiphany of the Lord', 'La Epifanía del Señor')],
    [baptism(year), day('principal', 'The Baptism of the Lord', 'El Bautismo del Señor')],
    [at(-46), day('principal', 'Ash Wednesday', 'Miércoles de Ceniza', 'violet')],
    [at(-7), day('principal', 'Palm Sunday of the Passion of the Lord', 'Domingo de Ramos de la Pasión del Señor', 'red')],
    [at(-6), day('principal', 'Monday of Holy Week', 'Lunes Santo', 'violet')],
    [at(-5), day('principal', 'Tuesday of Holy Week', 'Martes Santo', 'violet')],
    [at(-4), day('principal', 'Wednesday of Holy Week', 'Miércoles Santo', 'violet')],
    [at(-3), day('principal', "Holy Thursday: Evening Mass of the Lord's Supper", 'Jueves Santo: Misa vespertina de la Cena del Señor')],
    [at(-2), day('principal', 'Friday of the Passion of the Lord (Good Friday)', 'Viernes Santo de la Pasión del Señor', 'red')],
    [at(-1), day('principal', 'Holy Saturday: The Easter Vigil in the Holy Night', 'Sábado Santo: Vigilia Pascual en la Noche Santa')],
    [easter, day('principal', 'Easter Sunday of the Resurrection of the Lord', 'Domingo de Pascua de la Resurrección del Señor')],
    ...(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const).map((weekday, index): [number, Celebration] => [
      at(index + 1),
      day('principal', `${weekday} within the Octave of Easter`, `${OCTAVE_WEEKDAYS_ES[index]} de la Octava de Pascua`),
    ]),
    [at(7), day('principal', 'Second Sunday of Easter (Sunday of Divine Mercy)', 'Segundo Domingo de Pascua (de la Divina Misericordia)')],
    [at(42), day('principal', 'The Ascension of the Lord', 'La Ascensión del Señor')],
    [pentecost, day('principal', 'Pentecost Sunday', 'Domingo de Pentecostés', 'red')],
    [pentecost + DAY_MS, memorial('the Blessed Virgin Mary, Mother of the Church', 'la Bienaventurada Virgen María, Madre de la Iglesia')],
    [pentecost + 7 * DAY_MS, day('principal', 'The Most Holy Trinity', 'La Santísima Trinidad')],
    [pentecost + 14 * DAY_MS, day('principal', 'The Most Holy Body and Blood of Christ', 'El Santísimo Cuerpo y Sangre de Cristo')],
    [pentecost + 19 * DAY_MS, day('principal', 'The Most Sacred Heart of Jesus', 'El Sagrado Corazón de Jesús')],
    [pentecost + 20 * DAY_MS, memorial('the Immaculate Heart of the Blessed Virgin Mary', 'el Inmaculado Corazón de la Santísima Virgen María')],
    [adventStart(year) - 7 * DAY_MS, day('principal', 'Our Lord Jesus Christ, King of the Universe', 'Nuestro Señor Jesucristo, Rey del Universo')],
    [christmas, day('principal', 'The Nativity of the Lord (Christmas)', 'La Natividad del Señor (Navidad)')],
    [holyFamily, day('principal', 'The Holy Family of Jesus, Mary and Joseph', 'La Sagrada Familia de Jesús, María y José')],
  ];
  return new Map(entries);
}

const OCTAVE_WEEKDAYS_ES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

/** Liturgical season for a date (YYYY-MM-DD). */
export function liturgicalSeason(isoDate: string): Season {
  const time = Date.parse(isoDate);
  const year = new Date(time).getUTCFullYear();

  if (time >= adventStart(year) && time < Date.UTC(year, 11, 25)) return 'advent';
  if (time >= Date.UTC(year, 11, 25) || time <= baptism(year)) return 'christmas';

  const easter = easterSunday(year);
  if (time >= easter - 46 * DAY_MS && time < easter - 3 * DAY_MS) return 'lent';
  if (time >= easter - 3 * DAY_MS && time < easter) return 'triduum';
  if (time >= easter && time <= easter + 49 * DAY_MS) return 'easter';
  return 'ordinary';
}

/** The fixed-date celebration observed on `time`, after the transfers the US calendar makes. */
function fixedCelebration(time: number, year: number): Celebration | undefined {
  const easter = easterSunday(year);
  const palmSunday = easter - 7 * DAY_MS;
  const isSunday = new Date(time).getUTCDay() === 0;
  const isLentSunday = (t: number) => new Date(t).getUTCDay() === 0 && liturgicalSeason(new Date(t).toISOString().slice(0, 10)) === 'lent';

  // Saint Joseph: in Holy Week, the Saturday before Palm Sunday; on a Sunday of Lent, the Monday after.
  const joseph = Date.UTC(year, 2, 19);
  const josephObserved = joseph >= palmSunday ? palmSunday - DAY_MS : isLentSunday(joseph) ? joseph + DAY_MS : joseph;
  // Annunciation: from Palm Sunday through Divine Mercy Sunday, the Monday after it; on a Sunday of Lent, the Monday after.
  const annunciation = Date.UTC(year, 2, 25);
  const annunciationObserved = annunciation >= palmSunday && annunciation <= easter + 7 * DAY_MS
    ? easter + 8 * DAY_MS
    : isLentSunday(annunciation) ? annunciation + DAY_MS : annunciation;
  // Immaculate Conception on the Second Sunday of Advent moves to Monday.
  const immaculate = Date.UTC(year, 11, 8);
  const immaculateObserved = new Date(immaculate).getUTCDay() === 0 ? immaculate + DAY_MS : immaculate;

  if (time === josephObserved) return FIXED['03-19'];
  if (time === annunciationObserved) return FIXED['03-25'];
  if (time === immaculateObserved) return FIXED['12-08'];
  if (time === joseph || time === annunciation || time === immaculate) return undefined;

  const date = new Date(time);
  const key = `${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
  const fixed = FIXED[key];
  if (!fixed || !isSunday) return fixed;
  return fixed.rank === 'solemnity' || fixed.rank === 'lordFeast' ? fixed : undefined;
}

/** The celebration that the Mass of the day follows, or null for a plain weekday or Sunday. */
function celebrationOn(isoDate: string): Celebration | null {
  const time = Date.parse(isoDate);
  const year = new Date(time).getUTCFullYear();
  const season = liturgicalSeason(isoDate);
  const isSunday = new Date(time).getUTCDay() === 0;

  const movable = movableCelebrations(year).get(time);
  if (movable && movable.rank !== 'memorial') return movable;

  // Sundays of Advent, Lent and Easter outrank everything not already transferred.
  if (isSunday && (season === 'advent' || season === 'lent' || season === 'easter')) return null;

  // Solemnities and feasts; on a Sunday, fixedCelebration keeps only solemnities and feasts of the Lord.
  const fixed = fixedCelebration(time, year);
  if (fixed && fixed.rank !== 'memorial') return fixed;
  if (isSunday) return null;

  const memorialHere = movable ?? fixed;
  if (!memorialHere) return null;

  // Memorials become commemorations in Lent and on Dec 17-24.
  const date = new Date(time);
  const privileged = season === 'lent' || (date.getUTCMonth() === 11 && date.getUTCDate() >= 17);
  return privileged ? null : memorialHere;
}

const SEASON_COLORS: Record<Season, LiturgicalColor> = {
  advent: 'violet',
  christmas: 'white',
  lent: 'violet',
  triduum: 'violet',
  easter: 'white',
  ordinary: 'green',
};

/** Vestment color for the day's Mass. */
export function liturgicalColor(isoDate: string): LiturgicalColor {
  const time = Date.parse(isoDate);
  const year = new Date(time).getUTCFullYear();
  // Gaudete (third Sunday of Advent) and Laetare (fourth Sunday of Lent).
  if (time === adventStart(year) + 14 * DAY_MS || time === easterSunday(year) - 21 * DAY_MS) return 'rose';

  return celebrationOn(isoDate)?.color ?? SEASON_COLORS[liturgicalSeason(isoDate)];
}

const SUNDAY_ORDINALS = {
  en: ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh'],
  es: ['Primer', 'Segundo', 'Tercer', 'Cuarto', 'Quinto', 'Sexto', 'Séptimo'],
};

/** Title of the day's celebration or of a Sunday of Advent, Lent or Easter; null otherwise. */
export function liturgicalDayTitle(isoDate: string, lang: 'en' | 'es'): string | null {
  const celebration = celebrationOn(isoDate);
  if (celebration) return celebration[lang];

  const time = Date.parse(isoDate);
  if (new Date(time).getUTCDay() !== 0) return null;

  const year = new Date(time).getUTCFullYear();
  const season = liturgicalSeason(isoDate);
  const sundayStarts: Partial<Record<Season, [number, string, string]>> = {
    advent: [adventStart(year), 'Advent', 'Adviento'],
    lent: [easterSunday(year) - 42 * DAY_MS, 'Lent', 'Cuaresma'],
    easter: [easterSunday(year), 'Easter', 'Pascua'],
  };
  const start = sundayStarts[season];
  if (!start) return null;

  const ordinal = SUNDAY_ORDINALS[lang][(time - start[0]) / (7 * DAY_MS)];
  return lang === 'en' ? `${ordinal} Sunday of ${start[1]}` : `${ordinal} Domingo de ${start[2]}`;
}
