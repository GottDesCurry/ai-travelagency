// Route landing pages for Google («Günstige Flüge Zürich–Berlin», «Vols pas chers Genève–Lisbonne»):
// which routes exist, the city names per language and the URLs. Pure data without imports, so
// the language switcher can use it in the browser to jump to the same page in another language.
// Prices and activities on these pages always come from the partners (see seo-routes.ts).

export const SEO_LANGS = ['de', 'fr', 'it', 'en'] as const
export type SeoLang = typeof SEO_LANGS[number]
export const isSeoLang = (value: unknown): value is SeoLang => typeof value === 'string' && (SEO_LANGS as readonly string[]).includes(value)

/** Where the pages of each language live. */
export const SEO_BASE: Record<SeoLang, string> = { de: '/fluege', fr: '/fr/vols', it: '/it/voli', en: '/en/flights' }

type Names = readonly [de: string, fr: string, it: string, en: string]
const COUNTRIES = {
  CH: ['Schweiz', 'Suisse', 'Svizzera', 'Switzerland'], DE: ['Deutschland', 'Allemagne', 'Germania', 'Germany'],
  GB: ['Grossbritannien', 'Royaume-Uni', 'Regno Unito', 'United Kingdom'], FR: ['Frankreich', 'France', 'Francia', 'France'],
  ES: ['Spanien', 'Espagne', 'Spagna', 'Spain'], PT: ['Portugal', 'Portugal', 'Portogallo', 'Portugal'],
  IT: ['Italien', 'Italie', 'Italia', 'Italy'], NL: ['Niederlande', 'Pays-Bas', 'Paesi Bassi', 'Netherlands'],
  AT: ['Österreich', 'Autriche', 'Austria', 'Austria'], CZ: ['Tschechien', 'Tchéquie', 'Cechia', 'Czechia'],
  HU: ['Ungarn', 'Hongrie', 'Ungheria', 'Hungary'], DK: ['Dänemark', 'Danemark', 'Danimarca', 'Denmark'],
  GR: ['Griechenland', 'Grèce', 'Grecia', 'Greece'], TR: ['Türkei', 'Turquie', 'Turchia', 'Türkiye'],
  US: ['USA', 'États-Unis', 'Stati Uniti', 'USA'], AE: ['Vereinigte Arabische Emirate', 'Émirats arabes unis', 'Emirati Arabi Uniti', 'United Arab Emirates'],
  TH: ['Thailand', 'Thaïlande', 'Thailandia', 'Thailand'], HR: ['Kroatien', 'Croatie', 'Croazia', 'Croatia'],
  IE: ['Irland', 'Irlande', 'Irlanda', 'Ireland'], MT: ['Malta', 'Malte', 'Malta', 'Malta'],
  CY: ['Zypern', 'Chypre', 'Cipro', 'Cyprus'], IS: ['Island', 'Islande', 'Islanda', 'Iceland'],
  NO: ['Norwegen', 'Norvège', 'Norvegia', 'Norway'], SE: ['Schweden', 'Suède', 'Svezia', 'Sweden'],
  PL: ['Polen', 'Pologne', 'Polonia', 'Poland'], MA: ['Marokko', 'Maroc', 'Marocco', 'Morocco'],
  SG: ['Singapur', 'Singapour', 'Singapore', 'Singapore'], JP: ['Japan', 'Japon', 'Giappone', 'Japan'],
  MV: ['Malediven', 'Maldives', 'Maldive', 'Maldives'], MU: ['Mauritius', 'Maurice', 'Mauritius', 'Mauritius'],
  MX: ['Mexiko', 'Mexique', 'Messico', 'Mexico'],
} as const satisfies Record<string, Names>
type Country = keyof typeof COUNTRIES

export interface SeoCity { code: string; names: Names; country: Country }
const city = (code: string, country: Country, ...names: Names): SeoCity => ({ code, names, country })
const same = (code: string, country: Country, name: string): SeoCity => city(code, country, name, name, name, name)

