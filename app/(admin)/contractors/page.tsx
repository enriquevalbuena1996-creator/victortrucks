"use client"

import { Building2 } from "lucide-react"
import { PageHeader } from "@/components/shared/page-header"
import { KpiCard } from "@/components/shared/kpi-card"
import { ContractorStatusBadge } from "@/components/shared/status-badge"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useData } from "@/lib/store"
import { getContractorStats } from "@/lib/selectors"
import { formatCurrency, formatPhone } from "@/lib/format"

export default function ContractorsPage() {
  const { contractors, routes } = useData()
  const active = contractors.filter((contractor) => contractor.status === "active").length
  const monthlyRevenue = contractors.reduce(
    (sum, contractor) => sum + getContractorStats(routes, contractor.id).revenueMonth,
    0,
  )

  return (
    <>
      <PageHeader title="Contratistas" description="Clientes, actividad de rutas e ingresos mensuales." />
      <section className="grid gap-4 sm:grid-cols-3">
        <KpiCard label="Total Contratistas" value={contractors.length} icon={Building2} />
        <KpiCard label="Contratistas Activos" value={active} icon={Building2} accent="success" />
        <KpiCard label="Ingresos Este Mes" value={formatCurrency(monthlyRevenue)} icon={Building2} accent="info" />
      </section>
      <Card>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Empresa</TableHead><TableHead>Contacto</TableHead><TableHead>Teléfono</TableHead>
                <TableHead>Email</TableHead><TableHead>Rutas Activas</TableHead><TableHead>Rutas Este Mes</TableHead>
                <TableHead>Ingresos Este Mes</TableHead><TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {contractors.map((contractor) => {
                const stats = getContractorStats(routes, contractor.id)
                return (
                  <TableRow key={contractor.id}>
                    <TableCell className="font-medium">{contractor.company}</TableCell>
                    <TableCell>{contractor.contactName}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatPhone(contractor.phone)}</TableCell>
                    <TableCell>{contractor.email}</TableCell>
                    <TableCell className="text-center tabular-nums">{stats.activeRoutes}</TableCell>
                    <TableCell className="text-center tabular-nums">{stats.routesMonth}</TableCell>
                    <TableCell className="font-medium tabular-nums">{formatCurrency(stats.revenueMonth)}</TableCell>
                    <TableCell><ContractorStatusBadge status={contractor.status} /></TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  )
}
