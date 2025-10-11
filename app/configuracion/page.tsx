"use client"

import type React from "react"
import { useState } from "react" // Added useState for AlertDialog
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card"
import { Database, Download, Upload, AlertTriangle, Trash2 } from "lucide-react" // Added icons
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { useToast } from "@/components/ui/use-toast"
import { backupData, restoreData, clearAllData } from "@/lib/db" // Added clearAllData
import { useAuth } from "@/contexts/auth-context"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

export default function ConfiguracionPage() {
  const { toast } = useToast()
  const { isAuthenticated } = useAuth()
  const [isClearDataDialogOpen, setIsClearDataDialogOpen] = useState(false)

  const handleBackup = async () => {
    try {
      await backupData()
      toast({
        title: "Respaldo Exitoso",
        description: "El archivo JSON de respaldo se ha descargado.",
      })
    } catch (error) {
      console.error("Error during backup:", error)
      toast({
        title: "Error de Respaldo",
        description: `No se pudo completar el respaldo. ${error instanceof Error ? error.message : String(error)}`,
        variant: "destructive",
      })
    }
  }

  const handleRestore = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      try {
        await restoreData(file)
      } catch (error) {
        console.error("Error during restore from page:", error)
      }
    }
    event.target.value = ""
  }

  const handleConfirmClearData = async () => {
    try {
      await clearAllData()
      toast({
        title: "Datos Eliminados",
        description: "Todos los datos de la aplicación han sido eliminados. Por favor, recarga la página.",
      })
      setIsClearDataDialogOpen(false)
    } catch (error) {
      console.error("Error clearing data:", error)
      toast({
        title: "Error al Limpiar Datos",
        description: `No se pudieron eliminar los datos. ${error instanceof Error ? error.message : String(error)}`,
        variant: "destructive",
      })
      setIsClearDataDialogOpen(false)
    }
  }

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold tracking-tight">Configuración del Sistema</h1>

      {!isAuthenticated && (
        <Alert variant="destructive" className="mt-6">
          <AlertTriangle className="h-4 w-4" />
          <CardTitle className="font-semibold">Autenticación Requerida</CardTitle>
          <AlertDescription>
            Debes iniciar sesión para acceder a las funciones de configuración del sistema.
          </AlertDescription>
        </Alert>
      )}

      <Card className={!isAuthenticated ? "opacity-50 pointer-events-none" : ""}>
        <CardHeader>
          <CardTitle className="flex items-center gap-3 text-xl">
            <Database className="h-7 w-7 text-primary" />
            Gestión de Datos de la Aplicación
          </CardTitle>
          <CardDescription>
            Administra los datos de la aplicación, incluyendo copias de seguridad y restauración. Estas acciones afectan
            a toda la información almacenada.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 pt-2">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="flex flex-col space-y-2 p-4 border rounded-lg bg-background/70">
              <Label htmlFor="backup" className="text-base font-semibold flex items-center">
                <Download className="mr-2 h-5 w-5" />
                Respaldar Datos
              </Label>
              <p className="text-sm text-muted-foreground">
                Crea una copia de seguridad de todos los datos de la aplicación (empleados, catálogos, archivos) en un
                archivo JSON. Guarda este archivo en un lugar seguro.
              </p>
              <Button
                onClick={handleBackup}
                disabled={!isAuthenticated}
                className="mt-auto w-full sm:w-auto self-start"
              >
                Descargar Respaldo (.json)
              </Button>
            </div>

            <div className="flex flex-col space-y-2 p-4 border rounded-lg bg-background/70">
              <Label htmlFor="restoreFile" className="text-base font-semibold flex items-center">
                <Upload className="mr-2 h-5 w-5" />
                Restaurar Datos
              </Label>
              <p className="text-sm text-muted-foreground">
                Restaura los datos de la aplicación desde un archivo JSON de respaldo.
                <span className="font-semibold text-destructive">
                  Esta acción sobrescribirá todos los datos actuales.
                </span>
              </p>
              <Input
                id="restoreFile"
                type="file"
                accept=".json"
                onChange={handleRestore}
                className="mt-2 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
                disabled={!isAuthenticated}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className={`border-destructive ${!isAuthenticated ? "opacity-50 pointer-events-none" : ""}`}>
        <CardHeader>
          <CardTitle className="flex items-center gap-3 text-xl text-destructive">
            <AlertTriangle className="h-7 w-7" />
            Zona de Peligro
          </CardTitle>
          <CardDescription>
            Acciones en esta sección pueden resultar en la pérdida permanente de datos. Procede con precaución.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-2">
          <div className="flex flex-col space-y-2 p-4 border border-destructive/50 rounded-lg bg-destructive/5">
            <Label className="text-base font-semibold text-destructive flex items-center">
              <Trash2 className="mr-2 h-5 w-5" />
              Limpiar Todos los Datos de la Aplicación
            </Label>
            <p className="text-sm text-muted-foreground">
              Esta acción eliminará permanentemente todos los datos de empleados, catálogos y archivos adjuntos
              almacenados en la aplicación en este navegador.
              <span className="font-bold"> No se podrá deshacer.</span>
            </p>
            <Button
              variant="destructive"
              onClick={() => setIsClearDataDialogOpen(true)}
              disabled={!isAuthenticated}
              className="mt-auto w-full sm:w-auto self-start"
            >
              Limpiar Todos los Datos
            </Button>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={isClearDataDialogOpen} onOpenChange={setIsClearDataDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center">
              <AlertTriangle className="h-6 w-6 mr-2 text-destructive" />
              ¿Estás absolutamente seguro?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción es irreversible y eliminará <span className="font-bold">todos los datos</span> de la
              aplicación almacenados en este navegador, incluyendo empleados, catálogos y archivos.
              <br />
              <strong className="text-destructive">No podrás recuperar esta información.</strong>
              <br />
              Se recomienda realizar un respaldo antes de continuar si deseas conservar los datos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmClearData}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              Sí, eliminar todos los datos
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
