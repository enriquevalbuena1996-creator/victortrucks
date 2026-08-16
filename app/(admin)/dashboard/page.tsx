"use client"

import {
  CalendarDays,
  CheckCircle2,
  CircleDot,
  Truck,
  UserCheck,
  Users,
} from "lucide-react"
import Link from "next/link"
import { PageHeader } from "@/components/shared/page-header"
import { KpiCard } from "@/components/shared/kpi-card"
import { RoutesTable } from "@/components/routes/routes-table"
import { ActivityFeed } from "@/components/dashboard/activity-feed"
import { AlertsPanel } from "@/components/dashboard/alerts-panel"
import { WorkerStatusBadge } from "@/components/shared/status-badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { useData } from "@/lib/store"
import { getDashboardStats, routeHasWorker, routesForDate } from "@/lib/selectors"
import { TODAY } from "@/lib/mock-data"
import { workerRoleLabels } from "@/lib/labels"

function initials(name: string) {
  return name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase()
}

export default function DashboardPage() {
  const { routes, workers, trucks } = useData()
  const stats = getDashboardStats(routes, workers, trucks, TODAY)
  const todayRoutes = routesForDate(routes, TODAY).sort((a, b) => a.startTime.localeCompare(b.startTime))

  return (
    <>
      <PageHeader
        title="Panel de Control"
        description="Resumen de las operaciones, asignaciones y disponibilidad de hoy."
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <KpiCard label="Rutas de Hoy" value={stats.routesToday} icon={CalendarDays} accent="info" />
        <KpiCard label="Trabajadores Programados" value={stats.workersScheduled} icon={Users} />
        <KpiCard label="Trabajadores Disponibles" value={stats.availableWorkers} icon={UserCheck} accent="success" />
        <KpiCard label="Rutas en Curso" value={stats.routesInProgress} icon={CircleDot} accent="warning" />
        <KpiCard label="Rutas Completadas" value={stats.completedRoutes} icon={CheckCircle2} accent="success" />
        <KpiCard label="Camiones Disponibles" value={stats.trucksAvailable} icon={Truck} accent="info" />
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Rutas de Hoy</CardTitle>
          </CardHeader>
          <CardContent>
            {todayRoutes.length ? (
              <RoutesTable routes={todayRoutes} showPay={false} />
            ) : (
              <div className="flex min-h-32 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
                No hay rutas programadas para hoy.
              </div>
            )}
          </CardContent>
        </Card>
        <AlertsPanel />
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Disponibilidad de Trabajadores</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2">
              {workers.map((worker) => (
                <Link key={worker.id} href={`/workers/${worker.id}`} className="flex items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50">
                  <Avatar className="size-9">
                    <AvatarFallback>{initials(worker.name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{worker.name}</p>
                    <p className="text-xs text-muted-foreground">{workerRoleLabels[worker.role]}</p>
                  </div>
                  <WorkerStatusBadge
                    status={
                      todayRoutes.some((route) => routeHasWorker(route, worker.id) && route.status === "in_progress")
                        ? "in_progress"
                        : todayRoutes.some((route) => routeHasWorker(route, worker.id))
                          ? "assigned"
                          : worker.status
                    }
                  />
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
        <ActivityFeed />
      </section>
    </>
  )
}
