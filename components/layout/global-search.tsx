"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Search, Route as RouteIcon, Users, Truck, Building2 } from "lucide-react"
import {
  CommandDialog,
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

function normalizeSearchValue(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
}

export function GlobalSearch() {
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const [loading, setLoading] = React.useState(false)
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
        setOpen((current) => {
          if (current) setQuery("")
          return !current
        })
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

    void Promise.all([
      supabase.from("routes").select("id, number, origin, destination, status").order("route_date", { ascending: false }),
      supabase.from("workers").select("id, first_name, last_name, worker_type").eq("active", true).order("first_name"),
      supabase.from("trucks").select("id, number, make, model, plate").eq("active", true).order("number"),
      supabase.from("contractors").select("id, company").eq("status", "active").order("company"),
    ]).then(([routeResult, workerResult, truckResult, contractorResult]) => {
      if (cancelled) return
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
    setQuery("")
    fn()
  }

  const normalizedQuery = normalizeSearchValue(query.trim())
  const canSearch = normalizedQuery.length >= 2
  const matches = (value: string) => normalizeSearchValue(value).includes(normalizedQuery)
  const filteredRoutes = canSearch
    ? routes.filter((route) => matches(`${route.number} ${route.origin} ${route.destination}`))
    : []
  const filteredWorkers = canSearch
    ? workers.filter((worker) => {
      const name = `${worker.first_name} ${worker.last_name}`
      return matches(`${name} ${workerRoleLabels[worker.worker_type]}`)
    })
    : []
  const filteredTrucks = canSearch
    ? trucks.filter((truck) => matches(`${truck.number} ${truck.make} ${truck.model} ${truck.plate}`))
    : []
  const filteredContractors = canSearch
    ? contractors.filter((contractor) => matches(contractor.company))
    : []
  const hasResults = Boolean(
    filteredRoutes.length
    || filteredWorkers.length
    || filteredTrucks.length
    || filteredContractors.length,
  )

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

      <CommandDialog
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen)
          if (!nextOpen) setQuery("")
        }}
        title="Búsqueda global"
        description="Buscar en el sistema"
      >
        <CommandInput
          value={query}
          onValueChange={setQuery}
          placeholder="Buscar rutas, trabajadores, camiones, contratistas..."
        />
        <CommandList>
          {!canSearch ? (
            <p className="px-6 py-8 text-center text-sm text-muted-foreground">
              Escribe para buscar rutas, trabajadores, camiones o contratistas.
            </p>
          ) : loading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Cargando datos...</p>
          ) : !hasResults ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No se encontraron resultados.</p>
          ) : (
            <>
              {filteredRoutes.length > 0 && <CommandGroup heading="Rutas">
                {filteredRoutes.map((route) => (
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
              </CommandGroup>}

              {filteredWorkers.length > 0 && <CommandGroup heading="Trabajadores">
                {filteredWorkers.map((worker) => {
                  const name = `${worker.first_name} ${worker.last_name}`.trim()
                  return (
                    <CommandItem
                      key={worker.id}
                      value={`trabajador ${name} ${workerRoleLabels[worker.worker_type]}`}
                      onSelect={() => go(() => router.push(`/workers/${worker.id}`))}
                    >
                      <Users />
                      <span>{name}</span>
                      <span className="ml-auto text-xs text-muted-foreground">{workerRoleLabels[worker.worker_type]}</span>
                    </CommandItem>
                  )
                })}
              </CommandGroup>}

              {filteredTrucks.length > 0 && <CommandGroup heading="Camiones">
                {filteredTrucks.map((truck) => (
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
              </CommandGroup>}

              {filteredContractors.length > 0 && <CommandGroup heading="Contratistas">
                {filteredContractors.map((contractor) => (
                  <CommandItem
                    key={contractor.id}
                    value={`contratista ${contractor.company}`}
                    onSelect={() => go(() => router.push(`/contractors#contractor-${contractor.id}`))}
                  >
                    <Building2 />
                    <span>{contractor.company}</span>
                  </CommandItem>
                ))}
              </CommandGroup>}
            </>
          )}
        </CommandList>
      </CommandDialog>
    </>
  )
}
