import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, CalendarDays, CheckCircle2, Clock3, MapPin, Play, TriangleAlert, Truck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import { createClient } from "@/lib/supabase/server"
import { formatDateLong, formatTime12 } from "@/lib/format"
import { completeWorkerRoute, reportWorkerRouteProblem, startWorkerRoute } from "../actions"

export default async function WorkerRoutePage({ params }: { params: Promise<{ id: string }> }) {
  if (!isSupabaseConfigured()) notFound()
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) notFound()
  const { data: worker } = await supabase
    .from("workers")
    .select("id")
    .eq("user_id", user.id)
    .single()
  if (!worker) notFound()
  const { data: assignment } = await supabase
    .from("route_assignments")
    .select("route_id")
    .eq("route_id", id)
    .eq("worker_id", worker.id)
    .maybeSingle()
  if (!assignment) notFound()
  const { data: route } = await supabase.from("routes").select("*").eq("id", id).single()
  if (!route) notFound()
  const { data: truck } = route.truck_id
    ? await supabase.from("trucks").select("number, make, model, plate").eq("id", route.truck_id).single()
    : { data: null }

  return (
    <>
      <Button variant="ghost" render={<Link href="/worker" />}><ArrowLeft /> Mis rutas</Button>
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div><p className="text-sm text-muted-foreground">Ruta</p><CardTitle className="text-2xl">#{route.number}</CardTitle></div>
            <Badge variant="secondary">{route.status === "scheduled" ? "Programada" : route.status === "in_progress" ? "En Curso" : route.status === "completed" ? "Completada" : route.status === "problem" ? "Con Problema" : "Cancelada"}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex gap-3"><CalendarDays className="mt-0.5 size-5 text-primary" /><div><p className="text-xs text-muted-foreground">Fecha</p><p className="font-medium">{formatDateLong(route.route_date)}</p></div></div>
            <div className="flex gap-3"><Clock3 className="mt-0.5 size-5 text-primary" /><div><p className="text-xs text-muted-foreground">Hora</p><p className="font-medium">{formatTime12(route.scheduled_time)}</p></div></div>
            <div className="flex gap-3"><MapPin className="mt-0.5 size-5 text-primary" /><div><p className="text-xs text-muted-foreground">Lugar de Recolección</p><p className="font-medium">{route.origin}</p></div></div>
            <div className="flex gap-3"><MapPin className="mt-0.5 size-5 text-primary" /><div><p className="text-xs text-muted-foreground">Lugar de Entrega</p><p className="font-medium">{route.destination}</p></div></div>
            {truck && (
              <div className="flex gap-3">
                <Truck className="mt-0.5 size-5 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground">Camión</p>
                  <p className="font-medium">#{truck.number} · {truck.make} {truck.model}</p>
                  <p className="text-xs text-muted-foreground">Placa {truck.plate}</p>
                </div>
              </div>
            )}
          </div>
          {route.full_address && <div><p className="text-xs text-muted-foreground">Dirección completa</p><p>{route.full_address}</p></div>}
          {route.notes && <div className="rounded-lg bg-muted p-3"><p className="mb-1 text-xs font-medium text-muted-foreground">Notas</p><p className="whitespace-pre-wrap">{route.notes}</p></div>}
        </CardContent>
      </Card>

      {route.status === "scheduled" && (
        <form action={startWorkerRoute}>
          <input type="hidden" name="routeId" value={route.id} />
          <Button type="submit" size="lg" className="h-14 w-full text-base"><Play /> Iniciar Ruta</Button>
        </form>
      )}
      {route.status === "in_progress" && (
        <form action={completeWorkerRoute}>
          <input type="hidden" name="routeId" value={route.id} />
          <Button type="submit" size="lg" className="h-14 w-full bg-emerald-600 text-base hover:bg-emerald-700"><CheckCircle2 /> Completar Ruta</Button>
        </form>
      )}
      {(route.status === "scheduled" || route.status === "in_progress") && (
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><TriangleAlert className="size-4 text-amber-600" /> Reportar Problema</CardTitle></CardHeader>
          <CardContent>
            <form action={reportWorkerRouteProblem} className="space-y-3">
              <input type="hidden" name="routeId" value={route.id} />
              <Textarea name="notes" placeholder="Describe brevemente el problema..." required />
              <Button type="submit" variant="outline" size="lg" className="w-full">Reportar Problema</Button>
            </form>
          </CardContent>
        </Card>
      )}
    </>
  )
}
