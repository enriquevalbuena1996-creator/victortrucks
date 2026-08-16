"use client"

import { AlertTriangle, UserX, Wrench, Clock } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { useData } from "@/lib/store"
import { useRouteUI } from "@/components/routes/route-ui-provider"
import { TODAY } from "@/lib/mock-data"
import { cn } from "@/lib/utils"

interface AlertItem {
  id: string
  icon: React.ComponentType<{ className?: string }>
  title: string
  detail: string
  tone: string
  onClick?: () => void
}

export function AlertsPanel() {
  const { routes, trucks } = useData()
  const { openRouteDrawer } = useRouteUI()
  const today = TODAY

  const alerts: AlertItem[] = []

  routes
    .filter((r) => r.date === today && r.status === "unassigned")
    .forEach((r) =>
      alerts.push({
        id: `unassigned-${r.id}`,
        icon: UserX,
        title: `Ruta #${r.number} sin asignar`,
        detail: `${r.origin} → ${r.destination}`,
        tone: "text-amber-600 bg-amber-100",
        onClick: () => openRouteDrawer(r.id),
      }),
    )

  routes
    .filter((r) => r.status === "problem" || r.status === "delayed")
    .forEach((r) =>
      alerts.push({
        id: `problem-${r.id}`,
        icon: r.status === "problem" ? AlertTriangle : Clock,
        title: `Ruta #${r.number} con ${r.status === "problem" ? "problema" : "retraso"}`,
        detail: `${r.origin} → ${r.destination}`,
        tone: r.status === "problem" ? "text-red-600 bg-red-100" : "text-orange-600 bg-orange-100",
        onClick: () => openRouteDrawer(r.id),
      }),
    )

  trucks
    .filter((t) => t.status === "maintenance" || t.status === "out_of_service")
    .forEach((t) =>
      alerts.push({
        id: `truck-${t.id}`,
        icon: Wrench,
        title: `Camión #${t.number} en ${t.status === "maintenance" ? "mantenimiento" : "fuera de servicio"}`,
        detail: `${t.make} ${t.model}`,
        tone: "text-amber-600 bg-amber-100",
      }),
    )

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="size-4 text-amber-600" />
          Alertas
        </CardTitle>
      </CardHeader>
      <CardContent>
        {alerts.length === 0 ? (
          <Empty className="py-6">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <AlertTriangle />
              </EmptyMedia>
              <EmptyTitle>No hay alertas pendientes.</EmptyTitle>
              <EmptyDescription>Las alertas aparecerán cuando exista información operativa que requiera atención.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="flex flex-col gap-2">
            {alerts.slice(0, 6).map((a) => {
              const Icon = a.icon
              return (
                <li key={a.id}>
                  <button
                    type="button"
                    onClick={a.onClick}
                    disabled={!a.onClick}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg border border-border p-2.5 text-left transition-colors",
                      a.onClick ? "hover:bg-accent cursor-pointer" : "cursor-default",
                    )}
                  >
                    <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-md", a.tone)}>
                      <Icon className="size-4" />
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-medium">{a.title}</span>
                      <span className="truncate text-xs text-muted-foreground">{a.detail}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
