// Brand and company data in one place. To rename the site, change BRAND here; texts in all
// languages use {site} (see translate in i18n.ts) and the legal pages read these values.
// Storage keys such as 'book-repeat:my-trip:v1' stay unchanged on purpose: renaming them
// would silently delete what visitors saved in their browser.

export const BRAND = {
  /** Name in running text, page titles and legal texts. */
  name: 'Book Repeat',
  /** Lower-case logo text; the layout adds the coloured dot. */
  wordmark: 'book repeat',
  /** Letter in the round logo icon. */
  initial: 'b.',
} as const

export const COMPANY = {
  name: 'Baskaran & Beck Partners KLG',
  legalForm: 'Kollektivgesellschaft',
  street: 'Spechtenstrasse 28',
  city: '6036 Dierikon',
  country: 'Schweiz',
  uid: 'CHE-184.357.425',
  representatives: ['Visnujan Baskaran', 'Kenyatta Lorenzo Beck'],
  /** Contact address shown in the imprint, privacy policy and contact page. Must be a mailbox that is read. */
  email: 'info@book-repeat.ch',
} as const

/** Replaces {site}, {company}, {address}, {email} in a text (used for the Markdown legal texts). */
export function fillBrand(text: string): string {
  const values: Record<string, string> = {
    site: BRAND.name,
    company: COMPANY.name,
    address: `${COMPANY.street}, ${COMPANY.city}, ${COMPANY.country}`,
    email: COMPANY.email,
  }
  return text.replace(/\{(site|company|address|email)\}/g, (_match, name: string) => values[name] ?? '')
}
