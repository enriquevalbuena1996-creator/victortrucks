"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  CalendarRange,
  Route as RouteIcon,
  Users,
  Truck,
  Building2,
  BarChart3,
  Settings,
} from "lucide-react"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { BrandLogo } from "@/components/shared/brand-logo"

const navItems = [
  { title: "Panel de Control", href: "/dashboard", icon: LayoutDashboard },
  { title: "Calendario de Rutas", href: "/dispatch", icon: CalendarRange },
  { title: "Rutas", href: "/routes", icon: RouteIcon },
  { title: "Trabajadores", href: "/workers", icon: Users },
  { title: "Camiones", href: "/trucks", icon: Truck },
  { title: "Contratistas", href: "/contractors", icon: Building2 },
  { title: "Reportes", href: "/reports", icon: BarChart3 },
  { title: "Configuración", href: "/settings", icon: Settings },
]

export function AppSidebar({ displayName, email }: { displayName: string; email: string }) {
  const pathname = usePathname()
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "AD"

  return (
    <Sidebar>
      <SidebarHeader className="border-b p-3">
        <div className="flex flex-col items-center gap-1 overflow-hidden">
          <BrandLogo priority className="w-36 group-data-[collapsible=icon]:w-8" />
          <div className="text-center leading-tight group-data-[collapsible=icon]:hidden">
            <p className="text-sm font-semibold text-primary">RutaFlota</p>
            <p className="text-xs text-sidebar-foreground/60">Gestión de Despacho</p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Operaciones</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton isActive={active} tooltip={item.title} render={<Link href={item.href} />}>
                      <item.icon aria-hidden />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

      </SidebarContent>

      <SidebarFooter className="p-3">
        <div className="flex items-center gap-3 rounded-lg bg-sidebar-accent p-2.5">
          <Avatar className="size-9">
            <AvatarFallback className="bg-sidebar-primary text-sidebar-primary-foreground">{initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-medium">{displayName}</p>
            <p className="truncate text-xs text-sidebar-foreground/60">{email || "Administrador"}</p>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  )
}
