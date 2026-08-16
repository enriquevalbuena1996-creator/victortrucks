"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"

export interface WorkerActionState {
  ok: boolean
  error?: string
  worker?: {
    id: string
    userId: string
    name: string
    email: string
    phone: string
    role: "driver" | "helper" | "driver_helper"
  }
}

async function requireAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error("No autenticado")
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
  if (profile?.role !== "admin") throw new Error("No autorizado")
  return supabase
}

export async function createWorkerAccount(_: WorkerActionState, formData: FormData): Promise<WorkerActionState> {
  try {
    await requireAdmin()
    const firstName = String(formData.get("firstName") ?? "").trim()
    const lastName = String(formData.get("lastName") ?? "").trim()
    const email = String(formData.get("email") ?? "").trim().toLowerCase()
    const phone = String(formData.get("phone") ?? "").trim()
    const password = String(formData.get("password") ?? "")
    const role = String(formData.get("workerType") ?? "") as "driver" | "helper" | "driver_helper"
    if (!firstName || !lastName || !email || !phone || !["driver", "helper", "driver_helper"].includes(role)) {
      return { ok: false, error: "Completa todos los campos requeridos." }
    }
    if (password.length < 8) return { ok: false, error: "La contraseña debe tener al menos 8 caracteres." }

    const admin = createAdminClient()
    const { data: authData, error: authError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: `${firstName} ${lastName}` },
    })
    if (authError || !authData.user) return { ok: false, error: authError?.message ?? "No se pudo crear el usuario." }

    const { data: worker, error: workerError } = await admin.from("workers").insert({
      user_id: authData.user.id,
      first_name: firstName,
      last_name: lastName,
      email,
      phone,
      worker_type: role,
      status: "available",
      active: true,
    }).select("id").single()

    if (workerError || !worker) {
      await admin.auth.admin.deleteUser(authData.user.id)
      return { ok: false, error: workerError?.message ?? "No se pudo crear el trabajador." }
    }

    revalidatePath("/workers")
    return {
      ok: true,
      worker: { id: worker.id, userId: authData.user.id, name: `${firstName} ${lastName}`, email, phone, role },
    }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Error inesperado." }
  }
}

export async function setWorkerActive(workerId: string, active: boolean) {
  const supabase = await requireAdmin()
  const { error } = await supabase
    .from("workers")
    .update({ active, status: active ? "available" : "inactive" })
    .eq("id", workerId)
  if (error) throw new Error(error.message)
  revalidatePath("/workers")
  revalidatePath(`/workers/${workerId}`)
}

export async function updateWorkerRecord(formData: FormData): Promise<WorkerActionState> {
  try {
    const supabase = await requireAdmin()
    const id = String(formData.get("id") ?? "")
    const firstName = String(formData.get("firstName") ?? "").trim()
    const lastName = String(formData.get("lastName") ?? "").trim()
    const email = String(formData.get("email") ?? "").trim().toLowerCase()
    const phone = String(formData.get("phone") ?? "").trim()
    const role = String(formData.get("workerType") ?? "") as "driver" | "helper" | "driver_helper"
    if (!id || !firstName || !lastName || !email || !phone || !["driver", "helper", "driver_helper"].includes(role)) {
      return { ok: false, error: "Completa todos los campos requeridos." }
    }

    const { data: existing } = await supabase.from("workers").select("user_id").eq("id", id).single()
    const { error } = await supabase.from("workers").update({
      first_name: firstName,
      last_name: lastName,
      email,
      phone,
      worker_type: role,
    }).eq("id", id)
    if (error) return { ok: false, error: error.message }

    if (existing?.user_id) {
      const admin = createAdminClient()
      await admin.auth.admin.updateUserById(existing.user_id, {
        email,
        user_metadata: { display_name: `${firstName} ${lastName}` },
      })
      await admin.from("profiles").update({ display_name: `${firstName} ${lastName}` }).eq("id", existing.user_id)
    }

    revalidatePath("/workers")
    revalidatePath(`/workers/${id}`)
    return { ok: true }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Error inesperado." }
  }
}
