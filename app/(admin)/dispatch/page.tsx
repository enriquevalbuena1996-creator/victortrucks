"use client"

import * as React from "react"
import { toast } from "sonner"
import { DndContext, useDraggable, useDroppable, type DragEndEvent } from "@dnd-kit/core"
import { CSS } from "@dnd-kit/utilities"
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, MapPin, Plus, Truck } from "lucide-react"
import { PageHeader } from "@/components/shared/page-header"
import { RouteStatusBadge, WorkerStatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { useData, getContractorById, getTruckById } from "@/lib/store"
import { useRouteUI } from "@/components/routes/route-ui-provider"
import { getWorkWeekDates } from "@/lib/mock-data"
import { formatDateShort, formatTime12, parseISODate, toISODate } from "@/lib/format"
import { workerRoleLabels } from "@/lib/labels"
import { routeHasWorker } from "@/lib/selectors"
import { cn } from "@/lib/utils"
import type { Route, Worker } from "@/lib/types"

function initials(name: string) {
  return name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase()
}

function RouteCard({ route }: { route: Route }) {
  const { contractors, trucks } = useData()
  const { openRouteDrawer } = useRouteUI()
  const contractor = getContractorById(contractors, route.contractorId)
  const truck = getTruckById(trucks, route.truckId)
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `route-${route.id}`,
    data: { routeId: route.id },
  })

  return (
    <button
      ref={setNodeRef}
      type="button"
      style={{ transform: CSS.Translate.toString(transform) }}
      onClick={() => openRouteDrawer(route.id)}
      className={cn(
        "w-full cursor-grab rounded-lg border bg-card p-2.5 text-left shadow-sm transition hover:border-primary/40 hover:shadow-md active:cursor-grabbing",
        isDragging && "z-50 opacity-70 shadow-lg",
      )}
      {...listeners}
      {...attributes}
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold">Ruta #{route.number}</p>
          <p className="truncate text-xs text-muted-foreground">{contractor?.company ?? "Sin contratista"}</p>
        </div>
        <RouteStatusBadge status={route.status} className="px-1.5 text-[10px]" />
      </div>
      <div className="space-y-1 text-xs text-muted-foreground">
        <p className="flex items-center gap-1.5"><Clock3 className="size-3" />{formatTime12(route.startTime)}</p>
        <p className="flex items-center gap-1.5"><Truck className="size-3" />{truck ? `Camión #${truck.number}` : "Sin camión"}</p>
        <p className="flex items-center gap-1.5"><MapPin className="size-3" /><span className="truncate">{route.origin} → {route.destination}</span></p>
      </div>
    </button>
  )
}

function DispatchCell({ worker, date, routes }: { worker: Worker; date: string; routes: Route[] }) {
  const { openCreateRoute } = useRouteUI()
  const { setNodeRef, isOver } = useDroppable({ id: `${worker.id}|${date}` })

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "group min-h-40 space-y-2 border-l p-2 transition-colors",
        isOver && "bg-primary/10",
      )}
    >
      {routes.map((route) => <RouteCard key={route.id} route={route} />)}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="w-full opacity-0 group-hover:opacity-100"
        onClick={() => openCreateRoute({ date, driverId: worker.role === "helper" ? null : worker.id })}
      >
        <Plus /> Agregar
      </Button>
    </div>
  )
}

