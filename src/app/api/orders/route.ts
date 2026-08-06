import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { requireRole, toErrorResponse } from '@/lib/auth/account'

export async function GET() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase
    .from('profiles')
    .select('account_id')
    .eq('user_id', user.id)
    .single()
  const accountId = profile?.account_id as string | undefined
  if (!accountId) return NextResponse.json({ orders: [] })

  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('account_id', accountId)
    .order('created_at', { ascending: false })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ orders: data ?? [] })
}

export async function POST(request: Request) {
  try {
    await requireRole('agent')
  } catch (err) {
    return toErrorResponse(err)
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase
    .from('profiles')
    .select('account_id')
    .eq('user_id', user.id)
    .single()
  const accountId = profile?.account_id as string | undefined
  if (!accountId) return NextResponse.json({ error: 'Profile not linked to account' }, { status: 403 })

  const body = await request.json().catch(() => null)
  if (!body || !Array.isArray(body.items) || body.items.length === 0) return NextResponse.json({ error: 'items required' }, { status: 400 })

  const admin = (await import('@/lib/automations/admin-client')).supabaseAdmin()

  const { data: order, error } = await admin.from('orders').insert({
    account_id: accountId,
    user_id: user.id,
    contact_id: body.contact_id ?? null,
    total_amount: 0,
    currency: body.currency ?? 'USD',
    status: 'pending',
    external_reference: body.external_reference ?? null,
  }).select().single()
  if (error || !order) return NextResponse.json({ error: error?.message ?? 'insert failed' }, { status: 500 })

  let total = 0
  for (const it of body.items) {
    const qty = Math.max(1, Math.floor(it.quantity || 1))
    const unit = Number(it.unit_price || 0)
    const lineTotal = qty * unit
    total += lineTotal
    const { error: liErr } = await admin.from('order_items').insert({
      order_id: order.id,
      account_id: accountId,
      product_id: it.product_id ?? null,
      title: it.title,
      quantity: qty,
      unit_price: unit,
      total_price: lineTotal,
    })
    if (liErr) return NextResponse.json({ error: liErr.message }, { status: 500 })
  }

  const { error: updErr } = await admin.from('orders').update({ total_amount: total }).eq('id', order.id)
  if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 })

  return NextResponse.json({ order_id: order.id, total }, { status: 201 })
}
