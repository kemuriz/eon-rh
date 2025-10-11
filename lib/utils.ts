import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatFileSize(bytes: number, decimals = 2): string {
  if (bytes === 0) return "0 Bytes"
  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ["Bytes", "KB", "MB", "GB", "TB", "PB", "EB", "ZB", "YB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i]
}

export function formatDate(dateString?: string | null, options?: Intl.DateTimeFormatOptions): string {
  if (!dateString) return "N/A"
  try {
    const defaultOptions: Intl.DateTimeFormatOptions = {
      year: "numeric",
      month: "short",
      day: "numeric",
    }
    return new Date(dateString).toLocaleDateString("es-ES", options || defaultOptions)
  } catch (e) {
    return "Fecha inválida"
  }
}

export function getAntiguedad(hireDate?: string | null): { years: number; months: number; text: string } {
  if (!hireDate) return { years: 0, months: 0, text: "N/A" }
  try {
    const start = new Date(hireDate)
    if (isNaN(start.getTime())) return { years: 0, months: 0, text: "Fecha Inválida" }
    const now = new Date()
    let years = now.getFullYear() - start.getFullYear()
    let months = now.getMonth() - start.getMonth()
    if (months < 0 || (months === 0 && now.getDate() < start.getDate())) {
      years--
      months += 12
    }
    return { years, months, text: `${years} años, ${months} meses` }
  } catch (e) {
    return { years: 0, months: 0, text: "Error calculando" }
  }
}

export function calculateAge(birthDate?: string | null): string {
  if (!birthDate) return "N/A"
  try {
    const birth = new Date(birthDate)
    if (isNaN(birth.getTime())) return "Fecha Inválida"
    const now = new Date()
    let age = now.getFullYear() - birth.getFullYear()
    const monthDiff = now.getMonth() - birth.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) {
      age--
    }
    return age >= 0 ? `${age} años` : "N/A"
  } catch (e) {
    return "Error calculando"
  }
}
