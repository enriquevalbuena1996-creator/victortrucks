import type { ReactNode } from "react"
import { redirect } from "next/navigation"
import { LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import { createClient } from "@/lib/supabase/server"
import { logout } from "@/app/auth-actions"
import { BrandLogo } from "@/components/shared/brand-logo"

export default async function WorkerLayout({ children }: { children: ReactNode }) {
  if (!isSupabaseConfigured()) redirect("/login?error=configuration")

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")
  const { data: profile } = await supabase.from("profiles").select("role, display_name").eq("id", user.id).single()
  if (profile?.role === "admin") redirect("/dashboard")
  if (profile?.role !== "worker") redirect("/login?error=profile")
  const { data: worker } = await supabase
    .from("workers")
    .select("id")
    .eq("user_id", user.id)
    .eq("active", true)
    .maybeSingle()
  if (!worker) redirect("/login?error=profile")
  const displayName = profile.display_name

  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-20 border-b-2 border-b-[#bf0a30] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <BrandLogo priority className="w-16" />
            <div><p className="font-semibold">RutaFlota</p><p className="max-w-48 truncate text-xs text-muted-foreground">{displayName}</p></div>
          </div>
          <form action={logout}><Button type="submit" variant="ghost" size="icon" aria-label="Cerrar sesión"><LogOut /></Button></form>
        </div>
      </header>
      <main className="mx-auto flex max-w-2xl flex-col gap-5 p-4">{children}</main>
    </div>
  )
}
