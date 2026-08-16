"use server"

import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"

export interface LoginState {
  error?: string
}

export async function login(_: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim()
  const password = String(formData.get("password") ?? "")
  if (!email || !password) return { error: "Ingresa tu email y contraseña." }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error || !data.user) return { error: "Credenciales incorrectas." }

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).single()
  redirect(profile?.role === "admin" ? "/dashboard" : "/worker")
}
