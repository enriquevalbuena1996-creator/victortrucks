import type { ReactNode } from "react"
import { redirect } from "next/navigation"
import { LogOut, Truck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import { createClient } from "@/lib/supabase/server"
import { logout } from "@/app/auth-actions"

export default async function WorkerLayout({ children }: { children: ReactNode }) {
  let displayName = "Portal del Trabajador"
  if (isSupabaseConfigured()) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) redirect("/login")
    const { data: profile } = await supabase.from("profiles").select("role, display_name").eq("id", user.id).single()
    if (profile?.role !== "worker") redirect("/dashboard")
    displayName = profile.display_name
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Truck className="size-5" /></span>
            <div><p className="font-semibold">RutaFlota</p><p className="max-w-48 truncate text-xs text-muted-foreground">{displayName}</p></div>
          </div>
          {isSupabaseConfigured() && (
            <form action={logout}><Button type="submit" variant="ghost" size="icon" aria-label="Cerrar sesión"><LogOut /></Button></form>
          )}
        </div>
      </header>
      <main className="mx-auto flex max-w-2xl flex-col gap-5 p-4">{children}</main>
    </div>
  )
}
