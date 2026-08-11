"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { useTranslations } from "next-intl"

type MenuItem = {
  id: string
  name: string
  description?: string | null
  price?: number | null
}

type MenuItemPatch = Partial<Pick<MenuItem, "name" | "description" | "price">>

export default function MenuDetailPage({ params }: { params: { id: string } }) {
  const t = useTranslations("Menus.page")
  const { id } = params
  const router = useRouter()

  const [menu, setMenu] = useState<{ id: string; name: string; description?: string } | null>(null)
  const [items, setItems] = useState<MenuItem[]>([])
  const [loading, setLoading] = useState(true)

  const [name, setName] = useState("")
  const [price, setPrice] = useState<number | "">("")
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      setLoading(true)
      const res = await fetch(`/api/menus/${id}`)
      if (!res.ok) {
        router.push('/(dashboard)/menus')
        return
      }
      const json = await res.json()
      if (cancelled) return
      setMenu(json.menu ?? null)
      setItems(json.items ?? [])
      setLoading(false)
    })()
    return () => {
      cancelled = true
    }
  }, [id, router])

  async function handleCreate() {
    const nm = name.trim()
    if (!nm) return
    setCreating(true)
    const body: { menu_id: string; name: string; price?: number } = { menu_id: id, name: nm }
    if (price !== "") body.price = Number(price)
    const res = await fetch('/api/menu-items', { method: 'POST', body: JSON.stringify(body) })
    const json = await res.json()
    if (!res.ok) {
      toast.error(json?.error || t('toastCreateFailed') || 'Failed')
      setCreating(false)
      return
    }
    setName("")
    setPrice("")
    setItems((s) => [json.item, ...s])
    setCreating(false)
    toast.success(t('toastCreated') || 'Created')
  }

  async function handleDelete(itemId: string) {
    if (!confirm('Delete this item?')) return
    const res = await fetch(`/api/menu-items/${itemId}`, { method: 'DELETE' })
    const json = await res.json()
    if (!res.ok) {
      toast.error(json?.error || t('toastDeleteFailed') || 'Failed to delete')
      return
    }
    setItems((s) => s.filter((it) => it.id !== itemId))
    toast.success(t('toastDeleted') || 'Deleted')
  }

  async function handleUpdate(itemId: string, patch: MenuItemPatch) {
    const res = await fetch(`/api/menu-items/${itemId}`, { method: 'PATCH', body: JSON.stringify(patch) })
    const json = await res.json()
    if (!res.ok) {
      toast.error(json?.error || t('toastUpdateFailed') || 'Failed')
      return
    }
    setItems((s) => s.map((it) => (it.id === itemId ? { ...it, ...patch } : it)))
    toast.success(t('toastUpdated') || 'Updated')
  }

  if (loading) return <div className="text-sm text-muted-foreground">{t('loading') || 'Loading...'}</div>
  if (!menu) return <div className="text-sm text-muted-foreground">{t('notFound') || 'Not found'}</div>

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-medium">{menu.name}</h2>
          {menu.description && <p className="text-sm text-muted-foreground">{menu.description}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3">
        <div className="flex gap-2">
          <Input placeholder={t('itemName') || 'Item name'} value={name} onChange={(e) => setName(e.target.value)} />
          <Input placeholder={t('price') || 'Price'} type="number" value={price} onChange={(e) => setPrice(e.target.value === '' ? '' : Number(e.target.value))} />
          <Button onClick={handleCreate} disabled={creating || !name}>{t('create') || 'Create'}</Button>
        </div>

        <div>
          {items.length === 0 ? (
            <div className="text-sm text-muted-foreground">{t('noItems') || 'No items'}</div>
          ) : (
            <ul className="space-y-2">
              {items.map((it) => (
                <li key={it.id} className="flex items-center justify-between rounded border border-border p-3">
                  <div className="flex-1">
                    <div className="font-medium">{it.name}</div>
                    {it.description && <div className="text-sm text-muted-foreground">{it.description}</div>}
                    <div className="mt-2 flex gap-2">
                      <Input defaultValue={it.name} onBlur={(e) => handleUpdate(it.id, { name: e.target.value })} className="w-64 bg-muted text-foreground" />
                      <Input defaultValue={it.price ?? ''} type="number" onBlur={(e) => handleUpdate(it.id, { price: e.target.value === '' ? null : Number(e.target.value) })} className="w-28 bg-muted text-foreground" />
                      <Button onClick={() => handleDelete(it.id)} className="ml-2">Delete</Button>
                    </div>
                  </div>
                  <div className="text-sm text-muted-foreground">{it.price != null ? `$${it.price}` : ''}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
