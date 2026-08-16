"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, CalendarCheck, CheckCircle2, Route as RouteIcon, TriangleAlert } from "lucide-react"
import { PageHeader } from "@/components/shared/page-header"
import { KpiCard } from "@/components/shared/kpi-card"
import { RouteStatusBadge, WorkerStatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useData } from "@/lib/store"
import { routeHasWorker, workedDays } from "@/lib/selectors"
import { formatDateLong, formatDateShort, formatTime12, parseISODate, toISODate } from "@/lib/format"
import { workerRoleLabels } from "@/lib/labels"
import { getWorkWeekDates } from "@/lib/mock-data"
import { updateWorkerRecord } from "../actions"
import { toast } from "sonner"
import { isSupabaseConfigured } from "@/lib/supabase/config"

type Period = "week" | "month" | "previous" | "custom"

function formatActual(value?: string | null) {
  if (!value) return "—"
  return new Date(value).toLocaleTimeString("es-ES", { hour: "numeric", minute: "2-digit" })
}

function getPeriod(period: Period, customFrom: string, customTo: string) {
  const now = new Date()
  if (period === "custom") return { from: customFrom, to: customTo }
  if (period === "week") {
    const weekDates = getWorkWeekDates(now)
    return { from: weekDates[0], to: weekDates[5] }
  }
  const offset = period === "previous" ? -1 : 0
  const start = new Date(now.getFullYear(), now.getMonth() + offset, 1)
  const end = new Date(now.getFullYear(), now.getMonth() + offset + 1, 0)
  return { from: toISODate(start), to: toISODate(end) }
}

