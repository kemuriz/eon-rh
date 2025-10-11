"use client"

import type React from "react"
import { useEffect } from "react"
import { useAuth } from "@/contexts/auth-context"
import { useRouter, usePathname } from "next/navigation"
import Header from "@/components/header"
import Sidebar from "@/components/sidebar"
import Footer from "@/components/footer"
import { Loader2 } from "lucide-react"

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (!isLoading && !isAuthenticated && pathname !== "/login") {
      router.push("/login")
    }
  }, [isAuthenticated, isLoading, router, pathname])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="ml-4 text-lg">Cargando autenticación...</p>
      </div>
    )
  }

  // If on the login page, just render the children (which is the LoginPage component)
  if (pathname === "/login") {
    return <>{children}</>
  }

  // If authenticated and not on the login page, render the main app layout
  if (isAuthenticated) {
    return (
      <>
        <Header />
        <div className="flex flex-1">
          <Sidebar />
          <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-auto bg-muted/40">{children}</main>
        </div>
        <Footer />
      </>
    )
  }

  // If not authenticated, not loading, and not on login page (should be redirected by useEffect, but as a fallback)
  return null
}
