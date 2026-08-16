"use client"

import { Building2 } from "lucide-react"
import { PageHeader } from "@/components/shared/page-header"
import { KpiCard } from "@/components/shared/kpi-card"
import { ContractorStatusBadge } from "@/components/shared/status-badge"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useData } from "@/lib/store"
import { getContractorStats } from "@/lib/selectors"
import { formatPhone } from "@/lib/format"

export default function ContractorsPage() {
  const { contractors, routes } = useData()
  const active = contractors.filter((contractor) => contractor.status === "active").length

  return (
    <>
      <PageHeader title="Contratistas" description="Contratistas reales y actividad de rutas." />
      <section className="grid gap-4 sm:grid-cols-2">
        <KpiCard label="Total Contratistas" value={contractors.length} icon={Building2} />
        <KpiCard label="Contratistas Activos" value={active} icon={Building2} accent="success" />
      </section>
      <Card>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Empresa</TableHead><TableHead>Contacto</TableHead><TableHead>Teléfono</TableHead>
                <TableHead>Email</TableHead><TableHead>Rutas Activas</TableHead><TableHead>Rutas Este Mes</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {contractors.map((contractor) => {
                const stats = getContractorStats(routes, contractor.id)
                return (
                  <TableRow id={`contractor-${contractor.id}`} key={contractor.id} className="scroll-mt-24 target:bg-muted">
                    <TableCell className="font-medium">{contractor.company}</TableCell>
                    <TableCell>{contractor.contactName || "—"}</TableCell>
                    <TableCell className="whitespace-nowrap">{contractor.phone ? formatPhone(contractor.phone) : "—"}</TableCell>
                    <TableCell>{contractor.email || "—"}</TableCell>
                    <TableCell className="text-center tabular-nums">{stats.activeRoutes}</TableCell>
                    <TableCell className="text-center tabular-nums">{stats.routesMonth}</TableCell>
                    <TableCell><ContractorStatusBadge status={contractor.status} /></TableCell>
                  </TableRow>
                )
              })}
              {!contractors.length && (
                <TableRow><TableCell colSpan={7} className="h-24 text-center text-muted-foreground">No hay contratistas registrados.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  )
}
