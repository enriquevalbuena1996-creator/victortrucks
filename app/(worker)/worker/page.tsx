import Link from "next/link"
import { CalendarCheck, ChevronRight, Clock3, History, MapPin } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import { createClient } from "@/lib/supabase/server"
import { formatDateShort, formatTime12, toISODate } from "@/lib/format"

type WorkerRoute = {
  id: string
  number: string
  route_date: string
  scheduled_time: string
  origin: string
  destination: string
  status: "scheduled" | "in_progress" | "completed" | "cancelled" | "problem"
}

const statusLabels: Record<WorkerRoute["status"], string> = {
  scheduled: "Programada",
  in_progress: "En Curso",
  completed: "Completada",
  cancelled: "Cancelada",
  problem: "Con Problema",
}

export default async function WorkerHomePage() {
  if (!isSupabaseConfigured()) {
    return (
      <Card><CardHeader><CardTitle>Portal del Trabajador</CardTitle></CardHeader>
        <CardContent className="text-sm text-muted-foreground">Configura las variables de Supabase y aplica la migración para activar el acceso seguro.</CardContent>
      </Card>
    )
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: worker } = await supabase.from("workers").select("id, first_name, last_name").eq("user_id", user!.id).single()
  if (!worker) return <Card><CardContent className="py-10 text-center">Tu usuario no está vinculado a un trabajador activo.</CardContent></Card>

  const { data: assignments } = await supabase
    .from("route_assignments")
    .select("routes(id, number, route_date, scheduled_time, origin, destination, status)")
    .eq("worker_id", worker.id)
  const routes = (assignments ?? [])
    .map((assignment) => assignment.routes as unknown as WorkerRoute)
    .filter(Boolean)
    .sort((a, b) => a.route_date.localeCompare(b.route_date) || a.scheduled_time.localeCompare(b.scheduled_time))
  const today = toISODate(new Date())
  const todayRoutes = routes.filter((route) => route.route_date === today)
  const upcoming = routes.filter((route) => route.route_date > today && route.status === "scheduled").slice(0, 5)
  const { data: days } = await supabase.from("worker_worked_days").select("worked_date").eq("worker_id", worker.id)

  return (
    <>
      <section>
        <p className="text-sm text-muted-foreground">Bienvenido</p>
        <h1 className="text-2xl font-semibold">{worker.first_name} {worker.last_name}</h1>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <Card><CardContent className="flex items-center gap-3 p-4"><CalendarCheck className="size-6 text-emerald-600" /><div><p className="text-2xl font-semibold">{days?.length ?? 0}</p><p className="text-xs text-muted-foreground">Días trabajados</p></div></CardContent></Card>
        <Card><CardContent className="flex items-center gap-3 p-4"><History className="size-6 text-primary" /><div><p className="text-2xl font-semibold">{routes.filter((route) => route.status === "completed").length}</p><p className="text-xs text-muted-foreground">Rutas completadas</p></div></CardContent></Card>
      </section>

      <Card>
        <CardHeader><CardTitle>Mis Rutas de Hoy</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {todayRoutes.length ? todayRoutes.map((route) => (
            <div key={route.id} className="rounded-xl border p-4">
              <div className="mb-3 flex items-start justify-between gap-2"><p className="text-lg font-semibold">Ruta #{route.number}</p><Badge variant="secondary">{statusLabels[route.status]}</Badge></div>
              <p className="mb-2 flex items-center gap-2 font-medium"><MapPin className="size-4 text-primary" />{route.origin} → {route.destination}</p>
              <p className="mb-4 flex items-center gap-2 text-sm text-muted-foreground"><Clock3 className="size-4" />{formatTime12(route.scheduled_time)}</p>
              <Button size="lg" className="w-full" render={<Link href={`/worker/routes/${route.id}`} />}>Ver Ruta <ChevronRight /></Button>
            </div>
          )) : <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">No tienes rutas asignadas para hoy.</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Próximas Rutas</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {upcoming.map((route) => (
            <Link key={route.id} href={`/worker/routes/${route.id}`} className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/50">
              <div><p className="font-medium">Ruta #{route.number}</p><p className="text-sm text-muted-foreground">{formatDateShort(route.route_date)} · {route.origin} → {route.destination}</p></div><ChevronRight className="size-4" />
            </Link>
          ))}
          {!upcoming.length && <p className="text-sm text-muted-foreground">No hay próximas rutas asignadas.</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Mi Historial</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {[...routes].filter((route) => route.route_date < today || route.status === "completed").reverse().slice(0, 10).map((route) => (
            <Link key={route.id} href={`/worker/routes/${route.id}`} className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/50">
              <div><p className="font-medium">Ruta #{route.number}</p><p className="text-sm text-muted-foreground">{formatDateShort(route.route_date)} · {statusLabels[route.status]}</p></div><ChevronRight className="size-4" />
            </Link>
          ))}
        </CardContent>
      </Card>
    </>
  )
}
