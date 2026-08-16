import Image from "next/image"
import { cn } from "@/lib/utils"

const logoSrc = "/WhatsApp_Image_2026-08-16_at_1.35.50_PM-removebg-preview.png"

export function BrandLogo({ className, priority = false }: { className?: string; priority?: boolean }) {
  return (
    <Image
      src={logoSrc}
      alt="Logo de la compañía"
      width={640}
      height={390}
      priority={priority}
      className={cn("h-auto object-contain", className)}
    />
  )
}
