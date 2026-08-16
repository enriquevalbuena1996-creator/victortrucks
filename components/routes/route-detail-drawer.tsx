"use client"

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { RouteStatusBadge } from "@/components/shared/status-badge"
import { useData, getWorkerById, getTruckById, getContractorById } from "@/lib/store"
import { formatDateLong, formatTime12, formatCurrency } from "@/lib/format"
import { routeTypeLabels } from "@/lib/labels"
import { sampleRouteTimeline } from "@/lib/mock-data"
import type { Route } from "@/lib/types"
import {
  Pencil,
  Users,
  Play,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Building2,
  Truck as TruckIcon,
  Clock,
  DollarSign,
} from "lucide-react"
import { toast } from "sonner"

interface RouteDetailDrawerProps {
  route: Route | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onEdit: (route: Route) => void
  onReassign: (route: Route) => void
}

function InfoRow({ icon: Icon, label, value }: { icon: typeof MapPin; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
      <div className="min-w-0 space-y-0.5">
        <p className="text-xs text-muted-foreground">{label}</p>
        <div className="text-sm font-medium">{value}</div>
      </div>
    </div>
  )
}

export function RouteDetailDrawer({ route, open, onOpenChange, onEdit, onReassign }: RouteDetailDrawerProps) {
  const { workers, trucks, contractors, setRouteStatus } = useData()

  if (!route) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-full sm:max-w-md">
          <SheetHeader>
            <SheetTitle className="sr-only">Detalle de ruta</SheetTitle>
          </SheetHeader>
        </SheetContent>
      </Sheet>
    )
  }

  const driver = getWorkerById(workers, route.driverId)
  const helper = getWorkerById(workers, route.helperId)
  const assignedWorkers = (route.workerIds?.length
    ? route.workerIds.map((id) => getWorkerById(workers, id)).filter(Boolean)
    : [driver, helper].filter(Boolean))
  const truck = getTruckById(trucks, route.truckId)
  const contractor = getContractorById(contractors, route.contractorId)

  const changeStatus = (status: Route["status"], msg: string) => {
    setRouteStatus(route.id, status)
    toast.success(msg)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-md">
        <SheetHeader className="border-b p-6">
          <div className="flex items-center justify-between gap-2">
            <SheetTitle className="text-xl">Ruta #{route.number}</SheetTitle>
            <RouteStatusBadge status={route.status} />
          </div>
          <SheetDescription>{contractor?.company ?? "Sin contratista"}</SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-5 p-6">
          <div className="grid grid-cols-2 gap-4">
            <InfoRow icon={Building2} label="Contratista" value={contractor?.company ?? "—"} />
            <InfoRow icon={Clock} label="Tipo" value={routeTypeLabels[route.type]} />
            <InfoRow icon={MapPin} label="Fecha" value={formatDateLong(route.date)} />
            <InfoRow
              icon={Clock}
              label="Horario"
              value={`${formatTime12(route.startTime)} – ${formatTime12(route.estimatedEndTime)}`}
            />
          </div>

          <Separator />

          <div className="grid grid-cols-2 gap-4">
            <InfoRow icon={Users} label="Trabajadores asignados" value={assignedWorkers.map((worker) => worker?.name).join(", ") || "Sin asignar"} />
            <InfoRow icon={TruckIcon} label="Camión" value={truck ? `#${truck.number}` : "Sin asignar"} />
          </div>

          <Separator />

          <div className="space-y-4">
            <InfoRow icon={MapPin} label="Recolección" value={route.origin} />
            <InfoRow icon={MapPin} label="Destino" value={route.destination} />
            {route.additionalStops.length > 0 ? (
              <InfoRow
                icon={MapPin}
                label="Paradas adicionales"
                value={
                  <ul className="space-y-0.5">
                    {route.additionalStops.map((s) => (
                      <li key={s.id}>{s.address}</li>
                    ))}
                  </ul>
                }
              />
            ) : null}
          </div>

          <Separator />

          <div className="grid grid-cols-2 gap-4">
            <InfoRow icon={DollarSign} label="Pago de ruta" value={formatCurrency(route.routePay)} />
            <InfoRow icon={DollarSign} label="Pago a trabajadores" value={formatCurrency(route.workerPay)} />
          </div>

          {route.notes ? (
            <>
              <Separator />
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Notas internas</p>
                <p className="rounded-md bg-muted p-3 text-sm">{route.notes}</p>
              </div>
            </>
          ) : null}

          <Separator />

          <div className="space-y-3">
            <p className="text-sm font-semibold">Línea de tiempo</p>
            <ol className="relative space-y-4 border-l border-border pl-5">
              {sampleRouteTimeline.map((event, i) => (
                <li key={i} className="relative">
                  <span className="absolute -left-[1.6rem] top-1 size-2.5 rounded-full bg-primary ring-4 ring-background" />
                  <p className="text-sm font-medium">{event.label}</p>
                  <p className="text-xs text-muted-foreground">{formatTime12(event.time)}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <SheetFooter className="mt-auto grid grid-cols-2 gap-2 border-t p-6">
          <Button variant="outline" onClick={() => onEdit(route)}>
            <Pencil data-icon="inline-start" />
            Editar Ruta
          </Button>
          <Button variant="outline" onClick={() => onReassign(route)}>
            <Users data-icon="inline-start" />
            Reasignar
          </Button>
          <Button variant="outline" onClick={() => changeStatus("in_progress", `Ruta #${route.number} en ruta`)}>
            <Play data-icon="inline-start" />
            Marcar En Ruta
          </Button>
          <Button variant="outline" onClick={() => changeStatus("completed", `Ruta #${route.number} completada`)}>
            <CheckCircle2 data-icon="inline-start" />
            Marcar Completada
          </Button>
          <Button
            variant="outline"
            className="col-span-2 text-red-600 hover:text-red-700"
            onClick={() => changeStatus("problem", `Problema reportado en Ruta #${route.number}`)}
          >
            <AlertTriangle data-icon="inline-start" />
            Reportar Problema
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
