import { supabaseAdmin } from '@/lib/automations/admin-client'

export async function createOrderAction(args: {
  automationAccountId: string
  automationUserId: string
  contactId: string | null
  config: {
    items: { product_id?: string; title: string; quantity: number; unit_price: number }[]
    currency?: string
    external_reference?: string | null
  }
}) {
  const { automationAccountId, automationUserId, contactId, config } = args
  const db = supabaseAdmin()

  const { data: order, error } = await db
    .from('orders')
    .insert({
      account_id: automationAccountId,
      user_id: automationUserId,
      contact_id: contactId,
      total_amount: 0,
      currency: config.currency ?? 'USD',
      status: 'pending',
      external_reference: config.external_reference ?? null,
    })
    .select()
    .single()

  if (error || !order) throw new Error('failed to create order')

  let total = 0
  for (const it of config.items || []) {
    const qty = Math.max(1, Math.floor(it.quantity || 1))
    const unit = Number(it.unit_price || 0)
    const lineTotal = qty * unit
    total += lineTotal
    const { error: liErr } = await db.from('order_items').insert({
      order_id: order.id,
      account_id: automationAccountId,
      product_id: it.product_id ?? null,
      title: it.title,
      quantity: qty,
      unit_price: unit,
      total_price: lineTotal,
    })
    if (liErr) throw new Error('failed to insert order item')
  }

  const { error: updErr } = await db.from('orders').update({ total_amount: total }).eq('id', order.id)
  if (updErr) throw new Error('failed to update order total')

  return { orderId: order.id, total }
}

export default createOrderAction
