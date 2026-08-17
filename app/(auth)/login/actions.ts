"use server"

import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { isSupabaseConfigured } from "@/lib/supabase/config"

export interface LoginState {
  error?: string
}

export async function login(_: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim()
  const password = String(formData.get("password") ?? "")
  if (!email || !password) return { error: "Ingresa tu email y contraseña." }
  if (!isSupabaseConfigured()) return { error: "La autenticación no está configurada." }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error || !data.user) return { error: "Credenciales incorrectas." }

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).single()
  if (profile?.role === "admin") redirect("/dashboard")
  if (profile?.role === "worker") {
    const { data: worker } = await supabase
      .from("workers")
      .select("id")
      .eq("user_id", data.user.id)
      .eq("active", true)
      .maybeSingle()
    if (worker) redirect("/worker")
  }

  await supabase.auth.signOut()
  return { error: "Tu cuenta no tiene un perfil autorizado." }
}
