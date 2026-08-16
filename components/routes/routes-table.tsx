"use client"

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { RouteStatusBadge } from "@/components/shared/status-badge"
import { RouteActionsMenu } from "@/components/routes/route-actions-menu"
import { useData, getWorkerById, getTruckById, getContractorById } from "@/lib/store"
import { useRouteUI } from "@/components/routes/route-ui-provider"
import { formatTime12, formatDateShort } from "@/lib/format"
import { routeTypeLabels, workerRoleLabels } from "@/lib/labels"
import type { Route } from "@/lib/types"

function initials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()
}

interface RoutesTableProps {
  routes: Route[]
  showDate?: boolean
}

export function RoutesTable({ routes, showDate = false }: RoutesTableProps) {
  const { workers, trucks, contractors } = useData()
  const { openRouteDrawer } = useRouteUI()

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Ruta</TableHead>
            {showDate && <TableHead>Fecha</TableHead>}
            <TableHead>Horario</TableHead>
            <TableHead>Contratista</TableHead>
            <TableHead>Trabajadores</TableHead>
            <TableHead>Camión</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {routes.map((route) => {
            const assignedWorkerIds = route.workerIds?.length
              ? route.workerIds
              : [route.driverId, route.helperId].filter(Boolean) as string[]
            const assignedWorkers = assignedWorkerIds
              .map((id) => getWorkerById(workers, id))
              .filter((worker): worker is NonNullable<typeof worker> => Boolean(worker))
            const truck = getTruckById(trucks, route.truckId)
            const contractor = getContractorById(contractors, route.contractorId)
            return (
              <TableRow
                key={route.id}
                className="cursor-pointer"
                onClick={() => openRouteDrawer(route.id)}
              >
                <TableCell>
                  <div className="flex flex-col">
                    <span className="font-medium">#{route.number}</span>
                    <span className="text-xs text-muted-foreground">{routeTypeLabels[route.type]}</span>
                  </div>
                </TableCell>
                {showDate && <TableCell className="whitespace-nowrap text-sm">{formatDateShort(route.date)}</TableCell>}
                <TableCell className="whitespace-nowrap text-sm">
                  {formatTime12(route.startTime)}
                  <span className="text-muted-foreground"> – {formatTime12(route.estimatedEndTime)}</span>
                </TableCell>
                <TableCell className="max-w-40 truncate text-sm">{contractor?.company ?? "—"}</TableCell>
                <TableCell>
                  {assignedWorkers.length ? (
                    <div className="space-y-1.5">
                      {assignedWorkers.map((worker) => (
                        <div key={worker.id} className="flex items-center gap-2">
                          <Avatar className="size-7">
                            <AvatarFallback className="text-xs">{initials(worker.name)}</AvatarFallback>
                          </Avatar>
                          <span className="whitespace-nowrap text-sm">
                            {worker.name} <span className="text-xs text-muted-foreground">— {workerRoleLabels[worker.role]}</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="text-sm text-muted-foreground">Sin asignar</span>
                  )}
                </TableCell>
                <TableCell className="text-sm">{truck ? `#${truck.number}` : "—"}</TableCell>
                <TableCell>
                  <RouteStatusBadge status={route.status} />
                </TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <RouteActionsMenu route={route} />
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
