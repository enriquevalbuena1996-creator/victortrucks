import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import { isSupabaseConfigured } from "./config"

const adminPaths = ["/dashboard", "/dispatch", "/routes", "/workers", "/trucks", "/contractors", "/reports", "/settings"]

export async function updateSession(request: NextRequest) {
  if (!isSupabaseConfigured()) return NextResponse.next({ request })

  let response = NextResponse.next({ request })
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        },
      },
    },
  )

  const { data: { user } } = await supabase.auth.getUser()
  const pathname = request.nextUrl.pathname
  const protectedPath = pathname.startsWith("/worker") || adminPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`))

  if (!user && protectedPath) {
    const url = request.nextUrl.clone()
    url.pathname = "/login"
    url.searchParams.set("next", pathname)
    return NextResponse.redirect(url)
  }

  if (user && protectedPath) {
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    const isAdminPath = adminPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`))
    if (profile?.role === "worker" && isAdminPath) {
      return NextResponse.redirect(new URL("/worker", request.url))
    }
    if (profile?.role === "admin" && pathname.startsWith("/worker")) {
      return NextResponse.redirect(new URL("/dashboard", request.url))
    }
  }

  return response
}
