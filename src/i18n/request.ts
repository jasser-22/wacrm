import { getRequestConfig } from 'next-intl/server';

function parseCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  const parts = header.split(';').map((p) => p.trim());
  for (const p of parts) {
    const [k, v] = p.split('=');
    if (k === name) return decodeURIComponent(v || '');
  }
  return null;
}

export default getRequestConfig(async (ctx) => {
  // `ctx` shape varies by Next version — accept either `ctx.request`, `ctx.req`,
  // or a plain object. Be defensive: the runtime may provide only headers or a
  // path-like url. Avoid calling `new URL(undefined)` by falling back to a
  // safe base when needed.
  const anyCtx = ctx as any
  const reqObj: any = anyCtx.request ?? anyCtx.req ?? anyCtx

  // Derive a URL object safely. If `reqObj.url` is a full URL use it; if it's
  // a path like `/foo?locale=es` create a URL with a dummy origin so we can
  // read searchParams. If no url is available, urlObj will be null.
  let urlObj: URL | null = null
  try {
    if (reqObj && typeof reqObj.url === 'string' && reqObj.url) {
      // If url appears absolute, new URL works; otherwise provide a base.
      urlObj = new URL(reqObj.url, reqObj.url.startsWith('http') ? undefined : 'http://localhost')
    }
  } catch (e) {
    urlObj = null
  }

  const q = urlObj?.searchParams.get('locale') ?? null
  let locale = q || null

  if (!locale) {
    // Read cookie header from different header shapes
    let cookieHeader: string | null = null
    if (reqObj && reqObj.headers) {
      if (typeof reqObj.headers.get === 'function') {
        cookieHeader = reqObj.headers.get('cookie') ?? null
      } else {
        cookieHeader = (reqObj.headers.cookie as string) ?? (reqObj.headers.Cookie as string) ?? null
      }
    }
    locale = parseCookie(cookieHeader, 'locale') || parseCookie(cookieHeader, 'NEXT_LOCALE')
  }

  if (!locale) {
    let al: string | null = null
    if (reqObj && reqObj.headers) {
      if (typeof reqObj.headers.get === 'function') al = reqObj.headers.get('accept-language')
      else al = reqObj.headers['accept-language'] ?? reqObj.headers['Accept-Language'] ?? null
    }
    if (al) {
      const m = al.split(',')[0]?.split('-')[0]
      if (m) locale = m
    }
  }

  locale = (locale || process.env.NEXT_PUBLIC_APP_LOCALE || 'en').slice(0,2)

  let messages
  try {
    messages = (await import(`../../messages/${locale}.json`)).default
  } catch (err) {
    messages = (await import(`../../messages/en.json`)).default
    locale = 'en'
  }

  return { locale, messages }
})