export default function WorkerProfilePage() {
  const { id } = useParams<{ id: string }>()
  const { workers, routes, updateWorker } = useData()
  const worker = workers.find((item) => item.id === id)
  const [period, setPeriod] = React.useState<Period>("month")
  const [customFrom, setCustomFrom] = React.useState("")
  const [customTo, setCustomTo] = React.useState("")

  if (!worker) {
    return <Card><CardContent className="py-12 text-center">Trabajador no encontrado.</CardContent></Card>
  }

  const range = getPeriod(period, customFrom, customTo)
  const workerRoutes = routes
    .filter((route) => routeHasWorker(route, worker.id))
    .filter((route) => (!range.from || route.date >= range.from) && (!range.to || route.date <= range.to))
    .sort((a, b) => b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime))
  const worked = workedDays(workerRoutes, worker.id)
  const days: string[] = []
  if (range.from && range.to) {
    for (let date = parseISODate(range.from); date <= parseISODate(range.to); date.setDate(date.getDate() + 1)) {
      days.push(toISODate(date))
    }
  }
  const [firstName, ...lastParts] = worker.name.split(" ")
  const lastName = lastParts.join(" ")

  return (
    <>
      <Button variant="ghost" render={<Link href="/workers" />}><ArrowLeft /> Volver a trabajadores</Button>
      <PageHeader
        title={worker.name}
        description={workerRoleLabels[worker.role]}
        actions={<WorkerStatusBadge status={worker.status} />}
      />
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Días trabajados" value={worked.length} icon={CalendarCheck} accent="success" />
        <KpiCard label="Rutas asignadas" value={workerRoutes.length} icon={RouteIcon} />
        <KpiCard label="Rutas completadas" value={workerRoutes.filter((route) => route.status === "completed").length} icon={CheckCircle2} accent="success" />
        <KpiCard label="Rutas con problema" value={workerRoutes.filter((route) => route.status === "problem").length} icon={TriangleAlert} accent="danger" />
      </section>

      <Card>
        <CardHeader><CardTitle>Información del trabajador</CardTitle></CardHeader>
        <CardContent>
          <form
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5"
            onSubmit={async (event) => {
              event.preventDefault()
              const formData = new FormData(event.currentTarget)
              const result = isSupabaseConfigured() ? await updateWorkerRecord(formData) : { ok: true }
              if (!result.ok) return toast.error(result.error)
              const nextFirstName = String(formData.get("firstName"))
              const nextLastName = String(formData.get("lastName"))
              updateWorker(worker.id, {
                name: `${nextFirstName} ${nextLastName}`.trim(),
                email: String(formData.get("email")),
                phone: String(formData.get("phone")),
                role: String(formData.get("workerType")) as typeof worker.role,
              })
              toast.success("Trabajador actualizado")
            }}
          >
            <input type="hidden" name="id" value={worker.id} />
            <label className="space-y-1.5"><Label>Nombre</Label><Input name="firstName" defaultValue={firstName} required /></label>
            <label className="space-y-1.5"><Label>Apellido</Label><Input name="lastName" defaultValue={lastName} required /></label>
            <label className="space-y-1.5"><Label>Email</Label><Input name="email" type="email" defaultValue={worker.email} required /></label>
            <label className="space-y-1.5"><Label>Teléfono</Label><Input name="phone" defaultValue={worker.phone} required /></label>
            <label className="space-y-1.5">
              <Label>Tipo de trabajador</Label>
              <select name="workerType" defaultValue={worker.role} className="h-8 w-full rounded-lg border bg-background px-2.5 text-sm">
                <option value="driver">Driver</option><option value="helper">Helper</option>
              </select>
            </label>
            <Button type="submit" className="sm:col-span-2 lg:col-span-5 lg:justify-self-end">Guardar Cambios</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Período del reporte</CardTitle></CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row">
          <Select value={period} onValueChange={(value) => setPeriod((value ?? "month") as Period)}>
            <SelectTrigger className="w-full sm:w-52"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="week">Esta semana</SelectItem>
              <SelectItem value="month">Este mes</SelectItem>
              <SelectItem value="previous">Mes anterior</SelectItem>
              <SelectItem value="custom">Rango personalizado</SelectItem>
            </SelectContent>
          </Select>
          {period === "custom" && (
            <>
              <Input type="date" value={customFrom} onChange={(event) => setCustomFrom(event.target.value)} />
              <Input type="date" value={customTo} onChange={(event) => setCustomTo(event.target.value)} />
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Control de días trabajados</CardTitle></CardHeader>
        <CardContent className="grid max-h-96 gap-2 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
          {days.map((date) => {
            const dailyRoutes = workerRoutes.filter((route) => route.date === date)
            const didWork = worked.includes(date)
            return (
              <div key={date} className="flex items-center justify-between rounded-lg border p-3">
                <div><p className="font-medium">{formatDateLong(date)}</p><p className="text-xs text-muted-foreground">{dailyRoutes.length} ruta{dailyRoutes.length === 1 ? "" : "s"}</p></div>
                <span className={didWork ? "text-sm font-medium text-emerald-600" : "text-sm text-muted-foreground"}>{didWork ? "Trabajó" : "No trabajó"}</span>
              </div>
            )
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Historial de rutas</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>Fecha</TableHead><TableHead>Ruta</TableHead><TableHead>Lugar de Recolección</TableHead><TableHead>Lugar de Entrega</TableHead><TableHead>Estado</TableHead><TableHead>Hora inicio</TableHead><TableHead>Hora finalización</TableHead></TableRow></TableHeader>
            <TableBody>
              {workerRoutes.map((route) => (
                <TableRow key={route.id}>
                  <TableCell>{formatDateShort(route.date)}</TableCell><TableCell className="font-medium">#{route.number}</TableCell>
                  <TableCell>{route.origin}</TableCell><TableCell>{route.destination}</TableCell>
                  <TableCell><RouteStatusBadge status={route.status} /></TableCell>
                  <TableCell>{route.actualStartedAt ? formatActual(route.actualStartedAt) : formatTime12(route.startTime)}</TableCell>
                  <TableCell>{formatActual(route.actualCompletedAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  )
}
