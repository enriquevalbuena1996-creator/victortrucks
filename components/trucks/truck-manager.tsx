"use client"

import * as React from "react"
import { Eye, MoreHorizontal, Pencil, Plus, RefreshCw, Trash2, UserRound } from "lucide-react"
import { toast } from "sonner"
import { createTruckRecord, deactivateTruckRecord, updateTruckRecord } from "@/app/(admin)/trucks/actions"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import { TruckStatusBadge } from "@/components/shared/status-badge"
import { useData, getWorkerById } from "@/lib/store"
import { formatMileage } from "@/lib/format"
import { truckStatusLabels } from "@/lib/labels"
import type { Truck, TruckStatus } from "@/lib/types"
import { isSupabaseConfigured } from "@/lib/supabase/config"

const selectableStatuses: TruckStatus[] = ["available", "assigned", "in_use", "maintenance", "out_of_service"]

function TruckFormDialog({
  open,
  onOpenChange,
  truck,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  truck?: Truck | null
}) {
  const { trucks, workers, routes, addTruck, updateTruck } = useData()
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState("")
  const isEdit = Boolean(truck)

  React.useEffect(() => {
    if (open) setError("")
  }, [open, truck])

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const number = String(formData.get("number") ?? "").trim()
    const plate = String(formData.get("plate") ?? "").trim().toUpperCase()
    const vin = String(formData.get("vin") ?? "").trim().toUpperCase()
    const make = String(formData.get("make") ?? "").trim()
    const model = String(formData.get("model") ?? "").trim()
    const yearRaw = String(formData.get("year") ?? "")
    const mileageRaw = String(formData.get("mileage") ?? "")
    const year = Number(yearRaw)
    const mileage = Number(mileageRaw)
    const status = String(formData.get("status") ?? "available") as TruckStatus
    const assignedWorkerValue = String(formData.get("assignedWorkerId") ?? "")
    const assignedWorkerId = assignedWorkerValue && assignedWorkerValue !== "none" ? assignedWorkerValue : null
    const notes = String(formData.get("notes") ?? "").trim()
    const others = trucks.filter((item) => item.id !== truck?.id)

    if (!number || !make || !model || !plate || !yearRaw || !mileageRaw) {
      setError("Completa todos los campos requeridos.")
      return
    }
    if (others.some((item) => item.number.toLowerCase() === number.toLowerCase())) {
      setError("Ya existe un camión con ese número interno.")
      return
    }
    if (others.some((item) => item.plate.toLowerCase() === plate.toLowerCase())) {
      setError("Ya existe un camión con esa placa.")
      return
    }
    if (vin && others.some((item) => item.vin?.toLowerCase() === vin.toLowerCase())) {
      setError("Ya existe un camión con ese VIN.")
      return
    }
    const maxYear = new Date().getFullYear() + 1
    if (!Number.isInteger(year) || year < 1900 || year > maxYear) {
      setError(`El año debe estar entre 1900 y ${maxYear}.`)
      return
    }
    if (!Number.isFinite(mileage) || mileage < 0) {
      setError("El millaje debe ser un número no negativo.")
      return
    }
    if (
      truck
      && (status === "maintenance" || status === "out_of_service")
      && routes.some((route) => route.truckId === truck.id && (route.status === "assigned" || route.status === "in_progress"))
    ) {
      setError("No puedes cambiar este estado mientras el camión tenga rutas activas.")
      return
    }

    setPending(true)
    setError("")
    if (truck) formData.set("id", truck.id)
    const result = isSupabaseConfigured()
      ? truck
        ? await updateTruckRecord(formData)
        : await createTruckRecord({ ok: false }, formData)
      : { ok: true }

    if (!result.ok) {
      setPending(false)
      setError(result.error ?? "No se pudo guardar el camión.")
      return
    }

    const values: Truck = {
      id: truck?.id ?? result.truck?.id ?? crypto.randomUUID(),
      number,
      make,
      model,
      year,
      plate,
      vin: vin || undefined,
      mileage,
      status,
      assignedWorkerId,
      notes: notes || undefined,
      active: true,
    }
    if (truck) updateTruck(truck.id, values)
    else addTruck(result.truck ?? values)
    toast.success(truck ? "Camión actualizado" : "Camión agregado")
    setPending(false)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? `Editar Camión #${truck?.number}` : "Agregar Camión"}</DialogTitle>
          <DialogDescription>Registra únicamente la información real de la unidad.</DialogDescription>
        </DialogHeader>
        <form key={truck?.id ?? "new-truck"} onSubmit={submit} className="space-y-5">
          {error && <p className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5"><Label>Número interno *</Label><Input name="number" defaultValue={truck?.number ?? ""} required /></label>
            <label className="space-y-1.5"><Label>Placa *</Label><Input name="plate" defaultValue={truck?.plate ?? ""} required /></label>
            <label className="space-y-1.5"><Label>Marca *</Label><Input name="make" defaultValue={truck?.make ?? ""} required /></label>
            <label className="space-y-1.5"><Label>Modelo *</Label><Input name="model" defaultValue={truck?.model ?? ""} required /></label>
            <label className="space-y-1.5"><Label>Año *</Label><Input name="year" type="number" min={1900} max={new Date().getFullYear() + 1} defaultValue={truck?.year ?? ""} required /></label>
            <label className="space-y-1.5"><Label>VIN</Label><Input name="vin" defaultValue={truck?.vin ?? ""} /></label>
            <label className="space-y-1.5"><Label>Millaje actual *</Label><Input name="mileage" type="number" min={0} step={1} defaultValue={truck?.mileage ?? ""} required /></label>
            <label className="space-y-1.5">
              <Label>Estado *</Label>
              <Select name="status" defaultValue={truck?.status === "inactive" ? "available" : (truck?.status ?? "available")}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{selectableStatuses.map((status) => <SelectItem key={status} value={status}>{truckStatusLabels[status]}</SelectItem>)}</SelectContent>
              </Select>
            </label>
            <label className="space-y-1.5 sm:col-span-2">
              <Label>Trabajador asignado</Label>
              <Select name="assignedWorkerId" defaultValue={truck?.assignedWorkerId ?? "none"}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sin trabajador asignado</SelectItem>
                  {workers.filter((worker) => worker.active).map((worker) => <SelectItem key={worker.id} value={worker.id}>{worker.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </label>
            <label className="space-y-1.5 sm:col-span-2"><Label>Notas</Label><Textarea name="notes" defaultValue={truck?.notes ?? ""} rows={4} /></label>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={pending}>{pending ? "Guardando..." : isEdit ? "Guardar Cambios" : "Agregar Camión"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function TruckDetailDrawer({ truck, open, onOpenChange }: { truck: Truck | null; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { workers } = useData()
  if (!truck) return null
  const worker = getWorkerById(workers, truck.assignedWorkerId)
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Camión #{truck.number}</SheetTitle>
          <SheetDescription>{truck.make} {truck.model}</SheetDescription>
        </SheetHeader>
        <div className="grid gap-4 p-6">
          <div className="flex justify-between gap-4"><span className="text-muted-foreground">Estado</span><TruckStatusBadge status={truck.status} /></div>
          <div className="flex justify-between gap-4"><span className="text-muted-foreground">Año</span><span className="font-medium">{truck.year}</span></div>
          <div className="flex justify-between gap-4"><span className="text-muted-foreground">Placa</span><span className="font-medium">{truck.plate}</span></div>
          <div className="flex justify-between gap-4"><span className="text-muted-foreground">VIN</span><span className="font-medium">{truck.vin || "—"}</span></div>
          <div className="flex justify-between gap-4"><span className="text-muted-foreground">Millaje</span><span className="font-medium">{formatMileage(truck.mileage)}</span></div>
          <div className="flex justify-between gap-4"><span className="text-muted-foreground">Trabajador</span><span className="font-medium">{worker?.name ?? "—"}</span></div>
          {truck.notes && <div className="rounded-lg border p-3"><p className="mb-1 text-xs text-muted-foreground">Notas</p><p className="whitespace-pre-wrap">{truck.notes}</p></div>}
        </div>
      </SheetContent>
    </Sheet>
  )
}

export function AddTruckButton({ className }: { className?: string }) {
  const [open, setOpen] = React.useState(false)
  return (
    <>
      <Button className={className} onClick={() => setOpen(true)}><Plus /> Agregar Camión</Button>
      <TruckFormDialog open={open} onOpenChange={setOpen} />
    </>
  )
}

export function TruckActionsMenu({ truck }: { truck: Truck }) {
  const { routes, deleteTruck } = useData()
  const [editOpen, setEditOpen] = React.useState(false)
  const [detailOpen, setDetailOpen] = React.useState(false)

  const deactivate = async () => {
    if (!window.confirm(`¿Deseas desactivar el Camión #${truck.number}?`)) return
    if (routes.some((route) => route.truckId === truck.id && (route.status === "assigned" || route.status === "in_progress"))) {
      toast.error("No puedes desactivar un camión con rutas activas.")
      return
    }
    const result = isSupabaseConfigured()
      ? await deactivateTruckRecord(truck.id)
      : { ok: true }
    if (!result.ok) return toast.error(result.error)
    deleteTruck(truck.id)
    toast.success("Camión desactivado")
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="size-8" aria-label={`Acciones para camión ${truck.number}`} />}>
          <MoreHorizontal />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => setDetailOpen(true)}><Eye /> Ver detalles</DropdownMenuItem>
            <DropdownMenuItem onClick={() => setEditOpen(true)}><Pencil /> Editar</DropdownMenuItem>
            <DropdownMenuItem onClick={() => setEditOpen(true)}><RefreshCw /> Cambiar estado</DropdownMenuItem>
            <DropdownMenuItem onClick={() => setEditOpen(true)}><UserRound /> Asignar / quitar trabajador</DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={deactivate}><Trash2 /> Eliminar / desactivar</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <TruckFormDialog open={editOpen} onOpenChange={setEditOpen} truck={truck} />
      <TruckDetailDrawer open={detailOpen} onOpenChange={setDetailOpen} truck={truck} />
    </>
  )
}
