"use client"

import Link from "next/link"
import { Power, UserCheck, UserRound, Users, UserX } from "lucide-react"
import { PageHeader } from "@/components/shared/page-header"
import { KpiCard } from "@/components/shared/kpi-card"
import { WorkerStatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useData, getTruckById } from "@/lib/store"
import { getWorkerStats, workerRouteForDate } from "@/lib/selectors"
import { workerRoleLabels } from "@/lib/labels"
import { formatPhone } from "@/lib/format"
import { TODAY } from "@/lib/mock-data"
import { WorkerFormDialog } from "@/components/workers/worker-form-dialog"
import { setWorkerActive } from "./actions"

function initials(name: string) {
  return name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase()
}

export default function WorkersPage() {
  const { workers, trucks, routes, updateWorker } = useData()
  const available = workers.filter((worker) => worker.status === "available").length
  const working = workers.filter((worker) => worker.status === "assigned" || worker.status === "in_progress").length
  const off = workers.filter((worker) => worker.status === "off").length

  return (
    <>
      <PageHeader
        title="Trabajadores"
        description="Disponibilidad, asignaciones y rendimiento semanal del equipo."
        actions={<WorkerFormDialog />}
      />
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total de Trabajadores" value={workers.length} icon={Users} />
        <KpiCard label="Disponibles" value={available} icon={UserCheck} accent="success" />
        <KpiCard label="Programados / En Ruta" value={working} icon={UserRound} accent="info" />
        <KpiCard label="En Descanso" value={off} icon={UserX} />
      </section>
      <Card>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Trabajador</TableHead><TableHead>Rol</TableHead><TableHead>Teléfono</TableHead>
                <TableHead>Estado</TableHead><TableHead>Camión</TableHead><TableHead>Ruta de Hoy</TableHead>
                <TableHead>Días Trabajados Esta Semana</TableHead><TableHead>Rutas Esta Semana</TableHead><TableHead>Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {workers.map((worker) => {
                const truck = getTruckById(trucks, worker.currentTruckId)
                const route = workerRouteForDate(routes, worker.id, TODAY)
                const stats = getWorkerStats(routes, worker.id)
                return (
                  <TableRow key={worker.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="size-8"><AvatarFallback>{initials(worker.name)}</AvatarFallback></Avatar>
                        <div>
                          <Link href={`/workers/${worker.id}`} className="font-medium hover:underline">{worker.name}</Link>
                          <p className="text-xs text-muted-foreground">{worker.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{workerRoleLabels[worker.role]}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatPhone(worker.phone)}</TableCell>
                    <TableCell><WorkerStatusBadge status={worker.status} /></TableCell>
                    <TableCell>{truck ? `#${truck.number}` : "—"}</TableCell>
                    <TableCell>{route ? `#${route.number}` : "—"}</TableCell>
                    <TableCell className="text-center tabular-nums">{stats.daysWorkedWeek}</TableCell>
                    <TableCell className="text-center tabular-nums">{stats.routesWeek}</TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={worker.active ? `Desactivar a ${worker.name}` : `Activar a ${worker.name}`}
                        onClick={async () => {
                          if (process.env.NEXT_PUBLIC_SUPABASE_URL) await setWorkerActive(worker.id, !worker.active)
                          updateWorker(worker.id, {
                            active: !worker.active,
                            status: worker.active ? "inactive" : "available",
                          })
                        }}
                      >
                        <Power />
                      </Button>
                    </TableCell>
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
