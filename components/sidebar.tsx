"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Users, Settings, Building, ClipboardList, BarChart3 } from "lucide-react"

const menuItems = [
  { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
  { href: "/empleados", label: "Empleados", icon: Users },
  { href: "/catalogos", label: "Catálogos", icon: Building },
  { href: "/reportes", label: "Reportes", icon: ClipboardList },
  { href: "/configuracion", label: "Configuración", icon: Settings },
]

export default function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="hidden lg:block w-64 border-r bg-background p-4 sticky top-[68px] h-[calc(100vh-68px)]">
      <div className="flex flex-col h-full">
        <nav className="flex flex-col gap-2">
          {menuItems.map((item) => (
            <Button
              key={item.label}
              variant={pathname === item.href ? "secondary" : "ghost"}
              className="w-full justify-start"
              asChild
            >
              <Link href={item.href}>
                <item.icon className="mr-2 h-4 w-4" />
                {item.label}
              </Link>
            </Button>
          ))}
        </nav>
      </div>
    </aside>
  )
}
