import { getRequestConfig } from 'next-intl/server'

const supportedLocales = new Set(['en', 'es', 'ko'])

export default getRequestConfig(async ({ locale, requestLocale }) => {
  const requestedLocale = locale ?? await requestLocale
  const resolvedLocale = supportedLocales.has(requestedLocale ?? '')
    ? requestedLocale!
    : (process.env.NEXT_PUBLIC_APP_LOCALE ?? 'en')
  const activeLocale = supportedLocales.has(resolvedLocale) ? resolvedLocale : 'en'

  return {
    locale: activeLocale,
    messages: (await import(`../../messages/${activeLocale}.json`)).default,
  }
})
