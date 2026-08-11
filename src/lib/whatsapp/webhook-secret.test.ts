import { describe, expect, it } from 'vitest'
import {
  extractWebhookPhoneNumberIds,
  resolveMetaWebhookSecret,
} from './webhook-secret'

describe('extractWebhookPhoneNumberIds', () => {
  it('deduplicates phone number IDs from webhook changes', () => {
    const body = {
      entry: [
        {
          changes: [
            { value: { metadata: { phone_number_id: '111' } } },
            { value: { metadata: { phone_number_id: '111' } } },
          ],
        },
        {
          changes: [{ value: { metadata: { phone_number_id: '222' } } }],
        },
      ],
    }

    expect(extractWebhookPhoneNumberIds(body)).toEqual(['111', '222'])
  })
})

describe('resolveMetaWebhookSecret', () => {
  it('uses the first account-level secret that is found', async () => {
    const body = {
      entry: [
        {
          changes: [{ value: { metadata: { phone_number_id: '111' } } }],
        },
      ],
    }

    const lookup = async (phoneNumberId: string) => {
      return phoneNumberId === '111' ? 'account-secret' : undefined
    }

    await expect(
      resolveMetaWebhookSecret(body, lookup, 'fallback-secret'),
    ).resolves.toBe('account-secret')
  })

  it('falls back to the global secret when the account has none', async () => {
    const body = {
      entry: [
        {
          changes: [{ value: { metadata: { phone_number_id: '111' } } }],
        },
      ],
    }

    await expect(
      resolveMetaWebhookSecret(body, async () => undefined, 'fallback-secret'),
    ).resolves.toBe('fallback-secret')
  })
})