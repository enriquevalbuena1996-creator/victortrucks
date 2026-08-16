"use client"

import * as React from "react"
import { useActionState } from "react"
import { Plus } from "lucide-react"
import { createWorkerAccount, type WorkerActionState } from "@/app/(admin)/workers/actions"
import { useData } from "@/lib/store"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"

const initialState: WorkerActionState = { ok: false }

export function WorkerFormDialog() {
  const [open, setOpen] = React.useState(false)
  const [state, action, pending] = useActionState(createWorkerAccount, initialState)
  const { addWorker, workers } = useData()

  React.useEffect(() => {
    if (!state.ok || !state.worker || workers.some((worker) => worker.id === state.worker?.id)) return
    addWorker({
      id: state.worker.id,
      userId: state.worker.userId,
      accountRole: "worker",
      name: state.worker.name,
      email: state.worker.email,
      phone: state.worker.phone,
      role: state.worker.role,
      status: "available",
      active: true,
      currentTruckId: null,
      hireDate: new Date().toISOString().slice(0, 10),
      createdAt: new Date().toISOString(),
    })
    setOpen(false)
  }, [state, workers, addWorker])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}><Plus /> Crear Trabajador</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Crear trabajador y usuario</DialogTitle>
          <DialogDescription>Se creará una cuenta individual para acceder al portal móvil.</DialogDescription>
        </DialogHeader>
        <form action={action} className="space-y-4">
          {state.error && <Alert variant="destructive"><AlertDescription>{state.error}</AlertDescription></Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5"><Label htmlFor="firstName">Nombre</Label><Input id="firstName" name="firstName" required /></label>
            <label className="space-y-1.5"><Label htmlFor="lastName">Apellido</Label><Input id="lastName" name="lastName" required /></label>
          </div>
          <label className="block space-y-1.5"><Label htmlFor="workerEmail">Email / usuario</Label><Input id="workerEmail" name="email" type="email" required /></label>
          <label className="block space-y-1.5"><Label htmlFor="workerPhone">Teléfono</Label><Input id="workerPhone" name="phone" required /></label>
          <label className="block space-y-1.5">
            <Label>Tipo de trabajador</Label>
            <select name="workerType" defaultValue="" required className="h-8 w-full rounded-lg border bg-background px-2.5 text-sm">
              <option value="" disabled>Seleccionar tipo</option>
              <option value="driver">Driver</option>
              <option value="helper">Helper</option>
            </select>
          </label>
          <label className="block space-y-1.5"><Label htmlFor="workerPassword">Contraseña temporal</Label><Input id="workerPassword" name="password" type="password" minLength={8} required /></label>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={pending}>{pending ? "Creando..." : "Crear Trabajador"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
