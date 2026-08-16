"use client"

import * as React from "react"
import { useData } from "@/lib/store"
import type { Route } from "@/lib/types"
import { RouteFormDialog } from "@/components/routes/route-form-dialog"
import { ReassignDialog } from "@/components/routes/reassign-dialog"
import { RouteDetailDrawer } from "@/components/routes/route-detail-drawer"

interface RouteUIState {
  openRouteDrawer: (id: string) => void
  openCreateRoute: (defaults?: { date?: string; driverId?: string | null }) => void
  openEditRoute: (route: Route) => void
  openReassign: (route: Route) => void
}

const RouteUIContext = React.createContext<RouteUIState | null>(null)

export function RouteUIProvider({ children }: { children: React.ReactNode }) {
  const { routes } = useData()
  const [drawerRouteId, setDrawerRouteId] = React.useState<string | null>(null)
  const [formOpen, setFormOpen] = React.useState(false)
  const [formRoute, setFormRoute] = React.useState<Route | null>(null)
  const [formDefaults, setFormDefaults] = React.useState<{ date?: string; driverId?: string | null }>({})
  const [reassignOpen, setReassignOpen] = React.useState(false)
  const [reassignRoute, setReassignRoute] = React.useState<Route | null>(null)

  const openRouteDrawer = React.useCallback((id: string) => setDrawerRouteId(id), [])

  const openCreateRoute = React.useCallback((defaults?: { date?: string; driverId?: string | null }) => {
    setFormRoute(null)
    setFormDefaults(defaults ?? {})
    setFormOpen(true)
  }, [])

  const openEditRoute = React.useCallback((route: Route) => {
    setFormRoute(route)
    setFormDefaults({})
    setFormOpen(true)
  }, [])

  const openReassign = React.useCallback((route: Route) => {
    setReassignRoute(route)
    setReassignOpen(true)
  }, [])

  const value = React.useMemo(
    () => ({ openRouteDrawer, openCreateRoute, openEditRoute, openReassign }),
    [openRouteDrawer, openCreateRoute, openEditRoute, openReassign],
  )

  // Keep the drawer route in sync with the latest store data.
  const drawerRoute = drawerRouteId ? (routes.find((r) => r.id === drawerRouteId) ?? null) : null

  return (
    <RouteUIContext.Provider value={value}>
      {children}
      <RouteDetailDrawer
        route={drawerRoute}
        open={Boolean(drawerRoute)}
        onOpenChange={(o) => !o && setDrawerRouteId(null)}
        onEdit={(r) => {
          setDrawerRouteId(null)
          openEditRoute(r)
        }}
        onReassign={(r) => {
          setDrawerRouteId(null)
          openReassign(r)
        }}
      />
      <RouteFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        route={formRoute}
        defaultDate={formDefaults.date}
        defaultDriverId={formDefaults.driverId}
      />
      <ReassignDialog open={reassignOpen} onOpenChange={setReassignOpen} route={reassignRoute} />
    </RouteUIContext.Provider>
  )
}

export function useRouteUI(): RouteUIState {
  const ctx = React.useContext(RouteUIContext)
  if (!ctx) throw new Error("useRouteUI must be used within RouteUIProvider")
  return ctx
}
