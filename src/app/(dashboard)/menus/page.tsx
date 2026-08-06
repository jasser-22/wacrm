"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import { useAuth } from "@/hooks/use-auth"
import { useTranslations } from "next-intl"

export default function MenusPage() {
  const t = useTranslations("Menus.page")
  const supabase = createClient()
  const { accountId } = useAuth()

  const [menus, setMenus] = useState<{ id: string; name: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState("")

  useEffect(() => {
    let cancelled = false
    void (async () => {
      setLoading(true)
      const { data, error } = await supabase.from("menus").select("*").order("created_at", { ascending: false })
      if (!cancelled) {
        if (error) {
          console.error("Failed to load menus:", error.message)
          setMenus([])
        } else {
          setMenus((data ?? []) as { id: string; name: string }[])
        }
        setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [supabase])

  async function handleCreate() {
    const nm = name.trim()
    if (!nm || !accountId) return
    setCreating(true)
    const { data, error } = await supabase.from("menus").insert({ name: nm, account_id: accountId }).select().single()
    if (error || !data) {
      toast.error(t("toastCreateFailed") || "Failed to create menu")
      setCreating(false)
      return
    }
    setName("")
    setMenus((prev) => [data, ...prev])
    setCreating(false)
    toast.success(t("toastCreated") || "Menu created")
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">{t("title") || "Menus"}</h2>
        <div className="flex items-center gap-2">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("placeholder") || "New menu name"} />
          <Button onClick={handleCreate} disabled={creating || !name}>
            {t("create") || "Create"}
          </Button>
        </div>
      </div>
      <div>
        {loading ? (
          <div className="text-sm text-muted-foreground">{t("loading") || "Loading..."}</div>
        ) : menus.length === 0 ? (
          <div className="text-sm text-muted-foreground">{t("empty") || "No menus yet"}</div>
        ) : (
          <ul className="space-y-2">
            {menus.map((m) => (
              <li key={m.id} className="flex items-center justify-between rounded border border-border p-3">
                <div className="font-medium">
                  <Link href={`/(dashboard)/menus/${m.id}`} className="underline">
                    {m.name}
                  </Link>
                </div>
                <div className="text-sm text-muted-foreground">{m.id}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
