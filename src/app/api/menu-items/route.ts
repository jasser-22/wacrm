import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { requireRole, toErrorResponse } from '@/lib/auth/account'
import { supabaseAdmin } from '@/lib/automations/admin-client'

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
  if (!body || !body.menu_id || !body.name) return NextResponse.json({ error: 'menu_id and name required' }, { status: 400 })

  const admin = supabaseAdmin()
  // verify menu belongs to account
  const { data: menu } = await admin.from('menus').select('id, account_id').eq('id', body.menu_id).maybeSingle()
  if (!menu || menu.account_id !== accountId) return NextResponse.json({ error: 'Menu not found' }, { status: 404 })

  const insert = {
    account_id: accountId,
    menu_id: body.menu_id,
    name: body.name,
    description: body.description ?? null,
    price: typeof body.price === 'number' ? body.price : null,
    position: typeof body.position === 'number' ? body.position : null,
  }

  const { data: item, error } = await admin.from('menu_items').insert(insert).select().single()
  if (error || !item) return NextResponse.json({ error: error?.message ?? 'insert failed' }, { status: 500 })
  return NextResponse.json({ item }, { status: 201 })
}
