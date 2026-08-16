"use client"

import { SidebarTrigger } from "@/components/ui/sidebar"
import { Separator } from "@/components/ui/separator"
import { GlobalSearch } from "@/components/layout/global-search"
import { NotificationsMenu } from "@/components/layout/notifications-menu"
import { LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import { logout } from "@/app/auth-actions"
import { isSupabaseConfigured } from "@/lib/supabase/config"

export function AppHeader() {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:px-6">
      <SidebarTrigger />
      <Separator orientation="vertical" className="mr-1 h-6" />
      <div className="flex flex-1 justify-start">
        <GlobalSearch />
      </div>
      <NotificationsMenu />
      {isSupabaseConfigured() && (
        <form action={logout}>
          <Button type="submit" variant="ghost" size="icon" aria-label="Cerrar sesión"><LogOut /></Button>
        </form>
      )}
    </header>
  )
}
