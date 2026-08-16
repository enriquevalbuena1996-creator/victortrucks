import type {
  RouteStatus,
  WorkerRole,
  WorkerStatus,
  TruckStatus,
  ContractorStatus,
  RouteType,
  WeekdayKey,
} from "./types"

// Spanish labels for every enum used across the UI.

export const routeStatusLabels: Record<RouteStatus, string> = {
  unassigned: "Sin Asignar",
  assigned: "Programada",
  in_progress: "En Curso",
  completed: "Completada",
  delayed: "Retrasada",
  cancelled: "Cancelada",
  problem: "Con Problema",
}

export const workerRoleLabels: Record<WorkerRole, string> = {
  driver: "Driver",
  helper: "Helper",
  driver_helper: "Driver / Helper",
  unspecified: "Por definir",
}

export const workerStatusLabels: Record<WorkerStatus, string> = {
  available: "Disponible",
  assigned: "Asignado",
  off: "Descanso",
  in_progress: "En Ruta",
  inactive: "Inactivo",
}

export const truckStatusLabels: Record<TruckStatus, string> = {
  available: "Disponible",
  assigned: "Asignado",
  in_use: "En Uso",
  maintenance: "Mantenimiento",
  out_of_service: "Fuera de Servicio",
  inactive: "Inactivo",
}

export const contractorStatusLabels: Record<ContractorStatus, string> = {
  active: "Activo",
  inactive: "Inactivo",
}

export const routeTypeLabels: Record<RouteType, string> = {
  delivery: "Entrega",
  pickup: "Recolección",
  line_haul: "Transporte Largo",
  local: "Local",
}

export const weekdayLabels: Record<WeekdayKey, string> = {
  monday: "Lunes",
  tuesday: "Martes",
  wednesday: "Miércoles",
  thursday: "Jueves",
  friday: "Viernes",
  saturday: "Sábado",
}

export const weekdayOrder: WeekdayKey[] = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]

// Badge style variants keyed by semantic status. Uses subtle tinted backgrounds.
export const routeStatusStyles: Record<RouteStatus, string> = {
  unassigned: "bg-muted text-muted-foreground border-border",
  assigned: "bg-sky-100 text-sky-800 border-sky-200",
  in_progress: "bg-amber-100 text-amber-800 border-amber-200",
  completed: "bg-emerald-100 text-emerald-800 border-emerald-200",
  delayed: "bg-orange-100 text-orange-800 border-orange-200",
  cancelled: "bg-zinc-100 text-zinc-600 border-zinc-200",
  problem: "bg-red-100 text-red-800 border-red-200",
}

export const workerStatusStyles: Record<WorkerStatus, string> = {
  available: "bg-emerald-100 text-emerald-800 border-emerald-200",
  assigned: "bg-sky-100 text-sky-800 border-sky-200",
  off: "bg-zinc-100 text-zinc-600 border-zinc-200",
  in_progress: "bg-amber-100 text-amber-800 border-amber-200",
  inactive: "bg-red-100 text-red-700 border-red-200",
}

export const workerStatusDot: Record<WorkerStatus, string> = {
  available: "bg-emerald-500",
  assigned: "bg-sky-500",
  off: "bg-zinc-400",
  in_progress: "bg-amber-500",
  inactive: "bg-red-500",
}

export const truckStatusStyles: Record<TruckStatus, string> = {
  available: "bg-emerald-100 text-emerald-800 border-emerald-200",
  assigned: "bg-sky-100 text-sky-800 border-sky-200",
  in_use: "bg-blue-100 text-blue-800 border-blue-200",
  maintenance: "bg-amber-100 text-amber-800 border-amber-200",
  out_of_service: "bg-red-100 text-red-800 border-red-200",
  inactive: "bg-zinc-100 text-zinc-600 border-zinc-200",
}

export const contractorStatusStyles: Record<ContractorStatus, string> = {
  active: "bg-emerald-100 text-emerald-800 border-emerald-200",
  inactive: "bg-zinc-100 text-zinc-600 border-zinc-200",
}

// Left accent bar color for route cards on the dispatch board.
export const routeStatusAccent: Record<RouteStatus, string> = {
  unassigned: "bg-zinc-300",
  assigned: "bg-sky-500",
  in_progress: "bg-amber-500",
  completed: "bg-emerald-500",
  delayed: "bg-orange-500",
  cancelled: "bg-zinc-400",
  problem: "bg-red-500",
}
