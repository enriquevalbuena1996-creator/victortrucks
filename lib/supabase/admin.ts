import "server-only"

import { createClient } from "@supabase/supabase-js"

export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim()
  if (!url || !secretKey) {
    throw new Error("Falta configurar SUPABASE_SECRET_KEY.")
  }
  return createClient(url, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}
