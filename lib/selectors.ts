import type { Route, Worker, Truck, Contractor, WeekdayKey } from "./types"
import { parseISODate, toISODate } from "./format"
import { getWorkWeekDates } from "./mock-data"

const weekdayByIndex: WeekdayKey[] = ["monday", "tuesday", "wednesday", "thursday", "friday"]

export function routesForDate(routes: Route[], iso: string): Route[] {
  return routes.filter((r) => r.date === iso)
}

export function routesForWeek(routes: Route[], weekDates: string[]): Route[] {
  const set = new Set(weekDates)
  return routes.filter((r) => set.has(r.date))
}

export function routeHasWorker(route: Route, workerId: string): boolean {
  return route.workerIds?.includes(workerId) || route.driverId === workerId || route.helperId === workerId
}

// Map an ISO date to a weekday key (only Mon-Fri are relevant).
export function weekdayKeyForDate(iso: string): WeekdayKey | null {
  const day = parseISODate(iso).getDay() // 0 Sun..6 Sat
  if (day < 1 || day > 5) return null
  return weekdayByIndex[day - 1]
}

export interface DashboardStats {
  routesToday: number
  workersScheduled: number
  availableWorkers: number
  routesInProgress: number
  completedRoutes: number
  trucksAvailable: number
}

export function getDashboardStats(
  routes: Route[],
  workers: Worker[],
  trucks: Truck[],
  today: string,
): DashboardStats {
  const todayRoutes = routesForDate(routes, today)
  const scheduledWorkerIds = new Set<string>()
  todayRoutes.forEach((r) => {
    r.workerIds?.forEach((id) => scheduledWorkerIds.add(id))
    if (r.driverId) scheduledWorkerIds.add(r.driverId)
    if (r.helperId) scheduledWorkerIds.add(r.helperId)
  })
  return {
    routesToday: todayRoutes.length,
    workersScheduled: scheduledWorkerIds.size,
    availableWorkers: workers.filter(
      (w) => w.active && w.status !== "off" && w.status !== "inactive" && !scheduledWorkerIds.has(w.id),
    ).length,
    routesInProgress: todayRoutes.filter((r) => r.status === "in_progress").length,
    completedRoutes: todayRoutes.filter((r) => r.status === "completed").length,
    trucksAvailable: trucks.filter((t) => t.status === "available").length,
  }
}

// A worker's assignment for a given date (returns first route where they are driver or helper).
export function workerRouteForDate(routes: Route[], workerId: string, iso: string): Route | undefined {
  return routes.find((r) => r.date === iso && routeHasWorker(r, workerId))
}

export function workerRoutesForWeek(routes: Route[], workerId: string, weekDates: string[]): Route[] {
  const set = new Set(weekDates)
  return routes.filter((r) => set.has(r.date) && routeHasWorker(r, workerId))
}

// Business rule: a date with >=1 completed route counts as one worked day.
export function workedDays(routes: Route[], workerId: string, withinDates?: string[]): string[] {
  const set = withinDates ? new Set(withinDates) : null
  const days = new Set<string>()
  routes.forEach((r) => {
    if (!r.actualStartedAt && r.status !== "in_progress" && r.status !== "completed") return
    if (!routeHasWorker(r, workerId)) return
    if (set && !set.has(r.date)) return
    days.add(r.date)
  })
  return [...days].sort()
}

export interface WorkerStats {
  daysWorkedWeek: number
  daysWorkedMonth: number
  routesWeek: number
  routesMonth: number
  hoursWeek: number
}

function routeHours(route: Route): number {
  const [sh, sm] = route.startTime.split(":").map(Number)
  const [eh, em] = route.estimatedEndTime.split(":").map(Number)
  const mins = eh * 60 + em - (sh * 60 + sm)
  return Math.max(0, mins) / 60
}

export function getWorkerStats(routes: Route[], workerId: string): WorkerStats {
  const weekDates = getWorkWeekDates()
  const now = new Date()
  const monthDates: string[] = []
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0)
  for (let d = new Date(monthStart); d <= monthEnd; d.setDate(d.getDate() + 1)) {
    monthDates.push(toISODate(d))
  }
  const weekRoutes = workerRoutesForWeek(routes, workerId, weekDates)
  const monthRoutesList = routes.filter(
    (r) => monthDates.includes(r.date) && routeHasWorker(r, workerId),
  )
  return {
    daysWorkedWeek: workedDays(routes, workerId, weekDates).length,
    daysWorkedMonth: workedDays(routes, workerId, monthDates).length,
    routesWeek: weekRoutes.length,
    routesMonth: monthRoutesList.length,
    hoursWeek: Math.round(weekRoutes.filter((r) => r.status === "completed").reduce((sum, r) => sum + routeHours(r), 0)),
  }
}

export interface TruckStats {
  daysUsed: number
  routes: number
}

export function getTruckStats(routes: Route[], truckId: string): TruckStats {
  const weekDates = getWorkWeekDates()
  const truckRoutes = routes.filter((r) => r.truckId === truckId && weekDates.includes(r.date))
  const days = new Set(truckRoutes.map((r) => r.date))
  return { daysUsed: days.size, routes: truckRoutes.length }
}

export function truckRoutes(routes: Route[], truckId: string): Route[] {
  return routes.filter((r) => r.truckId === truckId)
}

export interface ContractorStats {
  activeRoutes: number
  routesMonth: number
  revenueMonth: number
}

export function getContractorStats(routes: Route[], contractorId: string): ContractorStats {
  const now = new Date()
  const contractorRoutes = routes.filter((r) => r.contractorId === contractorId)
  const monthRoutes = contractorRoutes.filter((r) => {
    const d = parseISODate(r.date)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  })
  return {
    activeRoutes: contractorRoutes.filter((r) => r.status === "assigned" || r.status === "in_progress").length,
    routesMonth: monthRoutes.length,
    revenueMonth: monthRoutes.reduce((sum, r) => sum + r.routePay, 0),
  }
}

export function contractorRoutes(routes: Route[], contractorId: string): Route[] {
  return routes.filter((r) => r.contractorId === contractorId)
}

export { routeHours }
