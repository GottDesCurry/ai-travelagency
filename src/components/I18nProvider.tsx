'use client'
import { createContext, useCallback, useContext } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { seoPathFor } from '@/lib/seo-catalog'
import { DEFAULT_LOCALE, FORMAT_LOCALE, LOCALE_COOKIE, LOCALE_NAMES, LOCALES, isLocale, translate, type Locale, type MessageKey } from '@/lib/i18n'

interface I18n { locale: Locale; format: string; t: (key: MessageKey, vars?: Record<string, string | number>) => string }
const I18nContext = createContext<I18n>({ locale: DEFAULT_LOCALE, format: FORMAT_LOCALE[DEFAULT_LOCALE], t: (key, vars) => translate(DEFAULT_LOCALE, key, vars) })

export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const t = useCallback((key: MessageKey, vars?: Record<string, string | number>) => translate(locale, key, vars), [locale])
  return <I18nContext.Provider value={{ locale, format: FORMAT_LOCALE[locale], t }}>{children}</I18nContext.Provider>
}
export function useI18n(): I18n { return useContext(I18nContext) }

export function LanguageSwitcher() {
  const { locale, t } = useI18n()
  const router = useRouter()
  const pathname = usePathname()
  return <label className="language-switcher">
    <span className="sr-only">{t('nav.language')}</span>
    <select value={locale} aria-label={t('nav.language')} onChange={event => {
      const next = event.target.value
      if (!isLocale(next)) return
      document.cookie = `${LOCALE_COOKIE}=${next}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`
      // Route landing pages have one language per URL: go to the same page in the new language.
      const localized = pathname ? seoPathFor(pathname, next) : null
      // Full page load: the layout (menu, <html lang>) is rendered for the page language.
      if (localized && localized !== pathname) { window.location.assign(localized); return }
      document.documentElement.lang = next
      router.refresh()
    }}>
      {LOCALES.map(code => <option key={code} value={code} lang={code}>{code.toUpperCase()} · {LOCALE_NAMES[code]}</option>)}
    </select>
  </label>
}
