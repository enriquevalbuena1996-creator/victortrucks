"use client"

import * as React from "react"
import type {
  Worker,
  Truck,
  Contractor,
  Route,
  ActivityEvent,
  Notification,
  RouteStatus,
} from "./types"
import {
  workers as seedWorkers,
  trucks as seedTrucks,
  contractors as seedContractors,
  routes as seedRoutes,
  activityEvents as seedActivity,
  notifications as seedNotifications,
} from "./mock-data"
import { createClient as createSupabaseClient } from "./supabase/client"
import { isSupabaseConfigured } from "./supabase/config"

type DbWorkerRow = {
  id: string; user_id: string | null; first_name: string; last_name: string; email: string; phone: string
  worker_type: Worker["role"]; status: Worker["status"]; active: boolean; created_at: string
}

type DbRouteRow = {
  id: string; number: string; route_date: string; scheduled_time: string; estimated_end_time: string
  contractor_id: string | null; route_type: Route["type"]; origin: string; destination: string
  full_address: string | null; additional_stops: Route["additionalStops"]; notes: string | null
  status: "scheduled" | "in_progress" | "completed" | "cancelled" | "problem"; truck_id: string | null
  route_pay: number; worker_pay: number; actual_started_at: string | null; actual_completed_at: string | null
  created_at: string; created_by: string; route_assignments?: { worker_id: string }[]
}

function fromDbRouteStatus(status: DbRouteRow["status"]): RouteStatus {
  return status === "scheduled" ? "assigned" : status
}

function toDbRouteStatus(status: RouteStatus): DbRouteRow["status"] {
  if (status === "assigned" || status === "unassigned") return "scheduled"
  if (status === "delayed") return "problem"
  return status
}

function mapDbRoute(row: DbRouteRow): Route {
  const workerIds = row.route_assignments?.map((assignment) => assignment.worker_id) ?? []
  return {
    id: row.id,
    number: row.number,
    date: row.route_date,
    startTime: row.scheduled_time.slice(0, 5),
    estimatedEndTime: row.estimated_end_time.slice(0, 5),
    contractorId: row.contractor_id ?? "",
    type: row.route_type,
    origin: row.origin,
    destination: row.destination,
    fullAddress: row.full_address ?? undefined,
    additionalStops: row.additional_stops ?? [],
    notes: row.notes ?? undefined,
    status: row.status === "scheduled" && workerIds.length === 0 ? "unassigned" : fromDbRouteStatus(row.status),
    driverId: workerIds[0] ?? null,
    helperId: workerIds[1] ?? null,
    workerIds,
    truckId: row.truck_id,
    routePay: Number(row.route_pay),
    workerPay: Number(row.worker_pay),
    actualStartedAt: row.actual_started_at,
    actualCompletedAt: row.actual_completed_at,
    createdAt: row.created_at,
    createdBy: row.created_by,
  }
}

interface DataState {
  workers: Worker[]
  trucks: Truck[]
  contractors: Contractor[]
  routes: Route[]
  activity: ActivityEvent[]
  notifications: Notification[]
  // mutations
  addRoute: (route: Route) => void
  updateRoute: (id: string, patch: Partial<Route>) => void
  deleteRoute: (id: string) => void
  duplicateRoute: (id: string) => void
  setRouteStatus: (id: string, status: RouteStatus) => void
  assignRoute: (id: string, assignment: { driverId?: string | null; helperId?: string | null; truckId?: string | null }) => void
  markNotificationsRead: () => void
  addContractor: (contractor: Contractor) => void
  addWorker: (worker: Worker) => void
  updateWorker: (id: string, patch: Partial<Worker>) => void
}

const DataContext = React.createContext<DataState | null>(null)

let idCounter = 1000

