import crypto from 'node:crypto'

function normalizeCandidateSecrets(explicitSecrets?: string[]): string[] {
  const envSecrets = [
    process.env.META_APP_SECRET,
    process.env.WHATSAPP_APP_SECRET,
  ].filter((s): s is string => typeof s === 'string' && s.trim().length > 0)

  const provided = (explicitSecrets ?? []).filter(
    (s): s is string => typeof s === 'string' && s.trim().length > 0,
  )

  // Keep deterministic order while deduplicating.
  const all = [...provided, ...envSecrets]
  return all.filter((secret, idx) => all.indexOf(secret) === idx)
}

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
 *   At least one secret must be available either from explicitSecrets
 *   (account-level secret loaded by the route) or from global env
 *   (`META_APP_SECRET` / `WHATSAPP_APP_SECRET`). If no secret exists,
 *   we fail closed and reject every request.
 */
export function verifyMetaWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  explicitSecrets?: string[],
): boolean {
  const secrets = normalizeCandidateSecrets(explicitSecrets)
  if (secrets.length === 0) {
    console.error(
      '[webhook] META_APP_SECRET/WHATSAPP_APP_SECRET is not set — rejecting request. ' +
        'Configure a global env secret or save an account-level app secret ' +
        'to enable signature verification.',
    )
    return false
  }

  if (!signatureHeader) return false

  const normalizedHeader = signatureHeader.trim()
  const headerValue = normalizedHeader.startsWith('sha256=')
    ? normalizedHeader.slice('sha256='.length)
    : normalizedHeader

  const signatureBytes = Buffer.from(headerValue)

  for (const secret of secrets) {
    const expectedHex = crypto
      .createHmac('sha256', secret)
      .update(rawBody)
      .digest('hex')
    const expectedBytes = Buffer.from(expectedHex)
    // timingSafeEqual throws on length mismatch.
    if (signatureBytes.length !== expectedBytes.length) continue
    if (crypto.timingSafeEqual(signatureBytes, expectedBytes)) {
      return true
    }
  }

  return false
}
