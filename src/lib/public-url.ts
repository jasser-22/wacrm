export interface PublicUrlContext {
  env?: Record<string, string | undefined>;
  request?: Request;
}

function normalizeBaseUrl(value: string): string {
  return value.replace(/\/+$/, "");
}

export function resolvePublicBaseUrl(context: PublicUrlContext = {}): string {
  const env = context.env ?? process.env;
  const explicit =
    env.NEXT_PUBLIC_SITE_URL?.trim() || env.NEXT_PUBLIC_APP_URL?.trim();
  if (explicit) return normalizeBaseUrl(explicit);

  if (typeof window !== "undefined" && window.location?.origin) {
    return normalizeBaseUrl(window.location.origin);
  }

  const request = context.request;
  if (!request) {
    return "https://wacrm.tech";
  }

  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim();
  if (forwardedHost) {
    return `${forwardedProto || "https"}://${forwardedHost}`;
  }

  const host = request.headers.get("host")?.trim();
  if (host) {
    const reqProto = new URL(request.url).protocol.replace(":", "");
    return `${reqProto}://${host}`;
  }

  return "https://wacrm.tech";
}

export function buildPublicUrl(path: string, context: PublicUrlContext = {}): string {
  const baseUrl = resolvePublicBaseUrl(context);
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${baseUrl}${normalizedPath}`;
}
