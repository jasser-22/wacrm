export interface WhatsAppWebhookBody {
  entry?: Array<{
    changes?: Array<{
      value?: {
        metadata?: {
          phone_number_id?: string
        }
      }
    }>
  }>
}

export type MetaWebhookSecretLookup = (
  phoneNumberId: string,
) => Promise<string | null | undefined>

export function extractWebhookPhoneNumberIds(body: WhatsAppWebhookBody): string[] {
  const phoneNumberIds = new Set<string>()

  for (const entry of body.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const phoneNumberId = change.value?.metadata?.phone_number_id
      if (typeof phoneNumberId === 'string' && phoneNumberId.trim().length > 0) {
        phoneNumberIds.add(phoneNumberId)
      }
    }
  }

  return [...phoneNumberIds]
}

export async function resolveMetaWebhookSecret(
  body: WhatsAppWebhookBody,
  lookup: MetaWebhookSecretLookup,
  fallbackSecret?: string | null,
): Promise<string | undefined> {
  for (const phoneNumberId of extractWebhookPhoneNumberIds(body)) {
    const secret = await lookup(phoneNumberId)
    if (typeof secret === 'string' && secret.trim().length > 0) {
      return secret.trim()
    }
  }

  const trimmedFallback = fallbackSecret?.trim()
  return trimmedFallback && trimmedFallback.length > 0 ? trimmedFallback : undefined
}