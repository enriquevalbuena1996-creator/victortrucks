"use client"

import * as React from "react"
import { toast } from "sonner"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { SearchableSelect } from "@/components/shared/searchable-select"
import { useData } from "@/lib/store"
import { workerRoleLabels } from "@/lib/labels"
import type { Route } from "@/lib/types"

interface ReassignDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  route: Route | null
}

export function ReassignDialog({ open, onOpenChange, route }: ReassignDialogProps) {
  const { workers, trucks, assignRoute } = useData()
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

  const driverOptions = workers
    .filter((w) => w.role !== "helper")
    .map((w) => ({ value: w.id, label: w.name, hint: workerRoleLabels[w.role] }))
  const helperOptions = workers
    .filter((w) => w.role !== "driver")
    .map((w) => ({ value: w.id, label: w.name, hint: workerRoleLabels[w.role] }))
  const truckOptions = trucks.map((t) => ({ value: t.id, label: `Camión #${t.number}`, hint: `${t.make} ${t.model}` }))

  const handleSave = () => {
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
            <FieldLabel>Conductor</FieldLabel>
            <SearchableSelect options={driverOptions} value={driverId} onChange={setDriverId} placeholder="Sin asignar" />
          </Field>
          <Field>
            <FieldLabel>Ayudante</FieldLabel>
            <SearchableSelect options={helperOptions} value={helperId} onChange={setHelperId} placeholder="Sin asignar" />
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
