"use client"

import { MoreHorizontal, Eye, Pencil, Copy, Users, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useData } from "@/lib/store"
import { useRouteUI } from "@/components/routes/route-ui-provider"
import type { Route } from "@/lib/types"
import { toast } from "sonner"

export function RouteActionsMenu({ route }: { route: Route }) {
  const { duplicateRoute, deleteRoute } = useData()
  const { openRouteDrawer, openEditRoute, openReassign } = useRouteUI()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon" className="size-8" aria-label="Acciones de ruta" />}
      >
        <MoreHorizontal className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={() => openRouteDrawer(route.id)}>
            <Eye />
            Ver
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => openEditRoute(route)}>
            <Pencil />
            Editar
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => {
              duplicateRoute(route.id)
              toast.success(`Ruta #${route.number} duplicada`)
            }}
          >
            <Copy />
            Duplicar
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => openReassign(route)}>
            <Users />
            Reasignar
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={() => {
            deleteRoute(route.id)
            toast.success(`Ruta #${route.number} eliminada`)
          }}
        >
          <Trash2 />
          Eliminar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
