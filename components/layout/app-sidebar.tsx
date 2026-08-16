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
  Truck as TruckLogo,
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
import { currentAdmin } from "@/lib/mock-data"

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

export function AppSidebar() {
  const pathname = usePathname()

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <TruckLogo className="size-5" aria-hidden />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-semibold">RutaFlota</p>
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
            <AvatarFallback className="bg-sidebar-primary text-sidebar-primary-foreground">MG</AvatarFallback>
          </Avatar>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-medium">{currentAdmin.name}</p>
            <p className="truncate text-xs text-sidebar-foreground/60">{currentAdmin.role}</p>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  )
}
