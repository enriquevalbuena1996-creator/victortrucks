import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import { getSupabasePublicConfig } from "./config"

const adminPaths = ["/dashboard", "/dispatch", "/routes", "/workers", "/trucks", "/contractors", "/reports", "/settings"]

function matchesPath(pathname: string, path: string) {
  return pathname === path || pathname.startsWith(`${path}/`)
}

function redirectWithCookies(url: URL, response: NextResponse) {
  const redirectResponse = NextResponse.redirect(url)
  response.cookies.getAll().forEach((cookie) => redirectResponse.cookies.set(cookie))
  return redirectResponse
}

export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  const isWorkerPath = matchesPath(pathname, "/worker")
  const isAdminPath = adminPaths.some((path) => matchesPath(pathname, path))
  const protectedPath = isWorkerPath || isAdminPath
  const { url: supabaseUrl, publishableKey } = getSupabasePublicConfig()

  if (!supabaseUrl || !publishableKey) {
    if (!protectedPath) return NextResponse.next({ request })
    const url = request.nextUrl.clone()
    url.pathname = "/login"
    url.searchParams.set("error", "configuration")
    return NextResponse.redirect(url)
  }

  let response = NextResponse.next({ request })
  const supabase = createServerClient(
    supabaseUrl,
    publishableKey,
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

  if (!user && protectedPath) {
    const url = request.nextUrl.clone()
    url.pathname = "/login"
    url.searchParams.set("next", pathname)
    return redirectWithCookies(url, response)
  }

  if (user && (protectedPath || pathname === "/login")) {
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()

    if (profile?.role !== "admin" && profile?.role !== "worker") {
      await supabase.auth.signOut()
      const url = new URL("/login", request.url)
      url.searchParams.set("error", "profile")
      return redirectWithCookies(url, response)
    }
    if (profile.role === "worker") {
      const { data: worker } = await supabase
        .from("workers")
        .select("id")
        .eq("user_id", user.id)
        .eq("active", true)
        .maybeSingle()
      if (!worker) {
        await supabase.auth.signOut()
        const url = new URL("/login", request.url)
        url.searchParams.set("error", "profile")
        return redirectWithCookies(url, response)
      }
    }
    if (pathname === "/login") {
      const destination = profile.role === "admin" ? "/dashboard" : "/worker"
      return redirectWithCookies(new URL(destination, request.url), response)
    }
    if (profile.role === "worker" && isAdminPath) {
      return redirectWithCookies(new URL("/worker", request.url), response)
    }
    if (profile.role === "admin" && isWorkerPath) {
      return redirectWithCookies(new URL("/dashboard", request.url), response)
    }
  }

  return response
}
