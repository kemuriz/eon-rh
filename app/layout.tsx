import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { Toaster } from "@/components/ui/toaster"
import { AuthProvider } from "@/contexts/auth-context" // Import AuthProvider
import ProtectedLayout from "@/components/protected-layout" // Import ProtectedLayout

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Eon RH",
  description: "Sistema para la gestión de recursos humanos.",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className={`${inter.className} flex flex-col min-h-screen`}>
        <AuthProvider>
          {" "}
          {/* AuthProvider wraps everything that needs auth context */}
          <ProtectedLayout>
            {" "}
            {/* ProtectedLayout consumes auth context and renders children */}
            {children}
          </ProtectedLayout>
        </AuthProvider>
        <Toaster />
      </body>
    </html>
  )
}
