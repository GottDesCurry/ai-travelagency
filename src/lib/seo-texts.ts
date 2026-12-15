import type { SeoLang } from './seo-catalog'

// Texts of the route landing pages in German, French, Italian and English. Only facts that the
// site really offers; numbers are always passed in from partner data.

export interface RouteTexts {
  format: string
  ogLocale: string
  languageName: string
  title: (from: string, to: string) => string
  from: (amount: string) => string
  metaDescription: (from: string, fromCode: string, to: string, toCode: string, lowest: string | null) => string
  home: string
  routes: string
  breadcrumbs: string
  intro: (from: string, fromCode: string, to: string, country: string, toCode: string, hasPrices: boolean, site: string) => string
  searchButton: (from: string, to: string) => string
  monthsEyebrow: string
  monthsTitle: (to: string) => string
  daysTitle: string
  thDeparture: string
  thPrice: string
  thStops: string
  thAirline: string
  thFound: string
  thLink: string
  viewAviasales: string
  stops: (count: number) => string
  note: (checkedAt: string | null) => string
  disclosure: string
  noPrices: string
  tipsEyebrow: string
  tipsTitle: (to: string) => string
  tips: (to: string) => [string, string][]
  toursEyebrow: string
  toursTitle: (to: string) => string
  toursNote: string
  reviews: (rating: string, count: string) => string
  viewViator: string
  moreEyebrow: string
  moreTitle: string
  flightsLink: (from: string, to: string) => string
  allRoutes: string
  otherLanguages: string
  hubTitle: string
  hubDescription: string
  hubEyebrow: string
  hubIntro: string
  hubSearch: string
  hubFrom: (from: string, code: string) => string
}