const ORIGINS = {
  ZRH: city('ZRH', 'CH', 'Zürich', 'Zurich', 'Zurigo', 'Zurich'),
  GVA: city('GVA', 'CH', 'Genf', 'Genève', 'Ginevra', 'Geneva'),
  BSL: city('BSL', 'CH', 'Basel', 'Bâle', 'Basilea', 'Basel'),
  // Milan (all three airports: Malpensa, Linate, Bergamo) is the nearest big airport for Ticino.
  MIL: city('MIL', 'IT', 'Mailand', 'Milan', 'Milano', 'Milan'),
} as const
const DESTINATIONS: Record<string, SeoCity> = Object.fromEntries([
  city('BER', 'DE', 'Berlin', 'Berlin', 'Berlino', 'Berlin'), city('LON', 'GB', 'London', 'Londres', 'Londra', 'London'), city('PAR', 'FR', 'Paris', 'Paris', 'Parigi', 'Paris'),
  city('BCN', 'ES', 'Barcelona', 'Barcelone', 'Barcellona', 'Barcelona'), same('MAD', 'ES', 'Madrid'),
  city('LIS', 'PT', 'Lissabon', 'Lisbonne', 'Lisbona', 'Lisbon'), same('OPO', 'PT', 'Porto'), city('ROM', 'IT', 'Rom', 'Rome', 'Roma', 'Rome'),
  same('AMS', 'NL', 'Amsterdam'), city('VIE', 'AT', 'Wien', 'Vienne', 'Vienna', 'Vienna'), city('PRG', 'CZ', 'Prag', 'Prague', 'Praga', 'Prague'),
  same('BUD', 'HU', 'Budapest'), city('CPH', 'DK', 'Kopenhagen', 'Copenhague', 'Copenaghen', 'Copenhagen'),
  city('ATH', 'GR', 'Athen', 'Athènes', 'Atene', 'Athens'), same('IST', 'TR', 'Istanbul'),
  city('PMI', 'ES', 'Mallorca', 'Majorque', 'Maiorca', 'Mallorca'), city('AGP', 'ES', 'Málaga', 'Malaga', 'Malaga', 'Malaga'),
  same('NYC', 'US', 'New York'), city('DXB', 'AE', 'Dubai', 'Dubaï', 'Dubai', 'Dubai'), same('BKK', 'TH', 'Bangkok'),
  city('NCE', 'FR', 'Nizza', 'Nice', 'Nizza', 'Nice'), same('SPU', 'HR', 'Split'), same('DBV', 'HR', 'Dubrovnik'),
  city('HER', 'GR', 'Heraklion', 'Héraklion', 'Heraklion', 'Heraklion'), city('EDI', 'GB', 'Edinburgh', 'Édimbourg', 'Edimburgo', 'Edinburgh'),
  city('DUB', 'IE', 'Dublin', 'Dublin', 'Dublino', 'Dublin'), city('VLC', 'ES', 'Valencia', 'Valence', 'Valencia', 'Valencia'),
  city('NAP', 'IT', 'Neapel', 'Naples', 'Napoli', 'Naples'), city('SVQ', 'ES', 'Sevilla', 'Séville', 'Siviglia', 'Seville'),
  city('MLA', 'MT', 'Malta', 'Malte', 'Malta', 'Malta'), city('LCA', 'CY', 'Larnaka', 'Larnaca', 'Larnaca', 'Larnaca'),
  city('KEF', 'IS', 'Reykjavík', 'Reykjavik', 'Reykjavík', 'Reykjavik'), same('OSL', 'NO', 'Oslo'),
  city('STO', 'SE', 'Stockholm', 'Stockholm', 'Stoccolma', 'Stockholm'), city('KRK', 'PL', 'Krakau', 'Cracovie', 'Cracovia', 'Krakow'),
  same('FAO', 'PT', 'Faro'), city('LPA', 'ES', 'Gran Canaria', 'Grande Canarie', 'Gran Canaria', 'Gran Canaria'),
  city('CTA', 'IT', 'Catania', 'Catane', 'Catania', 'Catania'), city('PMO', 'IT', 'Palermo', 'Palerme', 'Palermo', 'Palermo'),
  city('RHO', 'GR', 'Rhodos', 'Rhodes', 'Rodi', 'Rhodes'), city('HAM', 'DE', 'Hamburg', 'Hambourg', 'Amburgo', 'Hamburg'),
  city('RAK', 'MA', 'Marrakesch', 'Marrakech', 'Marrakech', 'Marrakech'), same('MIA', 'US', 'Miami'), same('LAX', 'US', 'Los Angeles'),
  city('SIN', 'SG', 'Singapur', 'Singapour', 'Singapore', 'Singapore'), city('TYO', 'JP', 'Tokio', 'Tokyo', 'Tokyo', 'Tokyo'),
  same('HKT', 'TH', 'Phuket'), city('MLE', 'MV', 'Malediven', 'Maldives', 'Maldive', 'Maldives'),
  city('MRU', 'MU', 'Mauritius', 'Maurice', 'Mauritius', 'Mauritius'), city('CUN', 'MX', 'Cancún', 'Cancún', 'Cancún', 'Cancun'),
].map(entry => [entry.code, entry]))

