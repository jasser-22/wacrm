import type { SendMenuStepConfig } from '@/types'
import { supabaseAdmin } from '@/lib/automations/admin-client'
import type { InteractiveMessagePayload } from '@/lib/whatsapp/interactive'
import { validateInteractivePayload } from '@/lib/whatsapp/interactive'
import { engineSendInteractive } from '@/lib/automations/meta-send'

export async function sendMenuAction(args: {
  automationAccountId: string
  automationUserId: string
  conversationId: string
  contactId: string
  config: SendMenuStepConfig
}): Promise<string> {
  const { automationAccountId, automationUserId, conversationId, contactId, config } = args
  const db = supabaseAdmin()

  if (!config.menu_id) throw new Error('send_menu needs menu_id')

  const { data: menu } = await db
    .from('menus')
    .select('id, name, description')
    .eq('id', config.menu_id)
    .eq('account_id', automationAccountId)
    .maybeSingle()
  if (!menu) throw new Error('menu not found')

  const { data: items } = await db
    .from('menu_items')
    .select('id, title, description, price')
    .eq('menu_id', config.menu_id)
    .eq('account_id', automationAccountId)
    .order('position', { ascending: true })

  const rows = (items ?? []).slice(0, Math.max(1, config.max_items ?? 10)).map((it: any) => ({
    id: `mi_${it.id}`,
    title: it.title,
    description: it.description || (it.price ? String(it.price) : undefined),
  }))

  const payload: InteractiveMessagePayload = {
    kind: 'list',
    body: config.body ?? menu.description ?? `Menu: ${menu.name}`,
    header: config.header ?? menu.name,
    footer: config.footer ?? undefined,
    button_label: config.button_label ?? 'Ver opciones',
    sections: [{ title: menu.name, rows }],
  }

  const check = validateInteractivePayload(payload)
  if (!check.ok) throw new Error(`send_menu invalid payload: ${check.error}`)

  const { whatsapp_message_id } = await engineSendInteractive({
    accountId: automationAccountId,
    userId: automationUserId,
    conversationId,
    contactId,
    payload,
  })

  return `menu sent via Meta (${whatsapp_message_id})`
}

export default sendMenuAction