export const ROUTE_TEXTS: Record<SeoLang, RouteTexts> = {
  de: {
    format: 'de-CH', ogLocale: 'de_CH', languageName: 'Deutsch',
    title: (from, to) => `Günstige Flüge ${from}–${to}`,
    from: amount => `ab ${amount}`,
    metaDescription: (from, fromCode, to, toCode, lowest) => `Flüge von ${from} (${fromCode}) nach ${to} (${toCode}): ${lowest ? `zuletzt gefundene Preise ab ${lowest} pro Person, nach Monat und Abflugtag` : 'Flugpreise mehrerer Anbieter'} vergleichen, dazu Hotels und Aktivitäten in ${to}.`,
    home: 'Startseite', routes: 'Flugrouten', breadcrumbs: 'Brotkrumen',
    intro: (from, fromCode, to, country, toCode, hasPrices, site) => `Flüge von ${from} (${fromCode}) nach ${to}, ${country} (${toCode}). ${hasPrices ? 'Unten siehst du die günstigsten Preise, die Reisende in letzter Zeit bei Aviasales gefunden haben. ' : ''}Für deine Daten vergleicht die Suche von ${site} die Preise mehrerer Anbieter in einer Liste.`,
    searchButton: (from, to) => `Flüge ${from}–${to} suchen`,
    monthsEyebrow: 'Preise nach Monat', monthsTitle: to => `Wann ist der Flug nach ${to} günstig?`,
    daysTitle: 'Günstigste Abflugtage (einfache Strecke)',
    thDeparture: 'Abflug', thPrice: 'Preis pro Person', thStops: 'Umstiege', thAirline: 'Airline', thFound: 'Gefunden am', thLink: 'Link',
    viewAviasales: 'Bei Aviasales ansehen',
    stops: count => count === 0 ? 'Direktflug' : count === 1 ? '1 Umstieg' : `${count} Umstiege`,
    note: checkedAt => `Preise, die Reisende in den letzten 7 Tagen bei Aviasales gefunden haben (Spalte «Gefunden am»), für eine erwachsene Person, einfache Strecke${checkedAt ? `; zuletzt abgefragt am ${checkedAt}` : ''}. Preise ändern sich laufend; der aktuelle Preis steht beim Anbieter.`,
    disclosure: 'Werbehinweis',
    noPrices: 'Für diese Strecke liegen gerade keine zwischengespeicherten Preise vor. Die Suche zeigt dir aktuelle Angebote für deine Reisedaten.',
    tipsEyebrow: 'Tipps', tipsTitle: to => `Günstig nach ${to} fliegen`,
    tips: to => [
      ['Mehrere Quellen in einer Liste:', 'Die Suche zeigt Flüge verschiedener Anbieter zusammen, sortierbar nach Preis, Dauer und Umstiegen.'],
      ['Flexibel bleiben:', 'Mit flexiblen Daten (±3 Tage) und dem Preis-Check siehst du, ob ein anderer Tag oder ein Flughafen in der Nähe günstiger ist.'],
      ['Alles für die Reise:', `Hotels, Aktivitäten und ein KI-Tagesplan für ${to} findest du auf derselben Seite.`],
      ['Gebucht wird beim Anbieter:', 'Prüfe dort Gesamtpreis, Gepäck und Bedingungen, bevor du bezahlst.'],
    ],
    toursEyebrow: 'Erlebnisse vor Ort', toursTitle: to => `Beliebte Aktivitäten in ${to}`,
    toursNote: 'Angebote, Preise und Bewertungen von Viator. Gebucht und bezahlt wird bei Viator.',
    reviews: (rating, count) => `${rating} ★ · ${count} Bewertungen`, viewViator: 'Bei Viator ansehen',
    moreEyebrow: 'Weitere Strecken', moreTitle: 'Ähnliche Flugrouten', flightsLink: (from, to) => `Flüge ${from}–${to}`, allRoutes: 'Alle Flugrouten',
    otherLanguages: 'Diese Seite auf',
    hubTitle: 'Günstige Flüge ab der Schweiz',
    hubDescription: 'Beliebte Flugrouten ab Zürich, Genf und Basel: zuletzt gefundene Preise nach Monat und Abflugtag, dazu Hotels und Aktivitäten am Ziel.',
    hubEyebrow: 'Flugrouten',
    hubIntro: 'Wähle eine Strecke, um die zuletzt gefundenen Preise nach Monat und Abflugtag zu sehen. Für deine eigenen Daten nutzt du die',
    hubSearch: 'Reisesuche',
    hubFrom: (from, code) => `Flüge ab ${from} (${code})`,
  },
  fr: {
    format: 'fr-CH', ogLocale: 'fr_CH', languageName: 'Français',
    title: (from, to) => `Vols pas chers ${from}–${to}`,
    from: amount => `dès ${amount}`,
    metaDescription: (from, fromCode, to, toCode, lowest) => `Vols de ${from} (${fromCode}) à ${to} (${toCode}) : ${lowest ? `derniers prix trouvés dès ${lowest} par personne, par mois et par jour de départ` : 'prix de plusieurs fournisseurs'} à comparer, ainsi que des hôtels et des activités à ${to}.`,
    home: 'Accueil', routes: 'Itinéraires', breadcrumbs: "Fil d'Ariane",
    intro: (from, fromCode, to, country, toCode, hasPrices, site) => `Vols de ${from} (${fromCode}) à ${to}, ${country} (${toCode}). ${hasPrices ? 'Ci-dessous, les prix les plus bas trouvés récemment par des voyageurs sur Aviasales. ' : ''}Pour tes dates, la recherche de ${site} compare les prix de plusieurs fournisseurs dans une seule liste.`,
    searchButton: (from, to) => `Rechercher des vols ${from}–${to}`,
    monthsEyebrow: 'Prix par mois', monthsTitle: to => `Quand le vol pour ${to} est-il bon marché ?`,
    daysTitle: 'Jours de départ les moins chers (aller simple)',
    thDeparture: 'Départ', thPrice: 'Prix par personne', thStops: 'Escales', thAirline: 'Compagnie', thFound: 'Trouvé le', thLink: 'Lien',
    viewAviasales: 'Voir sur Aviasales',
    stops: count => count === 0 ? 'Vol direct' : count === 1 ? '1 escale' : `${count} escales`,
    note: checkedAt => `Prix trouvés par des voyageurs sur Aviasales ces 7 derniers jours (colonne « Trouvé le »), pour un adulte, aller simple${checkedAt ? ` ; dernière consultation le ${checkedAt}` : ''}. Les prix changent en permanence ; le prix actuel est indiqué chez le fournisseur.`,
    disclosure: 'Publicité',
    noPrices: "Aucun prix en cache n'est disponible pour ce trajet en ce moment. La recherche te montre les offres actuelles pour tes dates.",
    tipsEyebrow: 'Conseils', tipsTitle: to => `Voler pas cher vers ${to}`,
    tips: to => [
      ['Plusieurs sources dans une liste :', 'la recherche affiche ensemble les vols de différents fournisseurs, triables par prix, durée et escales.'],
      ['Rester flexible :', 'avec les dates flexibles (±3 jours) et le contrôle des prix, tu vois si un autre jour ou un aéroport proche est moins cher.'],
      ['Tout pour le voyage :', `hôtels, activités et un programme journalier par IA pour ${to} sur la même page.`],
      ['Réservation chez le fournisseur :', 'vérifie le prix total, les bagages et les conditions avant de payer.'],
    ],
    toursEyebrow: 'Sur place', toursTitle: to => `Activités populaires à ${to}`,
    toursNote: 'Offres, prix et avis de Viator. La réservation et le paiement se font chez Viator.',
    reviews: (rating, count) => `${rating} ★ · ${count} avis`, viewViator: 'Voir sur Viator',
    moreEyebrow: 'Autres trajets', moreTitle: 'Itinéraires similaires', flightsLink: (from, to) => `Vols ${from}–${to}`, allRoutes: 'Tous les itinéraires',
    otherLanguages: 'Cette page en',
    hubTitle: 'Vols pas chers depuis la Suisse',
    hubDescription: 'Itinéraires populaires depuis Zurich, Genève et Bâle : derniers prix trouvés par mois et par jour de départ, ainsi que des hôtels et des activités à destination.',
    hubEyebrow: 'Itinéraires',
    hubIntro: 'Choisis un trajet pour voir les derniers prix trouvés par mois et par jour de départ. Pour tes propres dates, utilise la',
    hubSearch: 'recherche de voyage',
    hubFrom: (from, code) => `Vols au départ de ${from} (${code})`,
  },
  it: {
    format: 'it-CH', ogLocale: 'it_CH', languageName: 'Italiano',
    title: (from, to) => `Voli economici ${from}–${to}`,
    from: amount => `da ${amount}`,
    metaDescription: (from, fromCode, to, toCode, lowest) => `Voli da ${from} (${fromCode}) a ${to} (${toCode}): ${lowest ? `ultimi prezzi trovati da ${lowest} a persona, per mese e giorno di partenza` : 'prezzi di più fornitori'} a confronto, con hotel e attività a ${to}.`,
    home: 'Home', routes: 'Rotte aeree', breadcrumbs: 'Percorso',
    intro: (from, fromCode, to, country, toCode, hasPrices, site) => `Voli da ${from} (${fromCode}) a ${to}, ${country} (${toCode}). ${hasPrices ? 'Qui sotto trovi i prezzi più bassi trovati di recente dai viaggiatori su Aviasales. ' : ''}Per le tue date, la ricerca di ${site} confronta i prezzi di più fornitori in un unico elenco.`,
    searchButton: (from, to) => `Cerca voli ${from}–${to}`,
    monthsEyebrow: 'Prezzi per mese', monthsTitle: to => `Quando conviene volare a ${to}?`,
    daysTitle: 'Giorni di partenza più economici (solo andata)',
    thDeparture: 'Partenza', thPrice: 'Prezzo a persona', thStops: 'Scali', thAirline: 'Compagnia', thFound: 'Trovato il', thLink: 'Link',
    viewAviasales: 'Vedi su Aviasales',
    stops: count => count === 0 ? 'Volo diretto' : count === 1 ? '1 scalo' : `${count} scali`,
    note: checkedAt => `Prezzi trovati dai viaggiatori su Aviasales negli ultimi 7 giorni (colonna «Trovato il»), per un adulto, solo andata${checkedAt ? `; ultimo controllo il ${checkedAt}` : ''}. I prezzi cambiano di continuo; il prezzo attuale è indicato dal fornitore.`,
    disclosure: 'Pubblicità',
    noPrices: 'Per questa tratta al momento non ci sono prezzi in cache. La ricerca ti mostra le offerte attuali per le tue date.',
    tipsEyebrow: 'Consigli', tipsTitle: to => `Volare a ${to} spendendo poco`,
    tips: to => [
      ['Più fonti in un elenco:', 'la ricerca mostra insieme i voli di diversi fornitori, ordinabili per prezzo, durata e scali.'],
      ['Restare flessibili:', 'con le date flessibili (±3 giorni) e il controllo prezzi vedi se un altro giorno o un aeroporto vicino costa meno.'],
      ['Tutto per il viaggio:', `hotel, attività e un programma giornaliero con IA per ${to} sulla stessa pagina.`],
      ['Si prenota presso il fornitore:', 'controlla prezzo totale, bagagli e condizioni prima di pagare.'],
    ],
    toursEyebrow: 'Sul posto', toursTitle: to => `Attività popolari a ${to}`,
    toursNote: 'Offerte, prezzi e recensioni di Viator. Prenotazione e pagamento avvengono su Viator.',
    reviews: (rating, count) => `${rating} ★ · ${count} recensioni`, viewViator: 'Vedi su Viator',
    moreEyebrow: 'Altre tratte', moreTitle: 'Rotte simili', flightsLink: (from, to) => `Voli ${from}–${to}`, allRoutes: 'Tutte le rotte',
    otherLanguages: 'Questa pagina in',
    hubTitle: 'Voli economici dalla Svizzera',
    hubDescription: 'Rotte popolari da Zurigo, Ginevra e Basilea: ultimi prezzi trovati per mese e giorno di partenza, con hotel e attività a destinazione.',
    hubEyebrow: 'Rotte aeree',
    hubIntro: 'Scegli una tratta per vedere gli ultimi prezzi trovati per mese e giorno di partenza. Per le tue date usa la',
    hubSearch: 'ricerca viaggi',
    hubFrom: (from, code) => `Voli da ${from} (${code})`,
  },
  en: {
    format: 'en-GB', ogLocale: 'en_GB', languageName: 'English',
    title: (from, to) => `Cheap flights ${from} to ${to}`,
    from: amount => `from ${amount}`,
    metaDescription: (from, fromCode, to, toCode, lowest) => `Flights from ${from} (${fromCode}) to ${to} (${toCode}): compare ${lowest ? `recently found prices from ${lowest} per person by month and departure day` : 'prices from several providers'}, plus hotels and things to do in ${to}.`,
    home: 'Home', routes: 'Flight routes', breadcrumbs: 'Breadcrumb',
    intro: (from, fromCode, to, country, toCode, hasPrices, site) => `Flights from ${from} (${fromCode}) to ${to}, ${country} (${toCode}). ${hasPrices ? 'Below are the lowest prices travellers recently found on Aviasales. ' : ''}For your dates, the ${site} search compares prices from several providers in one list.`,
    searchButton: (from, to) => `Search flights ${from} to ${to}`,
    monthsEyebrow: 'Prices by month', monthsTitle: to => `When is it cheap to fly to ${to}?`,
    daysTitle: 'Cheapest departure days (one way)',
    thDeparture: 'Departure', thPrice: 'Price per person', thStops: 'Stops', thAirline: 'Airline', thFound: 'Found on', thLink: 'Link',
    viewAviasales: 'View on Aviasales',
    stops: count => count === 0 ? 'Direct flight' : count === 1 ? '1 stop' : `${count} stops`,
    note: checkedAt => `Prices travellers found on Aviasales in the last 7 days (column «Found on»), for one adult, one way${checkedAt ? `; last checked on ${checkedAt}` : ''}. Prices change all the time; the current price is shown by the provider.`,
    disclosure: 'Advertising notice',
    noPrices: 'There are no cached prices for this route right now. The search shows you current offers for your dates.',
    tipsEyebrow: 'Tips', tipsTitle: to => `Fly to ${to} for less`,
    tips: to => [
      ['Several sources in one list:', 'the search shows flights from different providers together, sortable by price, duration and stops.'],
      ['Stay flexible:', 'flexible dates (±3 days) and the price check show whether another day or a nearby airport is cheaper.'],
      ['Everything for the trip:', `hotels, things to do and an AI day plan for ${to} on the same page.`],
      ['You book with the provider:', 'check the total price, baggage and conditions there before you pay.'],
    ],
    toursEyebrow: 'Things to do', toursTitle: to => `Popular things to do in ${to}`,
    toursNote: 'Offers, prices and reviews from Viator. You book and pay on Viator.',
    reviews: (rating, count) => `${rating} ★ · ${count} reviews`, viewViator: 'View on Viator',
    moreEyebrow: 'More routes', moreTitle: 'Similar flight routes', flightsLink: (from, to) => `Flights ${from} to ${to}`, allRoutes: 'All flight routes',
    otherLanguages: 'This page in',
    hubTitle: 'Cheap flights from Switzerland',
    hubDescription: 'Popular flight routes from Zurich, Geneva and Basel: recently found prices by month and departure day, plus hotels and things to do at your destination.',
    hubEyebrow: 'Flight routes',
    hubIntro: 'Pick a route to see recently found prices by month and departure day. For your own dates, use the',
    hubSearch: 'trip search',
    hubFrom: (from, code) => `Flights from ${from} (${code})`,
  },
}
