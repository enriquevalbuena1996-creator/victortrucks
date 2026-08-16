import type {
  Worker,
  Truck,
  Contractor,
  Route,
  ActivityEvent,
  Notification,
  RouteTimelineEvent,
} from "./types"
import { toISODate } from "./format"

// Returns the Monday of the week containing `ref`.
export function getMonday(ref: Date = new Date()): Date {
  const date = new Date(ref)
  const day = date.getDay()
  date.setDate(date.getDate() + (day === 0 ? -6 : 1 - day))
  date.setHours(0, 0, 0, 0)
  return date
}

// RutaFlota operates Monday through Saturday. Sunday is outside the work week.
export function getWorkWeekDates(ref: Date = new Date()): string[] {
  const monday = getMonday(ref)
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(monday)
    date.setDate(monday.getDate() + index)
    return toISODate(date)
  })
}

export const workers: Worker[] = [
  {
    id: "w1",
    name: "Yordanis Figueroa",
    role: "driver",
    phone: "",
    email: "",
    status: "available",
    active: true,
    currentTruckId: null,
    hireDate: "",
    userId: null,
    accountRole: "worker",
  },
  {
    id: "w2",
    name: "Luis Roa",
    role: "driver",
    phone: "",
    email: "",
    status: "available",
    active: true,
    currentTruckId: null,
    hireDate: "",
    userId: null,
    accountRole: "worker",
  },
  {
    id: "w3",
    name: "Jean Mendez",
    role: "helper",
    phone: "",
    email: "",
    status: "available",
    active: true,
    currentTruckId: null,
    hireDate: "",
    userId: null,
    accountRole: "worker",
  },
  {
    id: "w4",
    name: "José Mendez",
    role: "driver",
    phone: "",
    email: "",
    status: "available",
    active: true,
    currentTruckId: null,
    hireDate: "",
    userId: null,
    accountRole: "worker",
  },
  {
    id: "w5",
    name: "Víctor Galvis",
    role: "driver",
    phone: "",
    email: "",
    status: "available",
    active: true,
    currentTruckId: null,
    hireDate: "",
    userId: null,
    accountRole: "admin",
  },
  {
    id: "w6",
    name: "Alexis Romero",
    role: "helper",
    phone: "",
    email: "",
    status: "available",
    active: true,
    currentTruckId: null,
    hireDate: "",
    userId: null,
    accountRole: "worker",
  },
  {
    id: "w7",
    name: "Jhon Kelvis",
    role: "helper",
    phone: "",
    email: "",
    status: "available",
    active: true,
    currentTruckId: null,
    hireDate: "",
    userId: null,
    accountRole: "worker",
  },
]

// Real initial contractors remain available when Supabase is not configured.
export const trucks: Truck[] = []
export const contractors: Contractor[] = [
  {
    id: "contractor-rxo-amazon",
    company: "RXO LOGISTICS — AMAZON",
    contactName: "",
    phone: "",
    email: "",
    address: "",
    status: "active",
  },
  {
    id: "contractor-pulsen-best-buy",
    company: "PULSEN LOGISTICS — BEST BUY",
    contactName: "",
    phone: "",
    email: "",
    address: "",
    status: "active",
  },
  {
    id: "contractor-maersk-lowes",
    company: "MAERSK LOGISTICS — LOWES",
    contactName: "",
    phone: "",
    email: "",
    address: "",
    status: "active",
  },
]
export const routes: Route[] = []
export const activityEvents: ActivityEvent[] = []
export const notifications: Notification[] = []
export const sampleRouteTimeline: RouteTimelineEvent[] = []

export const currentAdmin = {
  name: "Víctor Galvis",
  role: "Dueño / Administrador",
  email: "",
}

export const TODAY = toISODate(new Date())
