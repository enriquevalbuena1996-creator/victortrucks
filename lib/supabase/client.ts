"use client"

import { createBrowserClient } from "@supabase/ssr"
import { getSupabasePublicConfig } from "./config"

export function createClient() {
  const { url, publishableKey } = getSupabasePublicConfig()
  if (!url || !publishableKey) throw new Error("Supabase no está configurado.")
  return createBrowserClient(url, publishableKey)
}
