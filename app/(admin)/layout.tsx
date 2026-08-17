import type { ReactNode } from "react"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/layout/app-sidebar"
import { AppHeader } from "@/components/layout/app-header"
import { RouteUIProvider } from "@/components/routes/route-ui-provider"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"

export default async function AdminLayout({ children }: { children: ReactNode }) {
  if (!isSupabaseConfigured()) redirect("/login?error=configuration")

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, display_name")
    .eq("id", user.id)
    .single()
  if (profile?.role === "worker") redirect("/worker")
  if (profile?.role !== "admin") redirect("/login?error=profile")

  return (
    <SidebarProvider>
      <RouteUIProvider>
        <AppSidebar displayName={profile.display_name} email={user.email ?? ""} />
        <SidebarInset>
          <AppHeader />
          <main className="flex flex-1 flex-col gap-6 p-4 sm:p-6">{children}</main>
        </SidebarInset>
      </RouteUIProvider>
    </SidebarProvider>
  )
}
