"use client"

import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Menu, Users, Settings, Building, ClipboardList, BarChart3 } from "lucide-react"
import Link from "next/link"
import Image from "next/image"

const mobileMenuItems = [
  { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
  { href: "/empleados", label: "Empleados", icon: Users },
  { href: "/catalogos", label: "Catálogos", icon: Building },
  { href: "/reportes", label: "Reportes", icon: ClipboardList },
  { href: "/configuracion", label: "Configuración", icon: Settings },
]

export default function Header() {
  return (
    <header className="flex h-16 lg:h-[68px] items-center gap-4 border-b bg-background px-6 sticky top-0 z-30">
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline" size="icon" className="lg:hidden shrink-0">
            <Menu className="h-5 w-5" />
            <span className="sr-only">Abrir/cerrar menú de navegación</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="p-0 flex flex-col">
          <div className="flex h-[68px] items-center border-b px-6">
            <Link href="/dashboard" className="flex items-center gap-3 font-semibold">
              <Image
                src="/logo-alcisa.png"
                alt="ALCISA Logo"
                width={40}
                height={40}
                className="h-10 w-10 object-contain"
              />
              <span className="text-lg">SISTEMA RRHH</span>
            </Link>
          </div>
          <nav className="grid gap-2 text-lg font-medium p-4">
            {mobileMenuItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="flex items-center gap-4 px-2.5 text-muted-foreground hover:text-foreground"
              >
                <item.icon className="h-5 w-5" />
                {item.label}
              </Link>
            ))}
          </nav>
        </SheetContent>
      </Sheet>
      {/* Logo and Title for Desktop View */}
      <div className="hidden lg:flex items-center gap-3">
        <Link href="/dashboard" className="flex items-center gap-3">
          <Image src="/logo.png" alt="Eon RH logo" width={80} height={80} className="h-11 w-11 object-contain" />
          <span className="font-semibold text-xl">Sistema RRHH</span>
        </Link>
      </div>
    </header>
  )
}
