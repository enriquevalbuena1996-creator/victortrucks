"use client"

import * as React from "react"
import { Plus, Search } from "lucide-react"
import { PageHeader } from "@/components/shared/page-header"
import { RouteStatusBadge } from "@/components/shared/status-badge"
import { RouteActionsMenu } from "@/components/routes/route-actions-menu"
import { useRouteUI } from "@/components/routes/route-ui-provider"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useData, getContractorById, getTruckById, getWorkerById } from "@/lib/store"
import { formatDateShort, formatTime12 } from "@/lib/format"
import { routeStatusLabels, workerRoleLabels } from "@/lib/labels"
import { routeHasWorker } from "@/lib/selectors"
import type { RouteStatus } from "@/lib/types"

const statuses = Object.keys(routeStatusLabels) as RouteStatus[]

export default function RoutesPage() {
  const { routes, workers, trucks, contractors } = useData()
  const { openCreateRoute, openRouteDrawer } = useRouteUI()
  const [search, setSearch] = React.useState("")
  const [date, setDate] = React.useState("")
  const [contractorId, setContractorId] = React.useState("all")
  const [workerId, setWorkerId] = React.useState("all")
  const [status, setStatus] = React.useState("all")

  const filtered = routes.filter((route) => {
    const contractor = getContractorById(contractors, route.contractorId)
    const query = search.toLowerCase().trim()
    const matchesSearch = !query || [
      route.number,
      route.origin,
      route.destination,
      contractor?.company ?? "",
    ].some((value) => value.toLowerCase().includes(query))
    return matchesSearch
      && (!date || route.date === date)
      && (contractorId === "all" || route.contractorId === contractorId)
      && (workerId === "all" || routeHasWorker(route, workerId))
      && (status === "all" || route.status === status)
  })

  return (
    <>
      <PageHeader
        title="Rutas"
        description="Consulta, filtra y administra todas las rutas de RutaFlota."
        actions={<Button onClick={() => openCreateRoute()}><Plus /> Agregar Ruta</Button>}
      />

      <Card>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            <label className="relative md:col-span-2 xl:col-span-1">
              <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar ruta..."
                className="pl-9"
              />
            </label>
            <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} aria-label="Filtrar por fecha" />
            <Select value={contractorId} onValueChange={(value) => setContractorId(value ?? "all")}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los contratistas</SelectItem>
                {contractors.map((contractor) => <SelectItem key={contractor.id} value={contractor.id}>{contractor.company}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={workerId} onValueChange={(value) => setWorkerId(value ?? "all")}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los trabajadores</SelectItem>
                {workers.map((worker) => <SelectItem key={worker.id} value={worker.id}>{worker.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={status} onValueChange={(value) => setStatus(value ?? "all")}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los estados</SelectItem>
                {statuses.map((item) => <SelectItem key={item} value={item}>{routeStatusLabels[item]}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ruta #</TableHead><TableHead>Fecha</TableHead><TableHead>Contratista</TableHead>
                  <TableHead>Trabajadores asignados</TableHead><TableHead>Camión</TableHead>
                  <TableHead>Hora</TableHead><TableHead>Lugar de Recolección</TableHead><TableHead>Lugar de Entrega</TableHead>
                  <TableHead>Estado</TableHead><TableHead>Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((route) => {
                  const contractor = getContractorById(contractors, route.contractorId)
                  const assignedWorkerIds = route.workerIds?.length
                    ? route.workerIds
                    : [route.driverId, route.helperId].filter(Boolean) as string[]
                  const assignedWorkers = assignedWorkerIds
                    .map((id) => getWorkerById(workers, id))
                    .filter((worker): worker is NonNullable<typeof worker> => Boolean(worker))
                  const truck = getTruckById(trucks, route.truckId)
                  return (
                    <TableRow key={route.id} className="cursor-pointer" onClick={() => openRouteDrawer(route.id)}>
                      <TableCell className="font-medium">#{route.number}</TableCell>
                      <TableCell className="whitespace-nowrap">{formatDateShort(route.date)}</TableCell>
                      <TableCell>{contractor?.company ?? "—"}</TableCell>
                      <TableCell>
                        {assignedWorkers.length
                          ? assignedWorkers.map((worker) => (
                            <p key={worker.id} className="whitespace-nowrap">
                              {worker.name} <span className="text-xs text-muted-foreground">— {workerRoleLabels[worker.role]}</span>
                            </p>
                          ))
                          : "Sin asignar"}
                      </TableCell>
                      <TableCell>{truck ? `#${truck.number}` : "—"}</TableCell>
                      <TableCell className="whitespace-nowrap">{formatTime12(route.startTime)}</TableCell>
                      <TableCell>{route.origin}</TableCell>
                      <TableCell>{route.destination}</TableCell>
                      <TableCell><RouteStatusBadge status={route.status} /></TableCell>
                      <TableCell onClick={(event) => event.stopPropagation()}><RouteActionsMenu route={route} /></TableCell>
                    </TableRow>
                  )
                })}
                {!filtered.length && (
                  <TableRow>
                    <TableCell colSpan={10} className="h-24 text-center text-muted-foreground">
                      {routes.length ? "No se encontraron rutas con los filtros seleccionados." : "No hay rutas registradas."}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <p className="text-sm text-muted-foreground">{filtered.length} ruta{filtered.length === 1 ? "" : "s"}</p>
        </CardContent>
      </Card>
    </>
  )
}
