// Core domain types for the dispatch management system.
// Designed so mock data can later be swapped for Supabase/PostgreSQL without UI changes.

export type WorkerRole = "driver" | "helper" | "driver_helper"

export type UserRole = "admin" | "worker"

export type WorkerStatus = "available" | "assigned" | "off" | "in_progress" | "inactive"

export type RouteStatus =
  | "unassigned"
  | "assigned"
  | "in_progress"
  | "completed"
  | "delayed"
  | "cancelled"
  | "problem"

export type TruckStatus = "available" | "assigned" | "maintenance" | "out_of_service"

export type ContractorStatus = "active" | "inactive"

export type RouteType = "delivery" | "pickup" | "line_haul" | "local"

export type WeekdayKey = "monday" | "tuesday" | "wednesday" | "thursday" | "friday"

export interface Worker {
  id: string
  name: string
  role: WorkerRole
  phone: string
  email: string
  status: WorkerStatus
  active: boolean
  avatarUrl?: string
  currentTruckId?: string | null
  hireDate: string // ISO
  userId?: string | null
  createdAt?: string
}

export interface Truck {
  id: string
  number: string // e.g. "01"
  make: string
  model: string
  year: number
  plate: string
  mileage: number
  status: TruckStatus
  assignedWorkerId?: string | null
  notes?: string
}

export interface Contractor {
  id: string
  company: string
  contactName: string
  phone: string
  email: string
  address: string
  status: ContractorStatus
  notes?: string
}

export interface RouteStop {
  id: string
  address: string
}

export interface Route {
  id: string
  number: string // e.g. "1542"
  date: string // ISO date (yyyy-MM-dd)
  startTime: string // e.g. "07:00"
  estimatedEndTime: string // e.g. "10:30"
  contractorId: string
  type: RouteType
  origin: string
  destination: string
  additionalStops: RouteStop[]
  driverId?: string | null
  helperId?: string | null
  workerIds?: string[]
  truckId?: string | null
  routePay: number // paid by contractor
  workerPay: number // paid to workers
  notes?: string
  status: RouteStatus
  fullAddress?: string
  actualStartedAt?: string | null
  actualCompletedAt?: string | null
  createdAt?: string
  createdBy?: string
}

export interface ActivityEvent {
  id: string
  type: "route_completed" | "route_assigned" | "truck_status" | "route_moved" | "problem_reported"
  message: string
  timestamp: string // ISO
}

export interface RouteTimelineEvent {
  time: string // e.g. "07:00"
  label: string
}

export interface Notification {
  id: string
  title: string
  description: string
  timestamp: string
  read: boolean
  variant: "info" | "warning" | "success" | "problem"
}
