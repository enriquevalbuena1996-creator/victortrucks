import { redirect } from "next/navigation"
import { LoginForm } from "./login-form"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import { createClient } from "@/lib/supabase/server"

const loginErrors: Record<string, string> = {
  configuration: "La autenticación no está configurada. Contacta al administrador.",
  profile: "Tu cuenta no tiene un perfil autorizado.",
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const params = await searchParams

  if (isSupabaseConfigured()) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
      if (profile?.role === "admin") redirect("/dashboard")
      if (profile?.role === "worker") redirect("/worker")
    }
  }

  return <LoginForm initialError={params.error ? loginErrors[params.error] : undefined} />
}