const PLAN: Record<keyof typeof ORIGINS, string[]> = {
  ZRH: ['BER', 'LON', 'PAR', 'BCN', 'MAD', 'LIS', 'OPO', 'ROM', 'AMS', 'VIE', 'PRG', 'BUD', 'CPH', 'ATH', 'IST', 'PMI', 'AGP', 'NYC', 'DXB', 'BKK',
    'NCE', 'SPU', 'DBV', 'HER', 'EDI', 'DUB', 'VLC', 'NAP', 'SVQ', 'MLA', 'LCA', 'KEF', 'OSL', 'STO', 'KRK', 'FAO', 'LPA', 'CTA', 'PMO', 'RHO',
    'HAM', 'RAK', 'MIA', 'LAX', 'SIN', 'TYO', 'HKT', 'MLE', 'MRU', 'CUN'],
  GVA: ['LON', 'LIS', 'OPO', 'BCN', 'ROM', 'PMI', 'AMS', 'MAD', 'NCE', 'SPU', 'HER', 'NAP', 'VLC', 'LPA', 'MLA', 'RAK', 'DUB', 'BER',
    'PAR', 'ATH', 'PRG', 'BUD', 'CPH', 'EDI', 'FAO', 'AGP', 'SVQ', 'CTA', 'PMO', 'IST', 'NYC', 'DXB', 'KRK', 'VIE'],
  BSL: ['LON', 'BER', 'BCN', 'PMI', 'LIS', 'AGP', 'HER', 'NAP', 'SPU', 'LPA', 'RAK', 'PRG',
    'MAD', 'OPO', 'ROM', 'AMS', 'VIE', 'ATH', 'IST', 'VLC', 'MLA', 'CTA', 'PMO', 'FAO', 'KRK', 'DUB', 'EDI', 'CPH'],
  MIL: ['LON', 'PAR', 'BCN', 'MAD', 'LIS', 'OPO', 'AMS', 'BER', 'PRG', 'BUD', 'VIE', 'ATH', 'IST', 'PMI', 'AGP', 'VLC', 'NAP', 'CTA',
    'PMO', 'HER', 'SPU', 'EDI', 'DUB', 'KEF', 'MLA', 'RAK', 'LPA', 'NYC', 'DXB', 'BKK', 'MLE', 'CUN'],
}

export interface SeoRoute { key: string; origin: SeoCity; destination: SeoCity }
const LANG_INDEX: Record<SeoLang, number> = { de: 0, fr: 1, it: 2, en: 3 }

export const cityName = (place: SeoCity, lang: SeoLang): string => place.names[LANG_INDEX[lang]]
export const countryName = (place: SeoCity, lang: SeoLang): string => COUNTRIES[place.country][LANG_INDEX[lang]]
/** English name, used for the Viator destination search. */
export const englishName = (place: SeoCity): string => place.names[3]

