import type { SeoLang } from './seo-catalog'

// Texts of the destination pages («Reisen nach Barcelona») in German, French, Italian and English.
// Shared words (home, languages, Viator notes) come from ROUTE_TEXTS. Only facts the site really
// offers; every number is passed in from partner data.

/** City-states (Singapur, Hongkong, Monaco …): the country is not repeated after the city. */
const inParens = (to: string, country: string) => to === country ? to : `${to} (${country})`
const withComma = (to: string, country: string) => to === country ? to : `${to}, ${country}`

export interface DestinationTexts {
  title: (to: string) => string
  metaTitle: (to: string, lowest: string | null) => string
  metaDescription: (to: string, country: string, origins: string, lowest: string | null) => string
  destinations: string
  intro: (to: string, country: string, code: string, origins: string, hasPrices: boolean, site: string) => string
  searchButton: (to: string) => string
  flightsEyebrow: string
  flightsTitle: (to: string) => string
  thOrigin: string
  thCheapest: string
  thMonth: string
  thMore: string
  routeLink: (from: string, to: string) => string
  noPrice: string
  flightsNote: () => string
  noPrices: string
  weekendEyebrow: string
  weekendTitle: (to: string) => string
  weekendIntro: string
  weekendItem: (day: string, back: string, from: string) => string
  weekendMore: string
  hotelsEyebrow: string
  hotelsTitle: (to: string) => string
  hotelsBody: (to: string) => string
  hotelsButton: (to: string) => string
  tipsEyebrow: string
  tipsTitle: (to: string) => string
  tips: (to: string) => [string, string][]
  moreEyebrow: string
  moreTitle: string
  travelLink: (to: string) => string
  allDestinations: string
  routePageLink: (to: string) => string
  hubTitle: string
  hubDescription: string
  hubEyebrow: string
  hubIntro: string
  popularTitle: string
}