export default function DispatchPage() {
  const { routes, workers, updateRoute, assignRoute } = useData()
  const { openCreateRoute } = useRouteUI()
  const [weekAnchor, setWeekAnchor] = React.useState(() => new Date())
  const weekDates = React.useMemo(() => getWorkWeekDates(weekAnchor), [weekAnchor])
  const weekRoutes = routes.filter((route) => weekDates.includes(route.date))
  const unassignedRoutes = weekRoutes.filter((route) => !route.driverId || route.status === "unassigned")

  const moveWeek = (days: number) => {
    setWeekAnchor((current) => {
      const next = new Date(current)
      next.setDate(next.getDate() + days)
      return next
    })
  }

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over) return
    const routeId = active.data.current?.routeId as string | undefined
    const [workerId, date] = String(over.id).split("|")
    const worker = workers.find((item) => item.id === workerId)
    if (!routeId || !worker || !date) return

    const route = routes.find((item) => item.id === routeId)
    if (route?.truckId) {
      const conflict = routes.some((candidate) =>
        candidate.id !== route.id
        && candidate.truckId === route.truckId
        && candidate.date === date
        && candidate.status !== "cancelled"
        && candidate.status !== "completed"
        && route.startTime < candidate.estimatedEndTime
        && route.estimatedEndTime > candidate.startTime,
      )
      if (conflict) {
        toast.error("El camión de esta ruta ya está ocupado en ese horario.")
        return
      }
    }
    const workerIds = [...new Set([...(route?.workerIds ?? [route?.driverId, route?.helperId].filter(Boolean) as string[]), worker.id])]
    updateRoute(routeId, { date, workerIds })
    if (worker.role === "helper") {
      assignRoute(routeId, { helperId: worker.id })
    } else {
      assignRoute(routeId, { driverId: worker.id })
    }
  }

  const start = formatDateShort(weekDates[0])
  const end = formatDateShort(weekDates[5])

  return (
    <DndContext onDragEnd={handleDragEnd}>
      <PageHeader
        title="Calendario de Rutas"
        description="Organiza la semana arrastrando rutas entre trabajadores y días."
        actions={<Button onClick={() => openCreateRoute({ date: toISODate(new Date()) })}><Plus /> Agregar Ruta</Button>}
      />

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>Semana de trabajo</CardTitle>
            <p className="text-sm text-muted-foreground">{start} – {end}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" aria-label="Semana anterior" onClick={() => moveWeek(-7)}><ChevronLeft /></Button>
            <Button variant="outline" onClick={() => setWeekAnchor(new Date())}><CalendarDays /> Hoy</Button>
            <Button variant="outline" size="icon" aria-label="Semana siguiente" onClick={() => moveWeek(7)}><ChevronRight /></Button>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <div className="min-w-[1380px] overflow-hidden rounded-lg border">
            <div className="grid grid-cols-[220px_repeat(6,minmax(190px,1fr))] bg-muted/50">
              <div className="p-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Trabajador</div>
              {weekDates.map((date) => (
                <div key={date} className={cn("border-l p-3", date === toISODate(new Date()) && "bg-primary/10")}>
                  <p className="font-semibold capitalize">{parseISODate(date).toLocaleDateString("es-ES", { weekday: "long" })}</p>
                  <p className="text-xs text-muted-foreground">{formatDateShort(date)}</p>
                </div>
              ))}
            </div>
            {workers.filter((worker) => worker.active).map((worker) => (
              <div key={worker.id} className="grid grid-cols-[220px_repeat(6,minmax(190px,1fr))] border-t">
                <div className="flex items-start gap-3 bg-muted/20 p-3">
                  <Avatar className="size-9"><AvatarFallback>{initials(worker.name)}</AvatarFallback></Avatar>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{worker.name}</p>
                    <p className="mb-2 text-xs text-muted-foreground">{workerRoleLabels[worker.role]}</p>
                    <WorkerStatusBadge status={worker.status} />
                  </div>
                </div>
                {weekDates.map((date) => (
                  <DispatchCell
                    key={date}
                    worker={worker}
                    date={date}
                    routes={weekRoutes
                      .filter((route) => route.date === date && routeHasWorker(route, worker.id))
                      .sort((a, b) => a.startTime.localeCompare(b.startTime))}
                  />
                ))}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Rutas sin Asignar ({unassignedRoutes.length})</CardTitle>
          <p className="text-sm text-muted-foreground">Arrastra una ruta a un trabajador y día para asignarla.</p>
        </CardHeader>
        <CardContent>
          {unassignedRoutes.length ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {unassignedRoutes.map((route) => <RouteCard key={route.id} route={route} />)}
            </div>
          ) : (
            <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
              Todas las rutas de esta semana están asignadas.
            </p>
          )}
        </CardContent>
      </Card>
    </DndContext>
  )
}