function pushActivity(list: ActivityEvent[], message: string, type: ActivityEvent["type"]): ActivityEvent[] {
  const event: ActivityEvent = {
    id: `a${++idCounter}`,
    type,
    message,
    timestamp: new Date().toISOString(),
  }
  return [event, ...list].slice(0, 30)
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [workers, setWorkers] = React.useState<Worker[]>(seedWorkers)
  const [trucks] = React.useState<Truck[]>(seedTrucks)
  const [contractors, setContractors] = React.useState<Contractor[]>(seedContractors)
  const [routes, setRoutes] = React.useState<Route[]>(seedRoutes)
  const [activity, setActivity] = React.useState<ActivityEvent[]>(seedActivity)
  const [notifications, setNotifications] = React.useState<Notification[]>(seedNotifications)

  React.useEffect(() => {
    if (!isSupabaseConfigured()) return
    const supabase = createSupabaseClient()
    void Promise.all([
      supabase.from("workers").select("*").order("first_name"),
      supabase.from("routes").select("*, route_assignments(worker_id)").order("route_date", { ascending: false }),
    ]).then(([workerResult, routeResult]) => {
      if (workerResult.data) {
        setWorkers((workerResult.data as DbWorkerRow[]).map((row) => ({
          id: row.id,
          userId: row.user_id,
          name: `${row.first_name} ${row.last_name}`.trim(),
          role: row.worker_type,
          phone: row.phone,
          email: row.email,
          status: row.status,
          active: row.active,
          currentTruckId: null,
          hireDate: row.created_at.slice(0, 10),
          createdAt: row.created_at,
        })))
      }
      if (routeResult.data) setRoutes((routeResult.data as DbRouteRow[]).map(mapDbRoute))
    })
  }, [])

  const addRoute = React.useCallback((route: Route) => {
    setRoutes((prev) => [{ ...route, workerIds: route.workerIds ?? [route.driverId, route.helperId].filter(Boolean) as string[] }, ...prev])
    setActivity((prev) => pushActivity(prev, `Ruta #${route.number} creada`, "route_assigned"))
    if (isSupabaseConfigured()) {
      const supabase = createSupabaseClient()
      void supabase.auth.getUser().then(async ({ data }) => {
        if (!data.user) return
        const { error } = await supabase.from("routes").insert({
          id: route.id,
          number: route.number,
          route_date: route.date,
          scheduled_time: route.startTime,
          estimated_end_time: route.estimatedEndTime,
          contractor_id: route.contractorId || null,
          route_type: route.type,
          origin: route.origin,
          destination: route.destination,
          full_address: route.fullAddress ?? null,
          additional_stops: route.additionalStops,
          notes: route.notes ?? null,
          status: toDbRouteStatus(route.status),
          truck_id: route.truckId ?? null,
          route_pay: route.routePay,
          worker_pay: route.workerPay,
          created_by: data.user.id,
        })
        if (!error && route.workerIds?.length) {
          await supabase.from("route_assignments").insert(
            route.workerIds.map((workerId) => ({ route_id: route.id, worker_id: workerId })),
          )
        }
      })
    }
  }, [])

  const updateRoute = React.useCallback((id: string, patch: Partial<Route>) => {
    setRoutes((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)))
    if (isSupabaseConfigured()) {
      const supabase = createSupabaseClient()
      const dbPatch: Record<string, unknown> = {}
      if (patch.number !== undefined) dbPatch.number = patch.number
      if (patch.date !== undefined) dbPatch.route_date = patch.date
      if (patch.startTime !== undefined) dbPatch.scheduled_time = patch.startTime
      if (patch.estimatedEndTime !== undefined) dbPatch.estimated_end_time = patch.estimatedEndTime
      if (patch.contractorId !== undefined) dbPatch.contractor_id = patch.contractorId || null
      if (patch.type !== undefined) dbPatch.route_type = patch.type
      if (patch.origin !== undefined) dbPatch.origin = patch.origin
      if (patch.destination !== undefined) dbPatch.destination = patch.destination
      if (patch.fullAddress !== undefined) dbPatch.full_address = patch.fullAddress ?? null
      if (patch.additionalStops !== undefined) dbPatch.additional_stops = patch.additionalStops
      if (patch.notes !== undefined) dbPatch.notes = patch.notes ?? null
      if (patch.status !== undefined) dbPatch.status = toDbRouteStatus(patch.status)
      if (patch.truckId !== undefined) dbPatch.truck_id = patch.truckId
      if (patch.routePay !== undefined) dbPatch.route_pay = patch.routePay
      if (patch.workerPay !== undefined) dbPatch.worker_pay = patch.workerPay
      if (Object.keys(dbPatch).length) void supabase.from("routes").update(dbPatch).eq("id", id)
      if (patch.workerIds) {
        void supabase.from("route_assignments").delete().eq("route_id", id).then(async () => {
          if (patch.workerIds?.length) {
            await supabase.from("route_assignments").insert(
              patch.workerIds.map((workerId) => ({ route_id: id, worker_id: workerId })),
            )
          }
        })
      }
    }
  }, [])

  const deleteRoute = React.useCallback((id: string) => {
    setRoutes((prev) => prev.filter((r) => r.id !== id))
    if (isSupabaseConfigured()) void createSupabaseClient().from("routes").delete().eq("id", id)
  }, [])

  const duplicateRoute = React.useCallback((id: string) => {
    setRoutes((prev) => {
      const original = prev.find((r) => r.id === id)
      if (!original) return prev
      const copy: Route = {
        ...original,
        id: crypto.randomUUID(),
        number: String(Number.parseInt(original.number, 10) + 1000),
        status: "unassigned",
        driverId: null,
        helperId: null,
        workerIds: [],
        truckId: null,
      }
      return [copy, ...prev]
    })
  }, [])

  const setRouteStatus = React.useCallback((id: string, status: RouteStatus) => {
    const changedAt = new Date().toISOString()
    setRoutes((prev) => {
      const route = prev.find((r) => r.id === id)
      if (route) {
        setActivity((a) =>
          pushActivity(
            a,
            `Ruta #${route.number} actualizada`,
            status === "completed" ? "route_completed" : status === "problem" ? "problem_reported" : "route_assigned",
          ),
        )
      }
      return prev.map((r) => {
        if (r.id !== id) return r
        return {
          ...r,
          status,
          actualStartedAt: status === "in_progress" ? (r.actualStartedAt ?? changedAt) : r.actualStartedAt,
          actualCompletedAt: status === "completed" ? changedAt : r.actualCompletedAt,
        }
      })
    })
    if (isSupabaseConfigured()) {
      const patch: Record<string, unknown> = { status: toDbRouteStatus(status) }
      if (status === "in_progress") patch.actual_started_at = changedAt
      if (status === "completed") patch.actual_completed_at = changedAt
      void createSupabaseClient().from("routes").update(patch).eq("id", id)
    }
  }, [])

  const assignRoute = React.useCallback(
    (id: string, assignment: { driverId?: string | null; helperId?: string | null; truckId?: string | null }) => {
      setRoutes((prev) =>
        prev.map((r) => {
          if (r.id !== id) return r
          const next = { ...r, ...assignment }
          if (next.driverId && next.status === "unassigned") next.status = "assigned"
          return next
        }),
      )
    },
    [],
  )

  const markNotificationsRead = React.useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }, [])

  const addContractor = React.useCallback((contractor: Contractor) => {
    setContractors((prev) => [contractor, ...prev])
  }, [])

  const addWorker = React.useCallback((worker: Worker) => {
    setWorkers((prev) => [worker, ...prev])
  }, [])

  const updateWorker = React.useCallback((id: string, patch: Partial<Worker>) => {
    setWorkers((prev) => prev.map((worker) => (worker.id === id ? { ...worker, ...patch } : worker)))
  }, [])

  const value = React.useMemo<DataState>(
    () => ({
      workers,
      trucks,
      contractors,
      routes,
      activity,
      notifications,
      addRoute,
      updateRoute,
      deleteRoute,
      duplicateRoute,
      setRouteStatus,
      assignRoute,
      markNotificationsRead,
      addContractor,
      addWorker,
      updateWorker,
    }),
    [
      workers,
      trucks,
      contractors,
      routes,
      activity,
      notifications,
      addRoute,
      updateRoute,
      deleteRoute,
      duplicateRoute,
      setRouteStatus,
      assignRoute,
      markNotificationsRead,
      addContractor,
      addWorker,
      updateWorker,
    ],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData(): DataState {
  const ctx = React.useContext(DataContext)
  if (!ctx) throw new Error("useData must be used within DataProvider")
  return ctx
}

// ---------- Selectors (pure helpers) ----------

export function getWorkerById(workers: Worker[], id?: string | null): Worker | undefined {
  return id ? workers.find((w) => w.id === id) : undefined
}

export function getTruckById(trucks: Truck[], id?: string | null): Truck | undefined {
  return id ? trucks.find((t) => t.id === id) : undefined
}

export function getContractorById(contractors: Contractor[], id?: string | null): Contractor | undefined {
  return id ? contractors.find((c) => c.id === id) : undefined
}
