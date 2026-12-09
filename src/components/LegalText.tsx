import fs from 'fs'
import path from 'path'
import ReactMarkdown from 'react-markdown'
import { cookies, headers } from 'next/headers'
import { fillBrand } from '@/lib/brand'
import { LOCALE_COOKIE, pickLocale, translate } from '@/lib/i18n'

/** Notice for visitors who chose another language: the legal texts exist in German only. */
export async function GermanOnlyNotice() {
  const locale = pickLocale((await cookies()).get(LOCALE_COOKIE)?.value, (await headers()).get('accept-language'))
  if (locale === 'de') return null
  return <p lang={locale} className="notice mb-6">{translate(locale, 'legal.germanOnly')}</p>
}

/** Renders a Markdown legal text from src/content with brand and company data filled in. */
export function LegalMarkdown({ file }: { file: 'datenschutz.md' | 'agb.md' }) {
  const text = fillBrand(fs.readFileSync(path.join(process.cwd(), 'src', 'content', file), 'utf8'))
  return <div className="prose prose-lg legal-text"><ReactMarkdown>{text}</ReactMarkdown></div>
}
