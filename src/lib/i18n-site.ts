// Texts for site pages (legal notice, 404). German is the source; every language must
// translate every key (TypeScript enforces this through SiteMessages).
export const siteDe = {
  'legal.germanOnly': 'Unsere Rechtstexte gibt es nur auf Deutsch.',
  'notFound.title': 'Diese Seite gibt es nicht',
  'notFound.text': 'Vielleicht hat sich die Adresse geändert oder es ist ein Tippfehler drin. Deine Merkliste und «Meine Reise» sind weiterhin gespeichert.',
  'notFound.home': 'Zur Reisesuche',
  'notFound.help': 'Hilfe',
}
export type SiteMessages = Record<keyof typeof siteDe, string>

export const siteEn: SiteMessages = {
  'legal.germanOnly': 'Our legal texts are available in German only.',
  'notFound.title': 'This page does not exist',
  'notFound.text': 'The address may have changed or contain a typo. Your saved items and «My trip» are still stored.',
  'notFound.home': 'Go to trip search',
  'notFound.help': 'Help',
}
export const siteNl: SiteMessages = {
  'legal.germanOnly': 'Onze juridische teksten zijn alleen in het Duits beschikbaar.',
  'notFound.title': 'Deze pagina bestaat niet',
  'notFound.text': 'Misschien is het adres veranderd of zit er een typfout in. Je bewaarde items en «Mijn reis» zijn nog opgeslagen.',
  'notFound.home': 'Naar reizen zoeken',
  'notFound.help': 'Hulp',
}
export const siteFr: SiteMessages = {
  'legal.germanOnly': 'Nos textes juridiques sont disponibles en allemand uniquement.',
  'notFound.title': 'Cette page n’existe pas',
  'notFound.text': 'L’adresse a peut-être changé ou contient une faute de frappe. Tes favoris et «Mon voyage» restent enregistrés.',
  'notFound.home': 'Vers la recherche de voyage',
  'notFound.help': 'Aide',
}
export const siteIt: SiteMessages = {
  'legal.germanOnly': 'I nostri testi legali sono disponibili solo in tedesco.',
  'notFound.title': 'Questa pagina non esiste',
  'notFound.text': 'Forse l’indirizzo è cambiato o contiene un errore di battitura. I tuoi preferiti e «Il mio viaggio» restano salvati.',
  'notFound.home': 'Alla ricerca viaggi',
  'notFound.help': 'Aiuto',
}
export const siteEs: SiteMessages = {
  'legal.germanOnly': 'Nuestros textos legales solo están disponibles en alemán.',
  'notFound.title': 'Esta página no existe',
  'notFound.text': 'Puede que la dirección haya cambiado o tenga un error. Tus favoritos y «Mi viaje» siguen guardados.',
  'notFound.home': 'Ir a la búsqueda de viajes',
  'notFound.help': 'Ayuda',
}