/** URL part: lower case, umlauts as ae/oe/ue, other accents dropped, words joined by '-'. */
export function slugify(value: string): string {
  return value.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export const SEO_ROUTES: readonly SeoRoute[] = (Object.keys(PLAN) as (keyof typeof ORIGINS)[]).flatMap(from =>
  PLAN[from].map(to => ({ key: `${from}-${to}`, origin: ORIGINS[from], destination: DESTINATIONS[to] })))
export const SEO_ORIGINS: readonly SeoCity[] = Object.values(ORIGINS)

export const routeSlug = (route: SeoRoute, lang: SeoLang): string => `${slugify(cityName(route.origin, lang))}-${slugify(cityName(route.destination, lang))}`
export const routePath = (route: SeoRoute, lang: SeoLang): string => `${SEO_BASE[lang]}/${routeSlug(route, lang)}`

const bySlug: Record<SeoLang, Map<string, SeoRoute>> = { de: new Map(), fr: new Map(), it: new Map(), en: new Map() }
for (const lang of SEO_LANGS) for (const route of SEO_ROUTES) bySlug[lang].set(routeSlug(route, lang), route)

export function routeBySlug(slug: string, lang: SeoLang = 'de'): SeoRoute | null {
  return bySlug[lang].get(slug) ?? null
}
/** Other routes to the same destination and from the same origin, for internal links. */
export function relatedRoutes(route: SeoRoute, limit = 8): SeoRoute[] {
  const sameDestination = SEO_ROUTES.filter(other => other !== route && other.destination.code === route.destination.code)
  const sameOrigin = SEO_ROUTES.filter(other => other !== route && other.origin.code === route.origin.code && !sameDestination.includes(other))
  return [...sameDestination, ...sameOrigin].slice(0, limit)
}
/** The normal search, pre-filled with the route. */
export function searchHref(route: SeoRoute): string {
  return `/?von=${route.origin.code}&nach=${route.destination.code}#reise-suche`
}

// ---- Destination pages («Reisen nach Barcelona»): every destination of a route ----

/** Where the destination pages of each language live. */
export const DEST_BASE: Record<SeoLang, string> = { de: '/reisen', fr: '/fr/voyages', it: '/it/viaggi', en: '/en/travel' }

/** Destinations with at least one route page, in catalogue order. */
export const SEO_DESTINATIONS: readonly SeoCity[] = Array.from(new Map(SEO_ROUTES.map(route => [route.destination.code, route.destination])).values())

export const destinationSlug = (place: SeoCity, lang: SeoLang): string => slugify(cityName(place, lang))
export const destinationPath = (place: SeoCity, lang: SeoLang): string => `${DEST_BASE[lang]}/${destinationSlug(place, lang)}`

const destinationsBySlug: Record<SeoLang, Map<string, SeoCity>> = { de: new Map(), fr: new Map(), it: new Map(), en: new Map() }
for (const lang of SEO_LANGS) for (const place of SEO_DESTINATIONS) destinationsBySlug[lang].set(destinationSlug(place, lang), place)

export function destinationBySlug(slug: string, lang: SeoLang = 'de'): SeoCity | null {
  return destinationsBySlug[lang].get(slug) ?? null
}
/** Route pages to a destination, in the order of the origins (Zurich, Geneva, Basel, Milan). */
export const routesTo = (place: SeoCity): SeoRoute[] => SEO_ROUTES.filter(route => route.destination.code === place.code)
/** Destination page of a route's destination. */
export const destinationOf = (route: SeoRoute): SeoCity => route.destination
/** Other destinations: same country first, then the next ones in the catalogue. */
export function relatedDestinations(place: SeoCity, limit = 8): SeoCity[] {
  const others = SEO_DESTINATIONS.filter(other => other.code !== place.code)
  const index = SEO_DESTINATIONS.indexOf(place)
  const next = [...SEO_DESTINATIONS.slice(index + 1), ...SEO_DESTINATIONS.slice(0, Math.max(index, 0))].filter(other => other.code !== place.code)
  const sameCountry = others.filter(other => other.country === place.country)
  return [...sameCountry, ...next.filter(other => !sameCountry.includes(other))].slice(0, limit)
}
/** The normal search with only the destination filled in (origin and dates are the visitor's). */
/** Destinations more than about six hours' flight from Switzerland: no weekend ideas (a night or two there makes no sense). */
const LONG_HAUL = new Set(['NYC', 'DXB', 'BKK', 'MIA', 'LAX', 'SIN', 'TYO', 'HKT', 'MLE', 'MRU', 'CUN'])
export const isLongHaul = (place: SeoCity): boolean => LONG_HAUL.has(place.code)

export const destinationSearchHref = (place: SeoCity): string => `/?nach=${place.code}#reise-suche`

type SeoSection = 'routes' | 'destinations'
const SECTION_BASE: Record<SeoSection, Record<SeoLang, string>> = { routes: SEO_BASE, destinations: DEST_BASE }
function seoPage(pathname: string): { lang: SeoLang; section: SeoSection } | null {
  for (const section of ['routes', 'destinations'] as const) for (const lang of SEO_LANGS) {
    const base = SECTION_BASE[section][lang]
    if (pathname === base || pathname.startsWith(`${base}/`)) return { lang, section }
  }
  return null
}

/** Page language of a route or destination page (or their overviews), or null for every other path. */
export function seoPageLang(pathname: string): SeoLang | null {
  return seoPage(pathname)?.lang ?? null
}
/**
 * The same route or destination page (or overview) in another interface language; Spanish and
 * Dutch get the English page. Null when the path is not such a page.
 */
export function seoPathFor(pathname: string, locale: string): string | null {
  const page = seoPage(pathname)
  if (!page) return null
  const { lang: from, section } = page
  const to: SeoLang = isSeoLang(locale) ? locale : 'en'
  const base = SECTION_BASE[section]
  const slug = pathname.slice(base[from].length + 1)
  if (!slug) return base[to]
  if (section === 'destinations') {
    const place = destinationBySlug(slug, from)
    return place ? destinationPath(place, to) : base[to]
  }
  const route = routeBySlug(slug, from)
  return route ? routePath(route, to) : base[to]
}
/** Overview page for an interface language (Spanish and Dutch: English). */
export const seoHubFor = (locale: string): string => SEO_BASE[isSeoLang(locale) ? locale : 'en']
/** Destination overview for an interface language (Spanish and Dutch: English). */
export const destinationHubFor = (locale: string): string => DEST_BASE[isSeoLang(locale) ? locale : 'en']
