"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Search, Route as RouteIcon, Users, Truck, Building2 } from "lucide-react"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { useRouteUI } from "@/components/routes/route-ui-provider"
import { workerRoleLabels } from "@/lib/labels"
import { createClient } from "@/lib/supabase/client"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import type { WorkerRole } from "@/lib/types"

type SearchRoute = {
  id: string
  number: string
  origin: string
  destination: string
  status: "scheduled" | "in_progress" | "completed" | "cancelled" | "problem"
}

type SearchWorker = {
  id: string
  first_name: string
  last_name: string
  worker_type: WorkerRole
}

type SearchTruck = {
  id: string
  number: string
  make: string
  model: string
  plate: string
}

type SearchContractor = {
  id: string
  company: string
}

const routeStatusLabels: Record<SearchRoute["status"], string> = {
  scheduled: "Programada",
  in_progress: "En Curso",
  completed: "Completada",
  cancelled: "Cancelada",
  problem: "Con Problema",
}

export function GlobalSearch() {
  const [open, setOpen] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [loadError, setLoadError] = React.useState(false)
  const [routes, setRoutes] = React.useState<SearchRoute[]>([])
  const [workers, setWorkers] = React.useState<SearchWorker[]>([])
  const [trucks, setTrucks] = React.useState<SearchTruck[]>([])
  const [contractors, setContractors] = React.useState<SearchContractor[]>([])
  const router = useRouter()
  const { openRouteDrawer } = useRouteUI()

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    document.addEventListener("keydown", down)
    return () => document.removeEventListener("keydown", down)
  }, [])

  React.useEffect(() => {
    if (!open || !isSupabaseConfigured()) return
    let cancelled = false
    const supabase = createClient()
    setLoading(true)
    setLoadError(false)

    void Promise.all([
      supabase.from("routes").select("id, number, origin, destination, status").order("route_date", { ascending: false }),
      supabase.from("workers").select("id, first_name, last_name, worker_type").eq("active", true).order("first_name"),
      supabase.from("trucks").select("id, number, make, model, plate").eq("active", true).order("number"),
      supabase.from("contractors").select("id, company").eq("status", "active").order("company"),
    ]).then(([routeResult, workerResult, truckResult, contractorResult]) => {
      if (cancelled) return
      const results = [routeResult, workerResult, truckResult, contractorResult]
      setLoadError(results.some((result) => Boolean(result.error)))
      setRoutes((routeResult.data ?? []) as SearchRoute[])
      setWorkers((workerResult.data ?? []) as SearchWorker[])
      setTrucks((truckResult.data ?? []) as SearchTruck[])
      setContractors((contractorResult.data ?? []) as SearchContractor[])
      setLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [open])

  const go = (fn: () => void) => {
    setOpen(false)
    fn()
  }

  return (
    <>
      <Button
        variant="outline"
        onClick={() => setOpen(true)}
        className="h-9 w-full max-w-sm justify-between gap-2 px-3 font-normal text-muted-foreground"
      >
        <span className="flex items-center gap-2">
          <Search className="size-4" />
          Buscar rutas, trabajadores...
        </span>
        <Kbd className="hidden sm:inline-flex">⌘K</Kbd>
      </Button>

      <CommandDialog open={open} onOpenChange={setOpen} title="Búsqueda global" description="Buscar en el sistema">
        <CommandInput placeholder="Buscar rutas, trabajadores, camiones, contratistas..." />
        <CommandList>
          {loading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Cargando datos...</p>
          ) : (
            <>
              <CommandEmpty>{loadError ? "No se pudieron cargar todos los datos." : "Sin resultados."}</CommandEmpty>

              <CommandGroup heading="Rutas">
                {routes.map((route) => (
                  <CommandItem
                    key={route.id}
                    value={`ruta ${route.number} ${route.origin} ${route.destination}`}
                    onSelect={() => go(() => openRouteDrawer(route.id))}
                  >
                    <RouteIcon />
                    <span>
                      Ruta #{route.number} · {route.origin} → {route.destination}
                    </span>
                    <span className="ml-auto text-xs text-muted-foreground">{routeStatusLabels[route.status]}</span>
                  </CommandItem>
                ))}
              </CommandGroup>

              <CommandGroup heading="Trabajadores">
                {workers.map((worker) => {
                  const name = `${worker.first_name} ${worker.last_name}`.trim()
                  return (
                    <CommandItem
                      key={worker.id}
                      value={`trabajador ${name}`}
                      onSelect={() => go(() => router.push(`/workers/${worker.id}`))}
                    >
                      <Users />
                      <span>{name}</span>
                      <span className="ml-auto text-xs text-muted-foreground">{workerRoleLabels[worker.worker_type]}</span>
                    </CommandItem>
                  )
                })}
              </CommandGroup>

              <CommandGroup heading="Camiones">
                {trucks.map((truck) => (
                  <CommandItem
                    key={truck.id}
                    value={`camion ${truck.number} ${truck.make} ${truck.model} ${truck.plate}`}
                    onSelect={() => go(() => router.push(`/trucks#truck-${truck.id}`))}
                  >
                    <Truck />
                    <span>
                      Camión #{truck.number} · {truck.make} {truck.model}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>

              <CommandGroup heading="Contratistas">
                {contractors.map((contractor) => (
                  <CommandItem
                    key={contractor.id}
                    value={`contratista ${contractor.company}`}
                    onSelect={() => go(() => router.push(`/contractors#contractor-${contractor.id}`))}
                  >
                    <Building2 />
                    <span>{contractor.company}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </>
          )}
        </CommandList>
      </CommandDialog>
    </>
  )
}
