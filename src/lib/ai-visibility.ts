// What search engines and AI assistants (ChatGPT, Claude, Perplexity, Google, Bing) can read about
// the site: robots.txt rules, schema.org data and /llms.txt. Facts only: everything here is also
// visible on the site (help page, imprint, footer). No instructions to AI systems, no rankings.
import { BRAND, COMPANY } from './brand'
import { HELP_FAQ } from './help-faq'
import { cityName, DEST_BASE, destinationPath, SEO_BASE, SEO_DESTINATIONS, SEO_ORIGINS } from './seo-catalog'

/** Crawlers of search engines and AI assistants that get the same access as everyone else. */
export const AI_CRAWLERS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'Bingbot'] as const

/** Paths no crawler needs: API routes cost provider quota, «Meine Reise» is personal. */
export const PRIVATE_PATHS = ['/api/', '/meine-reise'] as const

/** Site languages of the search page (the route and destination pages exist in de, fr, it, en). */
const SITE_LANGUAGES = ['de', 'en', 'fr', 'it', 'es', 'nl', 'sq', 'ta'] as const

/** JSON for a <script type="application/ld+json">, safe against «</script>» in texts. */
export const jsonLd = (data: unknown): string => JSON.stringify(data).replace(/</g, '\\u003c')

function postalAddress() {
  const [postalCode = '', ...locality] = COMPANY.city.split(' ')
  return { '@type': 'PostalAddress', streetAddress: COMPANY.street, postalCode, addressLocality: locality.join(' '), addressCountry: 'CH' }
}

/** Organization and WebSite: name, address and contact as in the imprint. */
export function siteJsonLd(base: string) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization', '@id': `${base}/#organization`, name: BRAND.name, legalName: COMPANY.name, url: `${base}/`,
        logo: `${base}/icons/icon-512.png`, email: COMPANY.email, address: postalAddress(),
      },
      {
        '@type': 'WebSite', '@id': `${base}/#website`, name: BRAND.name, url: `${base}/`, inLanguage: [...SITE_LANGUAGES],
        publisher: { '@id': `${base}/#organization` },
      },
    ],
  }
}

/** FAQPage for the help page: the same questions and answers that are on the page. */
export function faqJsonLd() {
  return {
    '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: 'de',
    mainEntity: HELP_FAQ.map(([question, answer]) => ({ '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer } })),
  }
}

/** /llms.txt (llmstxt.org): a short plain-text description of the site with its main pages. */
export function llmsText(base: string): string {
  const origins = SEO_ORIGINS.map(place => `${cityName(place, 'en')} (${place.code})`).join(', ')
  const destinations = SEO_DESTINATIONS.map(place => `- [${cityName(place, 'en')}](${base}${destinationPath(place, 'en')}) · Deutsch: ${base}${destinationPath(place, 'de')}`)
  return [
    `# ${BRAND.name}`,
    '',
    `> ${BRAND.name} is a travel search for people in Switzerland (beta). It compares flights and hotels from several providers on one page and helps plan a trip with AI. Bookings and payments are made with the provider, not on ${BRAND.name}.`,
    '',
    '## Facts',
    '- Flight and hotel offers come from Booking.com, Google Flights and Google Hotels, plus cached flight prices from Aviasales. Activities come from Viator. Only offers a provider actually returned are shown.',
    '- The AI features (trip wish, AI trip planner, AI advisor, day plan) only choose among real provider offers and do not state prices themselves.',
    `- ${BRAND.name} does not sell trips and takes no payments. Some links are affiliate links: the provider may pay a commission, the price for the traveller stays the same and the order of results does not depend on it.`,
    '- Prices are the provider\'s prices at the time of the search. There is no best-price guarantee and no complete market overview.',
    '- No account is needed. Saved searches, the watch list and «Meine Reise» (my trip) are stored only in the visitor\'s browser.',
    '- Not offered yet: holiday rentals, searches with children, direct payment.',
    `- Languages: German, English, French, Italian, Spanish, Dutch, Albanian and Tamil. Route and destination pages exist in German, French, Italian and English.`,
    `- Operator: ${COMPANY.name}, ${COMPANY.street}, ${COMPANY.city}, Switzerland. Contact: ${COMPANY.email}`,
    '',
    '## Main pages',
    `- [Search flights and hotels](${base}/): flight and hotel search, AI trip planner from one sentence, AI day plan`,
    `- [Destinations by budget](${base}/reiseziele): destinations with a real flight price for a chosen budget, month and trip length`,
    `- [Weekend trips](${base}/wochenende): cheapest destinations for the next weekends (out Friday or Saturday, back Sunday or Monday)`,
    `- [Flight routes](${base}${SEO_BASE.en}): recent prices by month for popular routes from ${origins} · Deutsch: ${base}${SEO_BASE.de} · Français: ${base}${SEO_BASE.fr} · Italiano: ${base}${SEO_BASE.it}`,
    `- [Destinations A to Z](${base}${DEST_BASE.en}): flights, activities and hotel search per destination · Deutsch: ${base}${DEST_BASE.de} · Français: ${base}${DEST_BASE.fr} · Italiano: ${base}${DEST_BASE.it}`,
    `- [Help and FAQ](${base}/hilfe) (German)`,
    `- [Contact](${base}/kontakt) · [Imprint](${base}/impressum) · [Privacy](${base}/datenschutz) · [Terms](${base}/agb)`,
    '',
    '## Destinations',
    ...destinations,
    '',
    '## Optional',
    `- [Sitemap](${base}/sitemap.xml)`,
    '',
  ].join('\n')
}
