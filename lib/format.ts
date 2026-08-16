// US conventions with Spanish UI: USD currency, US phone format, 12-hour time.

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatCurrencyCents(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value)
}

// Converts "07:00" (24h) into "7:00 AM".
export function formatTime12(time: string): string {
  if (!time) return "—"
  const [hStr, mStr] = time.split(":")
  let h = Number.parseInt(hStr, 10)
  const m = mStr ?? "00"
  const period = h >= 12 ? "PM" : "AM"
  h = h % 12
  if (h === 0) h = 12
  return `${h}:${m} ${period}`
}

export function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "")
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`
  }
  return phone
}

export function formatMileage(miles: number): string {
  return `${new Intl.NumberFormat("en-US").format(miles)} mi`
}

const monthsEs = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
]

const daysEs = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"]

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

// Formats an ISO date (yyyy-MM-dd) into "12 de marzo de 2026".
export function formatDateLong(iso: string): string {
  const d = parseISODate(iso)
  return `${d.getDate()} de ${monthsEs[d.getMonth()]} de ${d.getFullYear()}`
}

// "Lun 12 mar"
export function formatDateShort(iso: string): string {
  const d = parseISODate(iso)
  return `${capitalize(daysEs[d.getDay()]).slice(0, 3)} ${d.getDate()} ${monthsEs[d.getMonth()].slice(0, 3)}`
}

export function formatWeekdayName(iso: string): string {
  const d = parseISODate(iso)
  return capitalize(daysEs[d.getDay()])
}

// Parse yyyy-MM-dd as a local date (avoids timezone shifting).
export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split("-").map((n) => Number.parseInt(n, 10))
  return new Date(y, m - 1, d)
}

export function toISODate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

// Relative time in Spanish for activity feeds.
export function formatRelativeTime(iso: string): string {
  const then = new Date(iso).getTime()
  const now = Date.now()
  const diffMin = Math.round((now - then) / 60000)
  if (diffMin < 1) return "ahora"
  if (diffMin < 60) return `hace ${diffMin} min`
  const diffHr = Math.round(diffMin / 60)
  if (diffHr < 24) return `hace ${diffHr} h`
  const diffDay = Math.round(diffHr / 24)
  return `hace ${diffDay} d`
}
