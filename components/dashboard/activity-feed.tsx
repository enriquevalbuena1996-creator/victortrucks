"use client"

import { CheckCircle2, UserPlus, Truck, MoveRight, AlertTriangle } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useData } from "@/lib/store"
import { formatRelativeTime } from "@/lib/format"
import type { ActivityEvent } from "@/lib/types"
import { cn } from "@/lib/utils"

const iconByType: Record<ActivityEvent["type"], React.ComponentType<{ className?: string }>> = {
  route_completed: CheckCircle2,
  route_assigned: UserPlus,
  truck_status: Truck,
  route_moved: MoveRight,
  problem_reported: AlertTriangle,
}

const toneByType: Record<ActivityEvent["type"], string> = {
  route_completed: "text-emerald-600 bg-emerald-100",
  route_assigned: "text-sky-600 bg-sky-100",
  truck_status: "text-primary bg-accent",
  route_moved: "text-muted-foreground bg-muted",
  problem_reported: "text-red-600 bg-red-100",
}

export function ActivityFeed() {
  const { activity } = useData()

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle>Actividad Reciente</CardTitle>
      </CardHeader>
      <CardContent className="flex-1">
        {activity.length === 0 ? (
          <div className="flex h-[320px] items-center justify-center rounded-lg border border-dashed text-center text-sm text-muted-foreground">
            No hay actividad reciente.
          </div>
        ) : <ScrollArea className="h-[320px] pr-3">
          <ul className="flex flex-col gap-4">
            {activity.map((event) => {
              const Icon = iconByType[event.type]
              return (
                <li key={event.id} className="flex items-start gap-3">
                  <span className={cn("mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full", toneByType[event.type])}>
                    <Icon className="size-3.5" />
                  </span>
                  <div className="flex min-w-0 flex-col">
                    <p className="text-sm leading-snug">{event.message}</p>
                    <span className="text-xs text-muted-foreground">{formatRelativeTime(event.timestamp)}</span>
                  </div>
                </li>
              )
            })}
          </ul>
        </ScrollArea>}
      </CardContent>
    </Card>
  )
}
