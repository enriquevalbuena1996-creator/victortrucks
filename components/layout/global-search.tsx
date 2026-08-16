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
import { useData } from "@/lib/store"
import { useRouteUI } from "@/components/routes/route-ui-provider"
import { routeStatusLabels, workerRoleLabels } from "@/lib/labels"

export function GlobalSearch() {
  const [open, setOpen] = React.useState(false)
  const router = useRouter()
  const { routes, workers, trucks, contractors } = useData()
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
          <CommandEmpty>Sin resultados.</CommandEmpty>

          <CommandGroup heading="Rutas">
            {routes.slice(0, 6).map((r) => (
              <CommandItem
                key={r.id}
                value={`ruta ${r.number} ${r.origin} ${r.destination}`}
                onSelect={() => go(() => openRouteDrawer(r.id))}
              >
                <RouteIcon />
                <span>
                  Ruta #{r.number} · {r.origin} → {r.destination}
                </span>
                <span className="ml-auto text-xs text-muted-foreground">{routeStatusLabels[r.status]}</span>
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandGroup heading="Trabajadores">
            {workers.map((w) => (
              <CommandItem
                key={w.id}
                value={`trabajador ${w.name}`}
                onSelect={() => go(() => router.push(`/workers/${w.id}`))}
              >
                <Users />
                <span>{w.name}</span>
                <span className="ml-auto text-xs text-muted-foreground">{workerRoleLabels[w.role]}</span>
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandGroup heading="Camiones">
            {trucks.map((t) => (
              <CommandItem
                key={t.id}
                value={`camion ${t.number} ${t.make} ${t.model}`}
                onSelect={() => go(() => router.push(`/trucks/${t.id}`))}
              >
                <Truck />
                <span>
                  Camión #{t.number} · {t.make} {t.model}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandGroup heading="Contratistas">
            {contractors.map((c) => (
              <CommandItem
                key={c.id}
                value={`contratista ${c.company}`}
                onSelect={() => go(() => router.push(`/contractors/${c.id}`))}
              >
                <Building2 />
                <span>{c.company}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  )
}
