"use client"

import { CircleOff, Truck, TruckIcon, Wrench } from "lucide-react"
import { PageHeader } from "@/components/shared/page-header"
import { KpiCard } from "@/components/shared/kpi-card"
import { TruckStatusBadge } from "@/components/shared/status-badge"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useData, getWorkerById } from "@/lib/store"
import { formatMileage } from "@/lib/format"
import { TODAY } from "@/lib/mock-data"
import { AddTruckButton, TruckActionsMenu } from "@/components/trucks/truck-manager"
import type { TruckStatus } from "@/lib/types"

export default function TrucksPage() {
  const { trucks, workers, routes } = useData()
  const activeTrucks = trucks.filter((truck) => truck.active !== false && truck.status !== "inactive")
  const count = (...statuses: TruckStatus[]) => activeTrucks.filter((truck) => statuses.includes(truck.status)).length

  return (
    <>
      <PageHeader
        title="Camiones"
        description="Estado operativo, asignaciones y millaje de la flota."
        actions={<AddTruckButton />}
      />
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard label="Total Camiones" value={activeTrucks.length} icon={Truck} />
        <KpiCard label="Disponibles" value={count("available")} icon={TruckIcon} accent="success" />
        <KpiCard label="En Uso" value={count("assigned", "in_use")} icon={TruckIcon} accent="info" />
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
              {activeTrucks.map((truck) => {
                const worker = getWorkerById(workers, truck.assignedWorkerId)
                const currentRoute = routes.find((route) =>
                  route.truckId === truck.id && route.date === TODAY
                  && (route.status === "assigned" || route.status === "in_progress"),
                )
                return (
                  <TableRow id={`truck-${truck.id}`} key={truck.id} className="scroll-mt-24 target:bg-muted">
                    <TableCell className="font-semibold">Camión #{truck.number}</TableCell>
                    <TableCell><p>{truck.make} {truck.model}</p><p className="text-xs text-muted-foreground">{truck.year}</p></TableCell>
                    <TableCell>{truck.plate}</TableCell>
                    <TableCell>{worker?.name ?? "—"}</TableCell>
                    <TableCell>{currentRoute ? `#${currentRoute.number}` : "—"}</TableCell>
                    <TableCell className="whitespace-nowrap tabular-nums">{formatMileage(truck.mileage)}</TableCell>
                    <TableCell><TruckStatusBadge status={truck.status} /></TableCell>
                    <TableCell><TruckActionsMenu truck={truck} /></TableCell>
                  </TableRow>
                )
              })}
              {!activeTrucks.length && (
                <TableRow>
                  <TableCell colSpan={8} className="h-36">
                    <div className="flex flex-col items-center justify-center gap-3 text-center">
                      <p className="text-muted-foreground">No hay camiones registrados.</p>
                      <AddTruckButton />
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  )
}
