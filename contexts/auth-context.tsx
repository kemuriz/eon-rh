"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"

// Credenciales hardcodeadas para autenticación local
const LOCAL_USERNAME = "admin"
const LOCAL_PASSWORD = "password123" // Cambia esto por una contraseña más segura

interface AuthContextType {
  isAuthenticated: boolean
  login: (username: string, password: string) => Promise<boolean>
  logout: () => void
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true) // Start with loading true
  const router = useRouter()

  useEffect(() => {
    // Recuperar estado de autenticación del sessionStoragee
    try {
      const storedAuth = sessionStorage.getItem("isAuthenticated")
      if (storedAuth === "true") {
        setIsAuthenticated(true)
      }
    } catch (e) {
      console.warn("Could not access sessionStorage for authentication state.", e)
    }
    setIsLoading(false) // Termina la carga iniccial
  }, [])

  const login = useCallback(async (username: string, password: string): Promise<boolean> => {
    setIsLoading(true)
    // Simular retardo de red
    await new Promise((resolve) => setTimeout(resolve, 500))

    if (username === LOCAL_USERNAME && password === LOCAL_PASSWORD) {
      setIsAuthenticated(true)
      try {
        sessionStorage.setItem("isAuthenticated", "true")
      } catch (e) {
        console.warn("Could not set sessionStorage for authentication state.", e)
      }
      setIsLoading(false)
      return true
    }
    setIsAuthenticated(false)
    setIsLoading(false)
    return false
  }, [])

  const logout = useCallback(() => {
    setIsAuthenticated(false)
    try {
      sessionStorage.removeItem("isAuthenticated")
    } catch (e) {
      console.warn("Could not remove sessionStorage for authentication state.", e)
    }
    router.push("/login")
  }, [router])

  return <AuthContext.Provider value={{ isAuthenticated, login, logout, isLoading }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
