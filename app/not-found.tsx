import Link from 'next/link'
import { cookies, headers } from 'next/headers'
import { LOCALE_COOKIE, pickLocale, translate } from '@/lib/i18n'

export default async function NotFound() {
  const locale = pickLocale((await cookies()).get(LOCALE_COOKIE)?.value, (await headers()).get('accept-language'))
  const t = (key: Parameters<typeof translate>[1]) => translate(locale, key)
  return <section className="max-w-3xl mx-auto px-6 py-20 space-y-6 text-center">
    <p className="eyebrow justify-center">404</p>
    <h1 className="text-3xl font-bold">{t('notFound.title')}</h1>
    <p>{t('notFound.text')}</p>
    <p className="flex gap-4 justify-center flex-wrap">
      <Link href="/#reise-suche" className="hero-cta">{t('notFound.home')} <span aria-hidden="true">↗</span></Link>
      <Link href="/hilfe" className="underline self-center">{t('notFound.help')}</Link>
    </p>
  </section>
}
