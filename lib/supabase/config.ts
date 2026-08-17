export function getSupabasePublicConfig() {
  return {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "",
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? "",
  }
}

export function isSupabaseConfigured() {
  const { url, publishableKey } = getSupabasePublicConfig()
  return Boolean(url && publishableKey)
}
