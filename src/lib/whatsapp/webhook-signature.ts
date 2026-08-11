import crypto from 'node:crypto'

/**
 * Verify the HMAC-SHA256 signature Meta attaches to webhook POSTs.
 *
 * Meta signs the raw request body with your App Secret and sends the
 * result in the `x-hub-signature-256: sha256=<hex>` header. Without
 * verification, anyone who knows our webhook URL can POST fabricated
 * status updates and drift broadcast counts arbitrarily.
 *
 * Reference:
 *   https://developers.facebook.com/docs/graph-api/webhooks/getting-started#verify-payloads
 *
 * Contract:
 *   The secret may come from the account-level `whatsapp_config`
 *   record or from the global env fallback (`META_APP_SECRET` /
 *   `WHATSAPP_APP_SECRET`). If no secret is available we fail closed —
 *   every request is rejected until the operator configures one.
 */
export function verifyMetaWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  secretOverride?: string | null,
): boolean {
  const secret =
    secretOverride?.trim() || process.env.META_APP_SECRET || process.env.WHATSAPP_APP_SECRET
  if (!secret) {
    console.error(
      '[webhook] no Meta App Secret is configured — rejecting request. ' +
        'Configure whatsapp_config.app_secret or the META_APP_SECRET/WHATSAPP_APP_SECRET env var to enable signature verification.',
    )
    return false
  }

  if (!signatureHeader) return false

  const normalizedHeader = signatureHeader.trim()
  const headerValue = normalizedHeader.startsWith('sha256=')
    ? normalizedHeader.slice('sha256='.length)
    : normalizedHeader

  const expectedHex = crypto.createHmac('sha256', secret).update(rawBody).digest('hex')

  const a = Buffer.from(headerValue)
  const b = Buffer.from(expectedHex)
  // Bail if lengths differ — timingSafeEqual throws otherwise.
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}
