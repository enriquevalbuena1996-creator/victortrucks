"use client"

import * as React from "react"
import { toast } from "sonner"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { SearchableSelect } from "@/components/shared/searchable-select"
import { useData } from "@/lib/store"
import { truckStatusLabels, workerRoleLabels } from "@/lib/labels"
import type { Route } from "@/lib/types"

interface ReassignDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  route: Route | null
}

export function ReassignDialog({ open, onOpenChange, route }: ReassignDialogProps) {
  const { workers, trucks, routes, assignRoute } = useData()
  const [driverId, setDriverId] = React.useState<string | null>(null)
  const [helperId, setHelperId] = React.useState<string | null>(null)
  const [truckId, setTruckId] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (open && route) {
      setDriverId(route.driverId ?? null)
      setHelperId(route.helperId ?? null)
      setTruckId(route.truckId ?? null)
    }
  }, [open, route])

  if (!route) return null

  const workerOptions = workers
    .filter((worker) => worker.active)
    .map((worker) => ({ value: worker.id, label: `${worker.name} — ${workerRoleLabels[worker.role]}` }))
  const truckOptions = trucks
    .filter((truck) => {
      if (truck.active === false || truck.status === "maintenance" || truck.status === "out_of_service" || truck.status === "inactive") {
        return false
      }
      return !routes.some((candidate) =>
        candidate.id !== route.id
        && candidate.truckId === truck.id
        && candidate.date === route.date
        && candidate.status !== "cancelled"
        && candidate.status !== "completed"
        && route.startTime < candidate.estimatedEndTime
        && route.estimatedEndTime > candidate.startTime,
      )
    })
    .map((truck) => ({
      value: truck.id,
      label: `Camión #${truck.number}`,
      hint: `${truck.make} ${truck.model} · ${truckStatusLabels[truck.status]}`,
    }))

  const handleSave = () => {
    if (driverId && helperId && driverId === helperId) {
      toast.error("No puedes asignar el mismo trabajador dos veces.")
      return
    }
    if (truckId && !truckOptions.some((option) => option.value === truckId)) {
      toast.error("El camión seleccionado no está disponible para esta ruta.")
      return
    }
    assignRoute(route.id, { driverId, helperId, truckId })
    toast.success(`Ruta #${route.number} reasignada`)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reasignar Ruta #{route.number}</DialogTitle>
          <DialogDescription>Selecciona el conductor, ayudante y camión para esta ruta.</DialogDescription>
        </DialogHeader>
        <FieldGroup className="gap-4">
          <Field>
            <FieldLabel>Trabajador principal</FieldLabel>
            <SearchableSelect options={workerOptions} value={driverId} onChange={setDriverId} placeholder="Sin asignar" />
          </Field>
          <Field>
            <FieldLabel>Trabajador adicional</FieldLabel>
            <SearchableSelect options={workerOptions} value={helperId} onChange={setHelperId} placeholder="Sin asignar" />
          </Field>
          <Field>
            <FieldLabel>Camión</FieldLabel>
            <SearchableSelect options={truckOptions} value={truckId} onChange={setTruckId} placeholder="Sin asignar" />
          </Field>
        </FieldGroup>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSave}>Guardar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
