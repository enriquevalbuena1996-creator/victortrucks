"use client"

import * as React from "react"
import { BarChart3, Building2, Download, Truck, Users } from "lucide-react"
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { useData, getContractorById, getWorkerById } from "@/lib/store"
import { toISODate } from "@/lib/format"
import { routeHasWorker, routeHours } from "@/lib/selectors"

function monthStart() {
  const now = new Date()
  return toISODate(new Date(now.getFullYear(), now.getMonth(), 1))
}

export default function ReportsPage() {
  const { routes, workers, contractors, trucks } = useData()
  const [from, setFrom] = React.useState(monthStart)
  const [to, setTo] = React.useState(() => toISODate(new Date()))
  const filtered = routes.filter((route) => (!from || route.date >= from) && (!to || route.date <= to))
  const maxWorkerRoutes = Math.max(1, ...workers.map((worker) => filtered.filter((route) => routeHasWorker(route, worker.id)).length))
  const maxContractorRoutes = Math.max(1, ...contractors.map((contractor) => filtered.filter((route) => route.contractorId === contractor.id).length))
  const maxTruckRoutes = Math.max(1, ...trucks.map((truck) => filtered.filter((route) => route.truckId === truck.id).length))

  const exportCsv = () => {
    const header = ["Ruta", "Fecha", "Contratista", "Trabajador principal", "Camión", "Lugar de Recolección", "Lugar de Entrega", "Estado"]
    const rows = filtered.map((route) => [
      route.number,
      route.date,
      getContractorById(contractors, route.contractorId)?.company ?? "",
      getWorkerById(workers, route.driverId)?.name ?? "",
      trucks.find((truck) => truck.id === route.truckId)?.number ?? "",
      route.origin,
      route.destination,
      route.status,
    ])
    const csv = [header, ...rows]
      .map((row) => row.map((value) => `"${String(value).replaceAll("\"", "\"\"")}"`).join(","))
      .join("\n")
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }))
    const link = document.createElement("a")
    link.href = url
    link.download = `rutaflota-reporte-${from}-${to}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <PageHeader
        title="Reportes"
        description="Analiza el rendimiento operativo por período."
        actions={<Button onClick={exportCsv}><Download /> Exportar CSV</Button>}
      />
      <Card>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <label className="space-y-1.5"><span className="text-sm font-medium">Desde</span><Input type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></label>
          <label className="space-y-1.5"><span className="text-sm font-medium">Hasta</span><Input type="date" value={to} onChange={(event) => setTo(event.target.value)} /></label>
          <div className="flex items-center gap-2 pb-2 text-sm text-muted-foreground"><BarChart3 className="size-4" />{filtered.length} rutas en el período</div>
        </CardContent>
      </Card>

      <section className="grid gap-6 xl:grid-cols-3">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Users className="size-4" /> Rendimiento de Trabajadores</CardTitle></CardHeader>
          <CardContent className="space-y-5">
            {workers.map((worker) => {
              const workerRoutes = filtered.filter((route) => routeHasWorker(route, worker.id))
              const completed = workerRoutes.filter((route) => route.status === "completed")
              const hours = Math.round(completed.reduce((sum, route) => sum + routeHours(route), 0))
              return (
                <div key={worker.id} className="space-y-2">
                  <div className="flex justify-between gap-3"><span className="font-medium">{worker.name}</span><span className="text-muted-foreground">{workerRoutes.length} rutas · {hours} h</span></div>
                  <Progress value={(workerRoutes.length / maxWorkerRoutes) * 100} />
                </div>
              )
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Building2 className="size-4" /> Actividad por Contratista</CardTitle></CardHeader>
          <CardContent className="space-y-5">
            {contractors.map((contractor) => {
              const contractorRoutes = filtered.filter((route) => route.contractorId === contractor.id)
              return (
                <div key={contractor.id} className="space-y-2">
                  <div className="flex justify-between gap-3"><span className="font-medium">{contractor.company}</span><span className="text-muted-foreground">{contractorRoutes.length} rutas</span></div>
                  <Progress value={(contractorRoutes.length / maxContractorRoutes) * 100} />
                </div>
              )
            })}
            {!contractors.length && <p className="rounded-lg border border-dashed p-6 text-center text-muted-foreground">No hay contratistas registrados.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Truck className="size-4" /> Uso de Camiones</CardTitle></CardHeader>
          <CardContent className="space-y-5">
            {trucks.map((truck) => {
              const truckRoutes = filtered.filter((route) => route.truckId === truck.id)
              const days = new Set(truckRoutes.map((route) => route.date)).size
              return (
                <div key={truck.id} className="space-y-2">
                  <div className="flex justify-between gap-3"><span className="font-medium">Camión #{truck.number}</span><span className="text-muted-foreground">{truckRoutes.length} rutas · {days} días</span></div>
                  <Progress value={(truckRoutes.length / maxTruckRoutes) * 100} />
                </div>
              )
            })}
            {!trucks.length && <p className="rounded-lg border border-dashed p-6 text-center text-muted-foreground">No hay camiones registrados.</p>}
          </CardContent>
        </Card>
      </section>
    </>
  )
}
