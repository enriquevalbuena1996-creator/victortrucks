"use client"

import { Bell, Building2, CalendarClock, Save, Settings, ShieldCheck } from "lucide-react"
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"

function SettingToggle({ label, description, defaultChecked = false }: { label: string; description: string; defaultChecked?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
      <div><p className="font-medium">{label}</p><p className="text-sm text-muted-foreground">{description}</p></div>
      <Switch defaultChecked={defaultChecked} aria-label={label} />
    </div>
  )
}

export default function SettingsPage() {
  return (
    <>
      <PageHeader
        title="Configuración"
        description="Personaliza RutaFlota. Los cambios permanecerán locales hasta conectar el backend."
        actions={<Button disabled><Save /> Guardar Cambios</Button>}
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Building2 className="size-4" /> Información de la Empresa</CardTitle><CardDescription>Datos que aparecerán en reportes y comunicaciones.</CardDescription></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5"><Label>Nombre de la empresa</Label><Input placeholder="Pendiente de configurar" /></label>
            <label className="space-y-1.5"><Label>Teléfono</Label><Input placeholder="Pendiente de configurar" /></label>
            <label className="space-y-1.5 sm:col-span-2"><Label>Email de operaciones</Label><Input type="email" placeholder="Pendiente de configurar" /></label>
            <label className="space-y-1.5 sm:col-span-2"><Label>Dirección</Label><Textarea placeholder="Pendiente de configurar" /></label>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><CalendarClock className="size-4" /> Preferencias de Despacho</CardTitle><CardDescription>Reglas predeterminadas para la planificación semanal.</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            <SettingToggle label="Asignación automática de camión" description="Sugerir el camión habitual del conductor." defaultChecked />
            <SettingToggle label="Alertas por rutas sin asignar" description="Destacar rutas próximas sin conductor." defaultChecked />
            <SettingToggle label="Confirmación al mover rutas" description="Solicitar confirmación después de arrastrar una ruta." />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Bell className="size-4" /> Notificaciones</CardTitle><CardDescription>Elige qué eventos generan avisos para despacho.</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            <SettingToggle label="Ruta completada" description="Avisar cuando un trabajador completa una ruta." defaultChecked />
            <SettingToggle label="Problemas y retrasos" description="Avisos prioritarios por incidentes operativos." defaultChecked />
            <SettingToggle label="Estado de camiones" description="Avisar sobre mantenimiento o fuera de servicio." defaultChecked />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><ShieldCheck className="size-4" /> Usuarios y Permisos</CardTitle><CardDescription>La administración de acceso estará disponible al implementar autenticación.</CardDescription></CardHeader>
          <CardContent>
            <div className="rounded-lg border border-dashed p-6 text-center">
              <ShieldCheck className="mx-auto mb-3 size-8 text-muted-foreground" />
              <p className="font-medium">Administración de usuarios próximamente</p>
              <p className="mt-1 text-sm text-muted-foreground">Aquí podrás gestionar despachadores, administradores y permisos.</p>
            </div>
          </CardContent>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader><CardTitle className="flex items-center gap-2"><Settings className="size-4" /> Configuración General</CardTitle><CardDescription>Preferencias regionales y de visualización.</CardDescription></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <label className="space-y-1.5"><Label>Zona horaria</Label><Input placeholder="Pendiente de configurar" /></label>
            <label className="space-y-1.5"><Label>Moneda</Label><Input placeholder="Pendiente de configurar" /></label>
            <label className="space-y-1.5"><Label>Semana laboral</Label><Input defaultValue="Lunes a sábado" /></label>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
