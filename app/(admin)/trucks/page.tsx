"use client"

import { CircleOff, MoreHorizontal, Truck, TruckIcon, Wrench } from "lucide-react"
import { PageHeader } from "@/components/shared/page-header"
import { KpiCard } from "@/components/shared/kpi-card"
import { TruckStatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useData, getWorkerById } from "@/lib/store"
import { formatMileage } from "@/lib/format"
import { TODAY } from "@/lib/mock-data"

export default function TrucksPage() {
  const { trucks, workers, routes } = useData()
  const count = (status: string) => trucks.filter((truck) => truck.status === status).length

  return (
    <>
      <PageHeader title="Camiones" description="Estado operativo, asignaciones y millaje de la flota." />
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard label="Total Camiones" value={trucks.length} icon={Truck} />
        <KpiCard label="Disponibles" value={count("available")} icon={TruckIcon} accent="success" />
        <KpiCard label="En Uso" value={count("assigned")} icon={TruckIcon} accent="info" />
        <KpiCard label="Mantenimiento" value={count("maintenance")} icon={Wrench} accent="warning" />
        <KpiCard label="Fuera de Servicio" value={count("out_of_service")} icon={CircleOff} accent="danger" />
      </section>
      <Card>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Camión</TableHead><TableHead>Marca / Modelo</TableHead><TableHead>Placa</TableHead>
                <TableHead>Trabajador Asignado</TableHead><TableHead>Ruta Actual</TableHead><TableHead>Millaje</TableHead>
                <TableHead>Estado</TableHead><TableHead>Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {trucks.map((truck) => {
                const worker = getWorkerById(workers, truck.assignedWorkerId)
                const currentRoute = routes.find((route) =>
                  route.truckId === truck.id && route.date === TODAY
                  && (route.status === "assigned" || route.status === "in_progress"),
                )
                return (
                  <TableRow key={truck.id}>
                    <TableCell className="font-semibold">Camión #{truck.number}</TableCell>
                    <TableCell><p>{truck.make} {truck.model}</p><p className="text-xs text-muted-foreground">{truck.year}</p></TableCell>
                    <TableCell>{truck.plate}</TableCell>
                    <TableCell>{worker?.name ?? "—"}</TableCell>
                    <TableCell>{currentRoute ? `#${currentRoute.number}` : "—"}</TableCell>
                    <TableCell className="whitespace-nowrap tabular-nums">{formatMileage(truck.mileage)}</TableCell>
                    <TableCell><TruckStatusBadge status={truck.status} /></TableCell>
                    <TableCell><Button variant="ghost" size="icon" aria-label={`Acciones para camión ${truck.number}`}><MoreHorizontal /></Button></TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  )
}
