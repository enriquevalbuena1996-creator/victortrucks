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
  id: string; user_id: string | null; first_name: string; last_name: string; email: string | null; phone: string | null
  worker_type: Worker["role"]; account_role: "admin" | "worker"; status: Worker["status"]; active: boolean; created_at: string
}

type DbRouteRow = {
  id: string; number: string; route_date: string; scheduled_time: string; estimated_end_time: string
  contractor_id: string | null; route_type: Route["type"]; origin: string; destination: string
  full_address: string | null; additional_stops: Route["additionalStops"]; notes: string | null
  status: "scheduled" | "in_progress" | "completed" | "cancelled" | "problem"; truck_id: string | null
  actual_started_at: string | null; actual_completed_at: string | null
  created_at: string; created_by: string; route_assignments?: { worker_id: string }[]
}

type DbTruckRow = {
  id: string
  number: string
  make: string
  model: string
  year: number
  plate: string
  vin: string | null
  mileage: number
  status: Truck["status"]
  assigned_worker_id: string | null
  notes: string | null
  active: boolean
}

type DbContractorRow = {
  id: string
  company: string
  contact_name: string | null
  phone: string | null
  email: string | null
  address: string | null
  status: Contractor["status"]
  notes: string | null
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
  addTruck: (truck: Truck) => void
  updateTruck: (id: string, patch: Partial<Truck>) => void
  deleteTruck: (id: string) => void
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
  const [trucks, setTrucks] = React.useState<Truck[]>(seedTrucks)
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
      supabase.from("trucks").select("*").eq("active", true).order("number"),
      supabase.from("contractors").select("*").order("company"),
    ]).then(([workerResult, routeResult, truckResult, contractorResult]) => {
      if (workerResult.data) {
        setWorkers((workerResult.data as DbWorkerRow[]).map((row) => ({
          id: row.id,
          userId: row.user_id,
          name: `${row.first_name} ${row.last_name}`.trim(),
          role: row.worker_type,
          phone: row.phone ?? "",
          email: row.email ?? "",
          status: row.status,
          active: row.active,
          currentTruckId: null,
          hireDate: row.created_at.slice(0, 10),
          accountRole: row.account_role,
          createdAt: row.created_at,
        })))
      }
      if (routeResult.data) setRoutes((routeResult.data as DbRouteRow[]).map(mapDbRoute))
      if (truckResult.data) {
        setTrucks((truckResult.data as DbTruckRow[]).map((row) => ({
          id: row.id,
          number: row.number,
          make: row.make,
          model: row.model,
          year: row.year,
          plate: row.plate,
          vin: row.vin ?? undefined,
          mileage: Number(row.mileage),
          status: row.status,
          assignedWorkerId: row.assigned_worker_id,
          notes: row.notes ?? undefined,
          active: row.active,
        })))
      }
      if (contractorResult.data) {
        setContractors((contractorResult.data as DbContractorRow[]).map((row) => ({
          id: row.id,
          company: row.company,
          contactName: row.contact_name ?? "",
          phone: row.phone ?? "",
          email: row.email ?? "",
          address: row.address ?? "",
          status: row.status,
          notes: row.notes ?? undefined,
        })))
      }
    })
  }, [])

  const addRoute = React.useCallback((route: Route) => {
    setRoutes((prev) => [{ ...route, workerIds: route.workerIds ?? [route.driverId, route.helperId].filter(Boolean) as string[] }, ...prev])
    if (route.truckId) {
      setTrucks((prev) => prev.map((truck) =>
        truck.id === route.truckId && truck.status === "available" ? { ...truck, status: "assigned" } : truck,
      ))
    }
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
    setRoutes((prev) => {
      const current = prev.find((route) => route.id === id)
      if (current && patch.truckId !== undefined && patch.truckId !== current.truckId) {
        setTrucks((truckList) => truckList.map((truck) => {
          if (truck.id === patch.truckId && truck.status === "available") return { ...truck, status: "assigned" }
          if (
            truck.id === current.truckId
            && !prev.some((route) => route.id !== id && route.truckId === truck.id && (route.status === "assigned" || route.status === "in_progress"))
          ) return { ...truck, status: "available" }
          return truck
        }))
      }
      return prev.map((route) => (route.id === id ? { ...route, ...patch } : route))
    })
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
    setRoutes((prev) => {
      const deleted = prev.find((route) => route.id === id)
      if (deleted?.truckId) {
        setTrucks((truckList) => truckList.map((truck) =>
          truck.id === deleted.truckId
            && !prev.some((route) => route.id !== id && route.truckId === truck.id && (route.status === "assigned" || route.status === "in_progress"))
            ? { ...truck, status: "available" }
            : truck,
        ))
      }
      return prev.filter((route) => route.id !== id)
    })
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
        if (route.truckId) {
          setTrucks((truckList) => truckList.map((truck) => {
            if (truck.id !== route.truckId) return truck
            if (status === "in_progress") return { ...truck, status: "in_use" }
            if (
              status === "completed" || status === "cancelled"
            ) {
              const hasOtherActiveRoute = prev.some((candidate) =>
                candidate.id !== id
                && candidate.truckId === truck.id
                && (candidate.status === "assigned" || candidate.status === "in_progress"),
              )
              return hasOtherActiveRoute ? truck : { ...truck, status: "available" }
            }
            return truck
          }))
        }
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
          if (assignment.truckId !== undefined && assignment.truckId !== r.truckId) {
            setTrucks((truckList) => truckList.map((truck) => {
              if (truck.id === assignment.truckId && truck.status === "available") return { ...truck, status: "assigned" }
              if (
                truck.id === r.truckId
                && !prev.some((candidate) => candidate.id !== id && candidate.truckId === truck.id && (candidate.status === "assigned" || candidate.status === "in_progress"))
              ) return { ...truck, status: "available" }
              return truck
            }))
          }
          const next: Route = { ...r, ...assignment }
          if (assignment.driverId !== undefined || assignment.helperId !== undefined) {
            next.workerIds = [next.driverId, next.helperId].filter(Boolean) as string[]
          }
          if (next.workerIds?.length && next.status === "unassigned") next.status = "assigned"
          return next
        }),
      )
      if (isSupabaseConfigured() && assignment.truckId !== undefined) {
        void createSupabaseClient().from("routes").update({ truck_id: assignment.truckId }).eq("id", id)
      }
      if (isSupabaseConfigured() && (assignment.driverId !== undefined || assignment.helperId !== undefined)) {
        const workerIds = [...new Set([assignment.driverId, assignment.helperId].filter(Boolean) as string[])]
        const supabase = createSupabaseClient()
        void supabase.from("route_assignments").delete().eq("route_id", id).then(async () => {
          if (workerIds.length) {
            await supabase.from("route_assignments").insert(workerIds.map((workerId) => ({ route_id: id, worker_id: workerId })))
          }
        })
      }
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

  const addTruck = React.useCallback((truck: Truck) => {
    setTrucks((prev) => [truck, ...prev])
  }, [])

  const updateTruck = React.useCallback((id: string, patch: Partial<Truck>) => {
    setTrucks((prev) => prev.map((truck) => (truck.id === id ? { ...truck, ...patch } : truck)))
  }, [])

  const deleteTruck = React.useCallback((id: string) => {
    setTrucks((prev) => prev.filter((truck) => truck.id !== id))
    setRoutes((prev) => prev.map((route) => (route.truckId === id ? { ...route, truckId: null } : route)))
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
      addTruck,
      updateTruck,
      deleteTruck,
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
      addTruck,
      updateTruck,
      deleteTruck,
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
