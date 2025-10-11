"use client"

import { useState, useEffect, useMemo } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { MoreHorizontal, PlusCircle, Search, Users, Eye, Trash2 } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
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
import { initDB, getAllEmployees, deleteEmployee, type Employee } from "@/lib/db"
import { useToast } from "@/components/ui/use-toast"

export default function EmpleadosPage() {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [deletingEmployeeId, setDeletingEmployeeId] = useState<number | null>(null)
  const { toast } = useToast()

  const fetchEmployees = async () => {
    setIsLoading(true)
    try {
      await initDB()
      const allEmployees = await getAllEmployees()
      setEmployees(allEmployees)
    } catch (error) {
      console.error("Error fetching employees:", error)
      toast({ title: "Error", description: "No se pudieron cargar los empleados.", variant: "destructive" })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchEmployees()
  }, [])

  const confirmDeleteEmployee = (employeeId: number | undefined) => {
    if (employeeId === undefined) return
    setDeletingEmployeeId(employeeId)
  }

  const handleDeleteConfirmed = async () => {
    if (deletingEmployeeId === null) return
    try {
      await deleteEmployee(deletingEmployeeId)
      await fetchEmployees() // Refresh list
      toast({
        title: "Empleado Eliminado",
        description: "El empleado ha sido eliminado exitosamente.",
      })
    } catch (error) {
      console.error("Error deleting employee:", error)
      toast({
        title: "Error",
        description: "No se pudo eliminar el empleado.",
        variant: "destructive",
      })
    } finally {
      setDeletingEmployeeId(null)
    }
  }

  const filteredEmployees = useMemo(() => {
    if (!searchTerm) return employees
    return employees.filter(
      (emp) =>
        (emp.personalInfo.firstName + " " + emp.personalInfo.lastName)
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        emp.inssNumber.includes(searchTerm) ||
        emp.position.toLowerCase().includes(searchTerm.toLowerCase()),
    )
  }, [employees, searchTerm])

  const getAntiguedad = (hireDate: string) => {
    if (!hireDate) return { years: 0, months: 0, text: "N/A" }
    const start = new Date(hireDate)
    const now = new Date()
    let years = now.getFullYear() - start.getFullYear()
    let months = now.getMonth() - start.getMonth()
    if (months < 0 || (months === 0 && now.getDate() < start.getDate())) {
      years--
      months += 12
    }
    return { years, months, text: `${years} años, ${months} meses` }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Gestión de Empleados</h1>
        <Link href="/empleados/nuevo">
          <Button>
            <PlusCircle className="mr-2 h-4 w-4" /> Agregar Empleado
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-6 w-6" /> Lista de Empleados
          </CardTitle>
          <CardDescription>Visualiza, busca y gestiona la información de todos los empleados.</CardDescription>
          <div className="pt-4">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nombre, INSS, cargo..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-center text-muted-foreground py-8">Cargando empleados...</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre Completo</TableHead>
                  <TableHead>N° INSS</TableHead>
                  <TableHead>Cargo</TableHead>
                  <TableHead>Departamento</TableHead>
                  <TableHead>Antigüedad</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEmployees.length > 0 ? (
                  filteredEmployees.map((emp) => (
                    <TableRow key={emp.id}>
                      <TableCell className="font-medium">{`${emp.personalInfo.firstName} ${emp.personalInfo.lastName}`}</TableCell>
                      <TableCell>{emp.inssNumber}</TableCell>
                      <TableCell>{emp.position}</TableCell>
                      <TableCell>{emp.department}</TableCell>
                      <TableCell>{getAntiguedad(emp.hireDate).text}</TableCell>
                      <TableCell>
                        <Badge
                          variant={emp.employmentStatus === "Activo" ? "default" : "secondary"}
                          className={
                            emp.employmentStatus === "Activo"
                              ? "bg-green-100 text-green-700 dark:bg-green-700/30 dark:text-green-300"
                              : "bg-yellow-100 text-yellow-700 dark:bg-yellow-700/30 dark:text-yellow-300"
                          }
                        >
                          {emp.employmentStatus}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild>
                              <Link href={`/empleados/${emp.id}`}>
                                <Eye className="mr-2 h-4 w-4" /> Ver/Editar Detalles
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => confirmDeleteEmployee(emp.id)}
                              className="text-red-600 hover:!text-red-600 hover:!bg-red-100 dark:hover:!bg-red-700/50"
                            >
                              <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center h-24">
                      No hay empleados registrados o que coincidan con la búsqueda.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={deletingEmployeeId !== null} onOpenChange={(open) => !open && setDeletingEmployeeId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. Esto eliminará permanentemente al empleado y sus archivos asociados de
              la base de datos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeletingEmployeeId(null)}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirmed}
              className="bg-red-600 hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-600"
            >
              Sí, eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
