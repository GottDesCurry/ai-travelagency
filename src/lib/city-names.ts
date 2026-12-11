import type { Locale } from './i18n'

// City names in the interface languages for the airports in src/data/iata-codes.json.
// The list stores mostly English names (some German: Zürich, Lissabon). A row gives the name
// per language [de, en, fr, it, es, nl]; '' means the English name is used. Cities that are
// written the same everywhere (Berlin, Dubai, …) have no row.
type Row = readonly [de: string, en: string, fr: string, it: string, es: string, nl: string]
const ORDER: readonly Locale[] = ['de', 'en', 'fr', 'it', 'es', 'nl']
const NAMES: Record<string, Row> = {
  ZRH: ['Zürich', 'Zurich', 'Zurich', 'Zurigo', 'Zúrich', 'Zürich'],
  LIS: ['Lissabon', 'Lisbon', 'Lisbonne', 'Lisbona', 'Lisboa', 'Lissabon'],
  NYC: ['', '', '', '', 'Nueva York', ''],
  LON: ['', '', 'Londres', 'Londra', 'Londres', 'Londen'],
  TYO: ['Tokio', '', '', '', 'Tokio', 'Tokio'],
  SIN: ['Singapur', '', 'Singapour', 'Singapore', 'Singapur', 'Singapore'],
  IST: ['', '', '', '', 'Estambul', ''],
  DEL: ['', '', '', '', 'Delhi', ''],
  ROM: ['Rom', '', 'Rome', 'Roma', 'Roma', 'Rome'],
  MIL: ['Mailand', '', 'Milan', 'Milano', 'Milán', 'Milaan'],
  VIE: ['Wien', '', 'Vienne', 'Vienna', 'Viena', 'Wenen'],
  BRU: ['Brüssel', '', 'Bruxelles', 'Bruxelles', 'Bruselas', 'Brussel'],
  CPH: ['Kopenhagen', '', 'Copenhague', 'Copenaghen', 'Copenhague', 'Kopenhagen'],
  STO: ['Stockholm', '', 'Stockholm', 'Stoccolma', 'Estocolmo', 'Stockholm'],
  GVA: ['Genf', '', 'Genève', 'Ginevra', 'Ginebra', 'Genève'],
  BSL: ['', '', 'Bâle', 'Basilea', 'Basilea', 'Bazel'],
  BRN: ['', '', 'Berne', 'Berna', 'Berna', 'Bern'],
  MUC: ['München', '', 'Munich', 'Monaco di Baviera', 'Múnich', 'München'],
  FRA: ['Frankfurt am Main', 'Frankfurt', 'Francfort', 'Francoforte', 'Fráncfort', 'Frankfurt'],
  HAM: ['', '', 'Hambourg', 'Amburgo', 'Hamburgo', ''],
  DUS: ['', '', '', '', 'Düsseldorf', ''],
  CGN: ['Köln', '', 'Cologne', 'Colonia', 'Colonia', 'Keulen'],
  STR: ['', '', '', 'Stoccarda', 'Stuttgart', ''],
  PRG: ['Prag', '', 'Prague', 'Praga', 'Praga', 'Praag'],
  BUD: ['', '', '', '', '', 'Boedapest'],
  WAW: ['Warschau', '', 'Varsovie', 'Varsavia', 'Varsovia', 'Warschau'],
  KRK: ['Krakau', '', 'Cracovie', 'Cracovia', 'Cracovia', 'Krakau'],
  ATH: ['Athen', '', 'Athènes', 'Atene', 'Atenas', 'Athene'],
  SKG: ['Thessaloniki', '', 'Thessalonique', 'Salonicco', 'Salónica', 'Thessaloniki'],
  HER: ['Heraklion', '', 'Héraklion', 'Heraklion', 'Heraclión', 'Heraklion'],
  RHO: ['Rhodos', '', 'Rhodes', 'Rodi', 'Rodas', 'Rhodos'],
  AGP: ['Málaga', '', 'Malaga', 'Malaga', 'Málaga', 'Málaga'],
  SVQ: ['Sevilla', '', 'Séville', 'Siviglia', 'Sevilla', 'Sevilla'],
  VLC: ['', '', 'Valence', '', '', ''],
  PMI: ['', '', '', 'Palma di Maiorca', '', ''],
  LPA: ['', '', 'Grande Canarie', 'Gran Canaria', '', ''],
  NCE: ['Nizza', '', 'Nice', 'Nizza', 'Niza', 'Nice'],
  MRS: ['', '', '', 'Marsiglia', 'Marsella', ''],
  LYS: ['', '', '', 'Lione', 'Lyon', ''],
  BOD: ['', '', '', '', 'Burdeos', ''],
  VCE: ['Venedig', '', 'Venise', 'Venezia', 'Venecia', 'Venetië'],
  NAP: ['Neapel', '', 'Naples', 'Napoli', 'Nápoles', 'Napels'],
  FLR: ['Florenz', '', 'Florence', 'Firenze', 'Florencia', 'Florence'],
  BLQ: ['', '', 'Bologne', '', 'Bolonia', ''],
  CTA: ['', '', 'Catane', '', '', ''],
  PMO: ['', '', 'Palerme', '', '', ''],
  DBV: ['', '', '', 'Ragusa', '', ''],
  ZAG: ['', '', 'Zagreb', 'Zagabria', 'Zagreb', ''],
  BEG: ['Belgrad', '', 'Belgrade', 'Belgrado', 'Belgrado', 'Belgrado'],
  OTP: ['Bukarest', '', 'Bucarest', 'Bucarest', 'Bucarest', 'Boekarest'],
  LCA: ['', '', '', '', 'Lárnaca', ''],
  MLA: ['', '', 'Malte', '', 'Malta', ''],
  KEF: ['Reykjavík', '', 'Reykjavik', 'Reykjavík', 'Reikiavik', 'Reykjavik'],
  HEL: ['', '', '', '', 'Helsinki', ''],
  VNO: ['', '', '', '', 'Vilna', ''],
  DUB: ['', '', '', 'Dublino', '', ''],
  EDI: ['', '', 'Édimbourg', 'Edimburgo', 'Edimburgo', ''],
  MAN: ['', '', '', '', 'Mánchester', ''],
  RAK: ['Marrakesch', '', 'Marrakech', 'Marrakech', 'Marrakech', 'Marrakesh'],
  CAI: ['Kairo', '', 'Le Caire', 'Il Cairo', 'El Cairo', 'Caïro'],
  HRG: ['', '', 'Hurghada', '', '', ''],
  HKG: ['Hongkong', '', '', '', 'Hong Kong', 'Hongkong'],
  ICN: ['Seoul', '', 'Séoul', 'Seul', 'Seúl', 'Seoul'],
  SGN: ['Ho-Chi-Minh-Stadt', '', 'Hô-Chi-Minh-Ville', 'Città di Ho Chi Minh', 'Ciudad Ho Chi Minh', 'Ho Chi Minhstad'],
  HAN: ['', '', '', '', 'Hanói', ''],
  CUN: ['Cancún', '', 'Cancún', 'Cancún', 'Cancún', 'Cancún'],
  MEX: ['Mexiko-Stadt', '', 'Mexico', 'Città del Messico', 'Ciudad de México', 'Mexico-Stad'],
  CPT: ['Kapstadt', '', 'Le Cap', 'Città del Capo', 'Ciudad del Cabo', 'Kaapstad'],
  GIG: ['', '', '', '', 'Río de Janeiro', ''],
  ZNZ: ['Sansibar', '', 'Zanzibar', 'Zanzibar', 'Zanzíbar', 'Zanzibar'],
  MRU: ['', '', 'Maurice', 'Mauritius', 'Mauricio', ''],
  AUH: ['', '', '', '', 'Abu Dabi', ''],
}

/** Name of the city of an airport code in the interface language, else the stored name. */
export function localCityName(code: string, fallback: string, locale: Locale): string {
  const row = NAMES[code]
  if (!row) return fallback
  return row[ORDER.indexOf(locale)] || row[1] || fallback
}
