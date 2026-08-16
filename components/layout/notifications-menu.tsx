"use client"

import { Bell, CheckCircle2, AlertTriangle, Info, TriangleAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"
import { useData } from "@/lib/store"
import { formatRelativeTime } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { Notification } from "@/lib/types"

const variantIcon: Record<Notification["variant"], typeof Info> = {
  success: CheckCircle2,
  warning: AlertTriangle,
  info: Info,
  problem: TriangleAlert,
}

const variantColor: Record<Notification["variant"], string> = {
  success: "text-emerald-600",
  warning: "text-amber-600",
  info: "text-sky-600",
  problem: "text-red-600",
}

export function NotificationsMenu() {
  const { notifications, markNotificationsRead } = useData()
  const unread = notifications.filter((n) => !n.read).length

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button variant="outline" size="icon" className="relative" aria-label="Notificaciones" />
        }
      >
        <Bell className="size-4" />
        {unread > 0 ? (
          <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-semibold text-white">
            {unread}
          </span>
        ) : null}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between p-3">
          <p className="text-sm font-semibold">Notificaciones</p>
          {unread > 0 ? (
            <Button variant="ghost" size="sm" className="h-auto p-0 text-xs" onClick={markNotificationsRead}>
              Marcar todas leídas
            </Button>
          ) : null}
        </div>
        <Separator />
        <div className="max-h-96 overflow-y-auto">
          {!notifications.length && <p className="p-6 text-center text-sm text-muted-foreground">No hay notificaciones.</p>}
          {notifications.map((n) => {
            const Icon = variantIcon[n.variant]
            return (
              <div key={n.id} className={cn("flex gap-3 p-3", !n.read && "bg-accent/50")}>
                <Icon className={cn("mt-0.5 size-4 shrink-0", variantColor[n.variant])} aria-hidden />
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-medium">{n.title}</p>
                  <p className="text-sm text-muted-foreground">{n.description}</p>
                  <p className="text-xs text-muted-foreground">{formatRelativeTime(n.timestamp)}</p>
                </div>
              </div>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}