export const DESTINATION_TEXTS: Record<SeoLang, DestinationTexts> = {
  de: {
    title: to => `Reisen nach ${to}`,
    metaTitle: (to, lowest) => `Reisen nach ${to}: Flüge${lowest ? ` ab ${lowest}` : ''}, Aktivitäten und Hotels`,
    metaDescription: (to, country, origins, lowest) => `Reise nach ${inParens(to, country)} planen: ${lowest ? `zuletzt gefundene Flugpreise ab ${lowest}` : 'Flugpreise'} ab ${origins}, günstigste Monate, Wochenend-Ideen, Aktivitäten und Hotels.`,
    destinations: 'Reiseziele',
    intro: (to, country, code, origins, hasPrices, site) => `${withComma(to, country)}: Flughafen-Code ${code}. Flüge nach ${to} findest du ab ${origins}. ${hasPrices ? 'Unten siehst du die günstigsten Preise, die Reisende in letzter Zeit bei Aviasales gefunden haben, und die günstigsten Monate. ' : ''}Für deine Daten vergleicht ${site} Flüge und Hotels mehrerer Anbieter in einer Liste.`,
    searchButton: to => `Flug und Hotel nach ${to} suchen`,
    flightsEyebrow: 'Flüge ab der Schweiz und Mailand', flightsTitle: to => `Günstige Flüge nach ${to}`,
    thOrigin: 'Ab', thCheapest: 'Günstigster Tag', thMonth: 'Günstigster Monat', thMore: 'Mehr',
    routeLink: (from, to) => `Preise ${from}–${to}`,
    noPrice: 'gerade keine Preise',
    flightsNote: () => `Die Tage wählen wir nach Preisen, die Reisende in den letzten 7 Tagen bei Aviasales gefunden haben (eine erwachsene Person, einfache Strecke, Abflug in den nächsten drei Monaten). Eine Zahl zeigen wir nur als Live-Preis von Google Flights, den du jetzt buchen kannst.`,
    noPrices: 'Für dieses Reiseziel liegen gerade keine zwischengespeicherten Preise vor. Die Suche zeigt dir aktuelle Angebote für deine Reisedaten.',
    weekendEyebrow: 'Kurz weg', weekendTitle: to => `Wochenende in ${to}`,
    weekendIntro: 'Freitag oder Samstag hin, Sonntag zurück, an den Tagen mit den günstigsten Hinflügen. Den Preis für Hin- und Rückflug prüfst du live:',
    weekendItem: (day, back, from) => `${day} – ${back} ab ${from}`,
    weekendMore: 'Hin- und Rückflug fürs Wochenende: Wochenend-Trips',
    hotelsEyebrow: 'Übernachten', hotelsTitle: to => `Hotels in ${to}`,
    hotelsBody: to => `Gib deine Reisedaten ein: Die Suche zeigt Hotels in ${to} von mehreren Anbietern mit Gesamtpreis, Bewertung und Karte. Gebucht wird beim Anbieter.`,
    hotelsButton: to => `Hotels in ${to} suchen`,
    tipsEyebrow: 'Tipps', tipsTitle: to => `Deine Reise nach ${to} planen`,
    tips: to => [
      ['Ganze Reise aus einem Satz:', `Schreib zum Beispiel «4 Tage ${to} im Frühling, nicht zu teuer» und der KI-Reiseplaner sucht echte Flüge und Hotels dazu.`],
      ['Flexibel bleiben:', 'Mit flexiblen Daten (±3 Tage) und dem Preis-Check siehst du, ob ein anderer Tag oder ein Flughafen in der Nähe günstiger ist.'],
      ['Tagesplan:', `Für ${to} erstellt die KI einen Tagesplan zu deinen Daten, den du in «Meine Reise» speicherst.`],
      ['Gebucht wird beim Anbieter:', 'Prüfe dort Gesamtpreis, Gepäck und Bedingungen, bevor du bezahlst.'],
    ],
    moreEyebrow: 'Weitere Ziele', moreTitle: 'Ähnliche Reiseziele', travelLink: to => `Reisen nach ${to}`, allDestinations: 'Alle Reiseziele',
    routePageLink: to => `Alles für deine Reise nach ${to}: Aktivitäten, Hotels und Wochenend-Ideen`,
    hubTitle: 'Reiseziele ab der Schweiz und Mailand von A bis Z',
    hubDescription: 'Reiseziele ab Zürich, Genf, Basel und Mailand: zuletzt gefundene Flugpreise, günstigste Monate, Aktivitäten und Hotels für jede Stadt.',
    hubEyebrow: 'Reiseziele',
    hubIntro: 'Wähle ein Reiseziel, um Flugpreise ab der Schweiz und Mailand, die günstigsten Monate und Aktivitäten vor Ort zu sehen.',
    popularTitle: 'Beliebte Reiseziele',
  },
  fr: {
    title: to => `Voyager à ${to}`,
    metaTitle: (to, lowest) => `Voyager à ${to} : vols${lowest ? ` dès ${lowest}` : ''}, activités et hôtels`,
    metaDescription: (to, country, origins, lowest) => `Préparer un voyage à ${inParens(to, country)} : ${lowest ? `derniers prix de vol trouvés dès ${lowest}` : 'prix des vols'} au départ de ${origins}, mois les moins chers, idées de week-end, activités et hôtels.`,
    destinations: 'Destinations',
    intro: (to, country, code, origins, hasPrices, site) => `${withComma(to, country)} : code d'aéroport ${code}. Des vols pour ${to} partent de ${origins}. ${hasPrices ? 'Ci-dessous, les prix les plus bas trouvés récemment par des voyageurs sur Aviasales et les mois les moins chers. ' : ''}Pour tes dates, ${site} compare les vols et hôtels de plusieurs fournisseurs dans une seule liste.`,
    searchButton: to => `Rechercher vol et hôtel pour ${to}`,
    flightsEyebrow: 'Vols depuis la Suisse et Milan', flightsTitle: to => `Vols pas chers pour ${to}`,
    thOrigin: 'Départ', thCheapest: 'Jour le moins cher', thMonth: 'Mois le moins cher', thMore: 'Plus',
    routeLink: (from, to) => `Prix ${from}–${to}`,
    noPrice: 'aucun prix pour le moment',
    flightsNote: () => `Nous choisissons les jours d’après les prix trouvés par des voyageurs sur Aviasales ces 7 derniers jours (un adulte, aller simple, départ dans les trois prochains mois). Nous n’affichons un montant que comme prix en direct de Google Flights, réservable maintenant.`,
    noPrices: "Aucun prix en cache n'est disponible pour cette destination en ce moment. La recherche te montre les offres actuelles pour tes dates.",
    weekendEyebrow: 'Escapade', weekendTitle: to => `Un week-end à ${to}`,
    weekendIntro: 'Aller le vendredi ou le samedi, retour le dimanche, aux jours où les vols aller sont les moins chers. Vérifiez en direct le prix aller-retour :',
    weekendItem: (day, back, from) => `${day} – ${back} au départ de ${from}`,
    weekendMore: 'Aller-retour le week-end : escapades du week-end',
    hotelsEyebrow: 'Hébergement', hotelsTitle: to => `Hôtels à ${to}`,
    hotelsBody: to => `Indique tes dates : la recherche affiche des hôtels à ${to} de plusieurs fournisseurs, avec prix total, note et carte. La réservation se fait chez le fournisseur.`,
    hotelsButton: to => `Rechercher des hôtels à ${to}`,
    tipsEyebrow: 'Conseils', tipsTitle: to => `Préparer ton voyage à ${to}`,
    tips: to => [
      ['Tout le voyage en une phrase :', `écris par exemple « 4 jours à ${to} au printemps, pas trop cher » et le planificateur IA cherche de vrais vols et hôtels.`],
      ['Rester flexible :', 'avec les dates flexibles (±3 jours) et le contrôle des prix, tu vois si un autre jour ou un aéroport proche est moins cher.'],
      ['Programme journalier :', `pour ${to}, l'IA crée un programme pour tes dates, à enregistrer dans « Mon voyage ».`],
      ['Réservation chez le fournisseur :', 'vérifie le prix total, les bagages et les conditions avant de payer.'],
    ],
    moreEyebrow: 'Autres destinations', moreTitle: 'Destinations similaires', travelLink: to => `Voyager à ${to}`, allDestinations: 'Toutes les destinations',
    routePageLink: to => `Tout pour ton voyage à ${to} : activités, hôtels et idées de week-end`,
    hubTitle: 'Destinations depuis la Suisse et Milan de A à Z',
    hubDescription: 'Destinations au départ de Zurich, Genève, Bâle et Milan : derniers prix de vol trouvés, mois les moins chers, activités et hôtels pour chaque ville.',
    hubEyebrow: 'Destinations',
    hubIntro: 'Choisis une destination pour voir les prix des vols depuis la Suisse et Milan, les mois les moins chers et les activités sur place.',
    popularTitle: 'Destinations populaires',
  },
  it: {
    title: to => `Viaggio a ${to}`,
    metaTitle: (to, lowest) => `Viaggio a ${to}: voli${lowest ? ` da ${lowest}` : ''}, attività e hotel`,
    metaDescription: (to, country, origins, lowest) => `Organizza un viaggio a ${inParens(to, country)}: ${lowest ? `ultimi prezzi dei voli trovati da ${lowest}` : 'prezzi dei voli'} da ${origins}, mesi più economici, idee per il weekend, attività e hotel.`,
    destinations: 'Destinazioni',
    intro: (to, country, code, origins, hasPrices, site) => `${withComma(to, country)}: codice aeroporto ${code}. I voli per ${to} partono da ${origins}. ${hasPrices ? 'Qui sotto trovi i prezzi più bassi trovati di recente dai viaggiatori su Aviasales e i mesi più economici. ' : ''}Per le tue date, ${site} confronta voli e hotel di più fornitori in un unico elenco.`,
    searchButton: to => `Cerca volo e hotel per ${to}`,
    flightsEyebrow: 'Voli dalla Svizzera e da Milano', flightsTitle: to => `Voli economici per ${to}`,
    thOrigin: 'Da', thCheapest: 'Giorno più economico', thMonth: 'Mese più economico', thMore: 'Altro',
    routeLink: (from, to) => `Prezzi ${from}–${to}`,
    noPrice: 'al momento nessun prezzo',
    flightsNote: () => `Scegliamo i giorni in base ai prezzi trovati dai viaggiatori su Aviasales negli ultimi 7 giorni (un adulto, solo andata, partenza nei prossimi tre mesi). Mostriamo un importo solo come prezzo in tempo reale di Google Flights, prenotabile adesso.`,
    noPrices: 'Per questa destinazione al momento non ci sono prezzi in cache. La ricerca ti mostra le offerte attuali per le tue date.',
    weekendEyebrow: 'Fuga breve', weekendTitle: to => `Un weekend a ${to}`,
    weekendIntro: 'Andata venerdì o sabato, ritorno domenica, nei giorni con i voli di andata più economici. Verifica in tempo reale il prezzo andata e ritorno:',
    weekendItem: (day, back, from) => `${day} – ${back} da ${from}`,
    weekendMore: 'Andata e ritorno nel weekend: viaggi nel weekend',
    hotelsEyebrow: 'Dormire', hotelsTitle: to => `Hotel a ${to}`,
    hotelsBody: to => `Inserisci le tue date: la ricerca mostra hotel a ${to} di più fornitori, con prezzo totale, valutazione e mappa. Si prenota presso il fornitore.`,
    hotelsButton: to => `Cerca hotel a ${to}`,
    tipsEyebrow: 'Consigli', tipsTitle: to => `Organizza il tuo viaggio a ${to}`,
    tips: to => [
      ['Tutto il viaggio in una frase:', `scrivi per esempio «4 giorni a ${to} in primavera, non troppo caro» e il pianificatore IA cerca voli e hotel reali.`],
      ['Restare flessibili:', 'con le date flessibili (±3 giorni) e il controllo prezzi vedi se un altro giorno o un aeroporto vicino costa meno.'],
      ['Programma giornaliero:', `per ${to} l'IA crea un programma per le tue date, da salvare in «Il mio viaggio».`],
      ['Si prenota presso il fornitore:', 'controlla prezzo totale, bagagli e condizioni prima di pagare.'],
    ],
    moreEyebrow: 'Altre destinazioni', moreTitle: 'Destinazioni simili', travelLink: to => `Viaggio a ${to}`, allDestinations: 'Tutte le destinazioni',
    routePageLink: to => `Tutto per il tuo viaggio a ${to}: attività, hotel e idee per il weekend`,
    hubTitle: 'Destinazioni dalla Svizzera e da Milano dalla A alla Z',
    hubDescription: 'Destinazioni da Zurigo, Ginevra, Basilea e Milano: ultimi prezzi dei voli trovati, mesi più economici, attività e hotel per ogni città.',
    hubEyebrow: 'Destinazioni',
    hubIntro: 'Scegli una destinazione per vedere i prezzi dei voli dalla Svizzera e da Milano, i mesi più economici e le attività sul posto.',
    popularTitle: 'Destinazioni popolari',
  },
  en: {
    title: to => `Travel to ${to}`,
    metaTitle: (to, lowest) => `Travel to ${to}: flights${lowest ? ` from ${lowest}` : ''}, things to do and hotels`,
    metaDescription: (to, country, origins, lowest) => `Plan a trip to ${inParens(to, country)}: ${lowest ? `recently found flight prices from ${lowest}` : 'flight prices'} from ${origins}, cheapest months, weekend ideas, things to do and hotels.`,
    destinations: 'Destinations',
    intro: (to, country, code, origins, hasPrices, site) => `${withComma(to, country)}: airport code ${code}. Flights to ${to} leave from ${origins}. ${hasPrices ? 'Below are the lowest prices travellers recently found on Aviasales and the cheapest months. ' : ''}For your dates, ${site} compares flights and hotels from several providers in one list.`,
    searchButton: to => `Search flight and hotel to ${to}`,
    flightsEyebrow: 'Flights from Switzerland and Milan', flightsTitle: to => `Cheap flights to ${to}`,
    thOrigin: 'From', thCheapest: 'Cheapest day', thMonth: 'Cheapest month', thMore: 'More',
    routeLink: (from, to) => `Prices ${from} to ${to}`,
    noPrice: 'no prices right now',
    flightsNote: () => `We pick the days from prices travellers found on Aviasales in the last 7 days (one adult, one way, departing in the next three months). We only show an amount as a live Google Flights price you can book now.`,
    noPrices: 'There are no cached prices for this destination right now. The search shows you current offers for your dates.',
    weekendEyebrow: 'Short break', weekendTitle: to => `A weekend in ${to}`,
    weekendIntro: 'Out on Friday or Saturday, back on Sunday, on the days with the cheapest outbound flights. Check the live round-trip price:',
    weekendItem: (day, back, from) => `${day} – ${back} from ${from}`,
    weekendMore: 'Return flights for a weekend: weekend trips',
    hotelsEyebrow: 'Where to stay', hotelsTitle: to => `Hotels in ${to}`,
    hotelsBody: to => `Enter your dates: the search shows hotels in ${to} from several providers with total price, rating and map. You book with the provider.`,
    hotelsButton: to => `Search hotels in ${to}`,
    tipsEyebrow: 'Tips', tipsTitle: to => `Plan your trip to ${to}`,
    tips: to => [
      ['A whole trip from one sentence:', `write for example "4 days in ${to} in spring, not too expensive" and the AI trip planner finds real flights and hotels.`],
      ['Stay flexible:', 'flexible dates (±3 days) and the price check show whether another day or a nearby airport is cheaper.'],
      ['Day plan:', `for ${to} the AI writes a day plan for your dates that you can save in "My trip".`],
      ['You book with the provider:', 'check the total price, baggage and conditions there before you pay.'],
    ],
    moreEyebrow: 'More destinations', moreTitle: 'Similar destinations', travelLink: to => `Travel to ${to}`, allDestinations: 'All destinations',
    routePageLink: to => `Everything for your trip to ${to}: things to do, hotels and weekend ideas`,
    hubTitle: 'Destinations from Switzerland and Milan A to Z',
    hubDescription: 'Destinations from Zurich, Geneva, Basel and Milan: recently found flight prices, cheapest months, things to do and hotels for every city.',
    hubEyebrow: 'Destinations',
    hubIntro: 'Pick a destination to see flight prices from Switzerland and Milan, the cheapest months and things to do there.',
    popularTitle: 'Popular destinations',
  },
}
