"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"

async function runAuthorizedRouteAction(
  functionName: "start_assigned_route" | "complete_assigned_route" | "report_assigned_route_problem",
  formData: FormData,
) {
  const routeId = String(formData.get("routeId") ?? "")
  if (!routeId) throw new Error("Ruta inválida.")
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error("No autenticado.")

  const args = functionName === "report_assigned_route_problem"
    ? { target_route_id: routeId, problem_notes: String(formData.get("notes") ?? "Problema reportado por el trabajador") }
    : { target_route_id: routeId }
  const { error } = await supabase.rpc(functionName, args)
  if (error) throw new Error(error.message)
  revalidatePath("/worker")
  revalidatePath(`/worker/routes/${routeId}`)
}

export async function startWorkerRoute(formData: FormData) {
  await runAuthorizedRouteAction("start_assigned_route", formData)
}

export async function completeWorkerRoute(formData: FormData) {
  await runAuthorizedRouteAction("complete_assigned_route", formData)
}

export async function reportWorkerRouteProblem(formData: FormData) {
  await runAuthorizedRouteAction("report_assigned_route_problem", formData)
}
