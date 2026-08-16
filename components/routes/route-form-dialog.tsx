"use client"

import * as React from "react"
import { Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Textarea } from "@/components/ui/textarea"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { SearchableSelect } from "@/components/shared/searchable-select"
import { useData } from "@/lib/store"
import { workerRoleLabels, routeStatusLabels, routeTypeLabels, truckStatusLabels } from "@/lib/labels"
import type { Route, RouteStatus, RouteType, RouteStop } from "@/lib/types"
import { toISODate } from "@/lib/format"

interface RouteFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  route?: Route | null
  defaultDate?: string
  defaultDriverId?: string | null
}

const statusOptions: RouteStatus[] = [
  "unassigned",
  "assigned",
  "in_progress",
  "completed",
  "delayed",
  "cancelled",
  "problem",
]

const typeOptions: RouteType[] = ["delivery", "pickup", "line_haul", "local"]

let stopCounter = 0

export function RouteFormDialog({ open, onOpenChange, route, defaultDate, defaultDriverId }: RouteFormDialogProps) {
  const { workers, trucks, contractors, routes, addRoute, updateRoute } = useData()
  const isEdit = Boolean(route)

  const buildInitial = React.useCallback((): Route => {
    if (route) {
      return {
        ...route,
        additionalStops: [...route.additionalStops],
        workerIds: route.workerIds ?? [route.driverId, route.helperId].filter(Boolean) as string[],
      }
    }
    return {
      id: crypto.randomUUID(),
      number: "",
      date: defaultDate ?? toISODate(new Date()),
      startTime: "",
      estimatedEndTime: "",
      contractorId: contractors.find((contractor) => contractor.status === "active")?.id ?? "",
      type: "delivery",
      origin: "",
      destination: "",
      additionalStops: [],
      driverId: defaultDriverId ?? null,
      helperId: null,
      workerIds: defaultDriverId ? [defaultDriverId] : [],
      truckId: null,
      notes: "",
      status: defaultDriverId ? "assigned" : "unassigned",
    }
  }, [route, defaultDate, defaultDriverId, contractors])

  const [form, setForm] = React.useState<Route>(buildInitial)

  React.useEffect(() => {
    if (open) setForm(buildInitial())
  }, [open, buildInitial])

  const set = <K extends keyof Route>(key: K, value: Route[K]) => setForm((f) => ({ ...f, [key]: value }))

  const truckOptions = trucks
    .filter((truck) => {
      if (truck.active === false || truck.status === "maintenance" || truck.status === "out_of_service" || truck.status === "inactive") {
        return false
      }
      return !routes.some((candidate) => {
        if (
          candidate.id === form.id
          || candidate.truckId !== truck.id
          || candidate.date !== form.date
          || candidate.status === "cancelled"
          || candidate.status === "completed"
        ) {
          return false
        }
        if (!form.startTime || !form.estimatedEndTime || !candidate.startTime || !candidate.estimatedEndTime) return true
        return form.startTime < candidate.estimatedEndTime && form.estimatedEndTime > candidate.startTime
      })
    })
    .map((truck) => ({
      value: truck.id,
      label: `Camión #${truck.number}`,
      hint: `${truck.make} ${truck.model} · ${truckStatusLabels[truck.status]}`,
    }))
  const contractorOptions = contractors
    .filter((contractor) => contractor.status === "active")
    .map((contractor) => ({
      value: contractor.id,
      label: contractor.company,
      hint: contractor.contactName || undefined,
    }))

  const addStop = () => {
    const stop: RouteStop = { id: `stop-${++stopCounter}-${Date.now()}`, address: "" }
    setForm((f) => ({ ...f, additionalStops: [...f.additionalStops, stop] }))
  }
  const updateStop = (id: string, address: string) =>
    setForm((f) => ({ ...f, additionalStops: f.additionalStops.map((s) => (s.id === id ? { ...s, address } : s)) }))
  const removeStop = (id: string) =>
    setForm((f) => ({ ...f, additionalStops: f.additionalStops.filter((s) => s.id !== id) }))

  const toggleWorker = (workerId: string, checked: boolean) => {
    setForm((current) => {
      const workerIds = checked
        ? [...new Set([...(current.workerIds ?? []), workerId])]
        : (current.workerIds ?? []).filter((id) => id !== workerId)
      const assigned = workers.filter((worker) => workerIds.includes(worker.id))
      const driverId = assigned.find((worker) => worker.role !== "helper")?.id ?? null
      return {
        ...current,
        workerIds,
        driverId,
        helperId: assigned.find((worker) => worker.role !== "driver" && worker.id !== driverId)?.id ?? null,
      }
    })
  }

  const handleSubmit = (assign: boolean) => {
    if (!form.number || !form.startTime || !form.estimatedEndTime || !form.origin || !form.destination) {
      toast.error("Completa el número, horario y los lugares de recolección y entrega.")
      return
    }
    if (form.truckId && !truckOptions.some((option) => option.value === form.truckId)) {
      toast.error("El camión seleccionado no está disponible para esa fecha y horario.")
      return
    }
    const payload: Route = {
      ...form,
      status: assign && form.workerIds?.length ? (form.status === "unassigned" ? "assigned" : form.status) : form.status,
    }
    if (isEdit) {
      updateRoute(form.id, payload)
      toast.success(`Ruta #${form.number} actualizada`)
    } else {
      addRoute(payload)
      toast.success(assign ? `Ruta #${form.number} creada y asignada` : `Ruta #${form.number} creada`)
    }
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] gap-0 overflow-y-auto p-0 sm:max-w-2xl">
        <DialogHeader className="border-b p-6">
          <DialogTitle>{isEdit ? `Editar Ruta #${form.number}` : "Agregar Ruta"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Actualiza la información de la ruta y sus asignaciones."
              : "Completa la información para crear una nueva ruta de despacho."}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-6 p-6">
          {/* Route information */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground">Información de la Ruta</h3>
            <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="route-number">Número de Ruta</FieldLabel>
                <Input id="route-number" value={form.number} onChange={(e) => set("number", e.target.value)} />
              </Field>
              <Field>
                <FieldLabel htmlFor="route-date">Fecha</FieldLabel>
                <Input
                  id="route-date"
                  type="date"
                  value={form.date}
                  onChange={(e) => set("date", e.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="route-start">Hora de Inicio</FieldLabel>
                <Input
                  id="route-start"
                  type="time"
                  value={form.startTime}
                  onChange={(e) => set("startTime", e.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="route-end">Hora Estimada de Fin</FieldLabel>
                <Input
                  id="route-end"
                  type="time"
                  value={form.estimatedEndTime}
                  onChange={(e) => set("estimatedEndTime", e.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel>Contratista</FieldLabel>
                <SearchableSelect
                  options={contractorOptions}
                  value={form.contractorId}
                  onChange={(v) => set("contractorId", v ?? "")}
                  allowClear={false}
                  placeholder="Seleccionar contratista"
                />
              </Field>
              <Field>
                <FieldLabel>Tipo de Ruta</FieldLabel>
                <Select value={form.type} onValueChange={(v) => set("type", v as RouteType)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {typeOptions.map((t) => (
                        <SelectItem key={t} value={t}>
                          {routeTypeLabels[t]}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
            </FieldGroup>
          </section>

          <Separator />

          {/* Locations */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground">Ubicaciones</h3>
            <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="route-origin">Lugar de Recolección</FieldLabel>
                <Input
                  id="route-origin"
                  value={form.origin}
                  onChange={(e) => set("origin", e.target.value)}
                  placeholder="Ingresa lugar o dirección de recolección"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="route-dest">Lugar de Entrega</FieldLabel>
                <Input
                  id="route-dest"
                  value={form.destination}
                  onChange={(e) => set("destination", e.target.value)}
                  placeholder="Ingresa lugar o dirección de entrega"
                />
              </Field>
            </FieldGroup>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Paradas Adicionales</span>
                <Button type="button" variant="outline" size="sm" onClick={addStop}>
                  <Plus data-icon="inline-start" />
                  Agregar Parada
                </Button>
              </div>
              {form.additionalStops.length === 0 ? (
                <p className="text-sm text-muted-foreground">Sin paradas adicionales.</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {form.additionalStops.map((stop) => (
                    <div key={stop.id} className="flex items-center gap-2">
                      <Input
                        value={stop.address}
                        onChange={(e) => updateStop(stop.id, e.target.value)}
                        placeholder="Lugar o dirección de la parada"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeStop(stop.id)}
                        aria-label="Eliminar parada"
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <Separator />

          {/* Assignments */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground">Asignaciones</h3>
            <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-[2fr_1fr]">
              <Field>
                <FieldLabel>Trabajadores asignados</FieldLabel>
                <div className="grid gap-2 rounded-lg border p-3 sm:grid-cols-2">
                  {workers.filter((worker) => worker.active).map((worker) => (
                    <label key={worker.id} className="flex cursor-pointer items-center gap-2 rounded-md p-2 hover:bg-muted">
                      <Checkbox
                        checked={form.workerIds?.includes(worker.id) ?? false}
                        onCheckedChange={(checked) => toggleWorker(worker.id, checked === true)}
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-sm">
                          <span className="font-medium">{worker.name}</span>
                          <span className="text-muted-foreground"> — {workerRoleLabels[worker.role]}</span>
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">Cada trabajador puede seleccionarse una sola vez.</p>
              </Field>
              <Field>
                <FieldLabel>Camión</FieldLabel>
                <SearchableSelect
                  options={truckOptions}
                  value={form.truckId ?? null}
                  onChange={(v) => set("truckId", v)}
                  placeholder="Sin asignar"
                />
              </Field>
            </FieldGroup>
          </section>

          <Separator />

          {/* Status and notes */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground">Estado y Notas</h3>
            <FieldGroup>
              <Field>
                <FieldLabel>Estado</FieldLabel>
                <Select value={form.status} onValueChange={(v) => set("status", v as RouteStatus)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {statusOptions.map((s) => (
                        <SelectItem key={s} value={s}>
                          {routeStatusLabels[s]}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
            </FieldGroup>
            <Field>
              <FieldLabel htmlFor="route-notes">Notas</FieldLabel>
              <Textarea
                id="route-notes"
                value={form.notes ?? ""}
                onChange={(e) => set("notes", e.target.value)}
                placeholder="Notas internas de la ruta"
                rows={3}
              />
            </Field>
          </section>
        </div>

        <DialogFooter className="border-t p-6">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          {!isEdit ? (
            <Button variant="secondary" onClick={() => handleSubmit(true)}>
              Guardar y Asignar
            </Button>
          ) : null}
          <Button onClick={() => handleSubmit(false)}>{isEdit ? "Guardar Cambios" : "Guardar Ruta"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
