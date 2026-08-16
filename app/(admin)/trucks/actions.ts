"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import type { Truck, TruckStatus } from "@/lib/types"

export interface TruckActionState {
  ok: boolean
  error?: string
  truck?: Truck
}

async function requireAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error("No autenticado")
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
  if (profile?.role !== "admin") throw new Error("No autorizado")
  return supabase
}

function parseTruck(formData: FormData) {
  const yearRaw = String(formData.get("year") ?? "")
  const mileageRaw = String(formData.get("mileage") ?? "")
  const year = Number(yearRaw)
  const mileage = Number(mileageRaw)
  const status = String(formData.get("status") ?? "available") as TruckStatus
  const assignedWorkerValue = String(formData.get("assignedWorkerId") ?? "").trim()
  const validStatuses: TruckStatus[] = ["available", "assigned", "in_use", "maintenance", "out_of_service"]
  const values = {
    number: String(formData.get("number") ?? "").trim(),
    make: String(formData.get("make") ?? "").trim(),
    model: String(formData.get("model") ?? "").trim(),
    year,
    plate: String(formData.get("plate") ?? "").trim().toUpperCase(),
    vin: String(formData.get("vin") ?? "").trim().toUpperCase(),
    mileage,
    status,
    assignedWorkerId: assignedWorkerValue && assignedWorkerValue !== "none" ? assignedWorkerValue : null,
    notes: String(formData.get("notes") ?? "").trim(),
  }
  if (!values.number || !values.make || !values.model || !values.plate || !yearRaw || !mileageRaw) {
    throw new Error("Completa el número, marca, modelo, año y placa.")
  }
  const maxYear = new Date().getFullYear() + 1
  if (!Number.isInteger(year) || year < 1900 || year > maxYear) {
    throw new Error(`El año debe estar entre 1900 y ${maxYear}.`)
  }
  if (!Number.isFinite(mileage) || mileage < 0) throw new Error("El millaje debe ser un número no negativo.")
  if (!validStatuses.includes(status)) throw new Error("Estado de camión inválido.")
  return values
}

function friendlyDatabaseError(message: string) {
  if (message.includes("trucks_number_unique_active")) return "Ya existe un camión activo con ese número interno."
  if (message.includes("trucks_plate_unique_active")) return "Ya existe un camión activo con esa placa."
  if (message.includes("trucks_vin_unique")) return "Ya existe un camión con ese VIN."
  return message
}

async function validateAssignedWorker(
  supabase: Awaited<ReturnType<typeof requireAdmin>>,
  workerId: string | null,
) {
  if (!workerId) return
  const { count } = await supabase
    .from("workers")
    .select("id", { count: "exact", head: true })
    .eq("id", workerId)
    .eq("active", true)
  if (!count) throw new Error("El trabajador seleccionado no está disponible.")
}

export async function createTruckRecord(_: TruckActionState, formData: FormData): Promise<TruckActionState> {
  try {
    const supabase = await requireAdmin()
    const values = parseTruck(formData)
    await validateAssignedWorker(supabase, values.assignedWorkerId)
    const { data, error } = await supabase.from("trucks").insert({
      number: values.number,
      make: values.make,
      model: values.model,
      year: values.year,
      plate: values.plate,
      vin: values.vin || null,
      mileage: values.mileage,
      status: values.status,
      assigned_worker_id: values.assignedWorkerId,
      notes: values.notes || null,
    }).select("*").single()
    if (error || !data) return { ok: false, error: friendlyDatabaseError(error?.message ?? "No se pudo crear el camión.") }
    revalidatePath("/trucks")
    return {
      ok: true,
      truck: {
        id: data.id,
        number: data.number,
        make: data.make,
        model: data.model,
        year: data.year,
        plate: data.plate,
        vin: data.vin ?? undefined,
        mileage: Number(data.mileage),
        status: data.status,
        assignedWorkerId: data.assigned_worker_id,
        notes: data.notes ?? undefined,
        active: data.active,
      },
    }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Error inesperado." }
  }
}

export async function updateTruckRecord(formData: FormData): Promise<TruckActionState> {
  try {
    const supabase = await requireAdmin()
    const id = String(formData.get("id") ?? "")
    if (!id) return { ok: false, error: "Camión inválido." }
    const values = parseTruck(formData)
    await validateAssignedWorker(supabase, values.assignedWorkerId)

    if (values.status === "maintenance" || values.status === "out_of_service") {
      const { count } = await supabase
        .from("routes")
        .select("id", { count: "exact", head: true })
        .eq("truck_id", id)
        .in("status", ["scheduled", "in_progress"])
      if (count) return { ok: false, error: "No puedes cambiar este estado mientras el camión tenga rutas activas." }
    }

    const { data, error } = await supabase.from("trucks").update({
      number: values.number,
      make: values.make,
      model: values.model,
      year: values.year,
      plate: values.plate,
      vin: values.vin || null,
      mileage: values.mileage,
      status: values.status,
      assigned_worker_id: values.assignedWorkerId,
      notes: values.notes || null,
      updated_at: new Date().toISOString(),
    }).eq("id", id).select("*").single()
    if (error || !data) return { ok: false, error: friendlyDatabaseError(error?.message ?? "No se pudo actualizar el camión.") }
    revalidatePath("/trucks")
    return { ok: true }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Error inesperado." }
  }
}

export async function deactivateTruckRecord(id: string): Promise<TruckActionState> {
  try {
    const supabase = await requireAdmin()
    const { count } = await supabase
      .from("routes")
      .select("id", { count: "exact", head: true })
      .eq("truck_id", id)
      .in("status", ["scheduled", "in_progress"])
    if (count) return { ok: false, error: "No puedes desactivar un camión con rutas activas." }

    const { error } = await supabase.from("trucks").update({
      active: false,
      status: "inactive",
      assigned_worker_id: null,
      updated_at: new Date().toISOString(),
    }).eq("id", id)
    if (error) return { ok: false, error: error.message }
    revalidatePath("/trucks")
    return { ok: true }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Error inesperado." }
  }
}
