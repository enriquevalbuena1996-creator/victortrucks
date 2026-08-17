"use client"

import { useActionState } from "react"
import { login, type LoginState } from "./actions"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { BrandLogo } from "@/components/shared/brand-logo"

export function LoginForm({ initialError }: { initialError?: string }) {
  const initialState: LoginState = { error: initialError }
  const [state, formAction, pending] = useActionState(login, initialState)

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-white p-4">
      <div className="absolute inset-x-0 top-0 flex h-1.5" aria-hidden>
        <span className="w-1/2 bg-[#002868]" />
        <span className="w-1/2 bg-[#bf0a30]" />
      </div>
      <Card className="w-full max-w-md border-t-4 border-t-[#bf0a30] shadow-xl shadow-[#002868]/10">
        <CardHeader className="items-center text-center">
          <BrandLogo priority className="mb-2 w-48" />
          <CardTitle className="text-2xl">RutaFlota</CardTitle>
          <CardDescription>Inicia sesión para acceder a tus operaciones.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={formAction} className="space-y-4">
            {state.error && <Alert variant="destructive"><AlertDescription>{state.error}</AlertDescription></Alert>}
            <label className="block space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" autoComplete="email" required />
            </label>
            <label className="block space-y-1.5">
              <Label htmlFor="password">Contraseña</Label>
              <Input id="password" name="password" type="password" autoComplete="current-password" required />
            </label>
            <Button type="submit" size="lg" className="w-full" disabled={pending}>
              {pending ? "Ingresando..." : "Iniciar Sesión"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}
