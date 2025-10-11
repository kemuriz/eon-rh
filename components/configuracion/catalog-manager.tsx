"use client"

import { useState, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select" // Added Select
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableCaption } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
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
import { PlusCircle, Edit, Trash2, Search } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import {
  initDB,
  addCatalogItem,
  getCatalogItemsByType,
  getActiveCatalogItemsByType, // Import getActiveCatalogItemsByType
  updateCatalogItem,
  deleteCatalogItem,
  type CatalogItem,
  type CatalogType,
} from "@/lib/db"
import { formatDate } from "@/lib/utils"

interface CatalogManagerProps {
  catalogType: CatalogType
  catalogName: string // e.g., "Departamentos"
}

const initialItemState: Omit<CatalogItem, "id" | "type" | "createdAt" | "updatedAt"> = {
  name: "",
  description: "",
  isActive: true,
  data: {},
}

export default function CatalogManager({ catalogType, catalogName }: CatalogManagerProps) {
  const [items, setItems] = useState<CatalogItem[]>([])
  const [departments, setDepartments] = useState<CatalogItem[]>([]) // State for departments
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<CatalogItem | null>(null)
  const [currentItemData, setCurrentItemData] = useState(initialItemState)
  const [itemToDelete, setItemToDelete] = useState<CatalogItem | null>(null)

  const { toast } = useToast()

  const fetchItems = useCallback(async () => {
    setIsLoading(true)
    try {
      await initDB()
      const fetchedItems = await getCatalogItemsByType(catalogType)
      setItems(fetchedItems.sort((a, b) => a.name.localeCompare(b.name)))

      if (catalogType === "position") {
        const activeDepartments = await getActiveCatalogItemsByType("department")
        setDepartments(activeDepartments.sort((a, b) => a.name.localeCompare(b.name)))
      }
    } catch (error) {
      console.error(`Error fetching ${catalogName}:`, error)
      toast({
        title: "Error",
        description: `No se pudieron cargar los ${catalogName.toLowerCase()}.`,
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }, [catalogType, catalogName, toast])

  useEffect(() => {
    fetchItems()
  }, [fetchItems])

  const handleOpenDialog = (item: CatalogItem | null = null) => {
    if (item) {
      setEditingItem(item)
      setCurrentItemData({
        name: item.name,
        description: item.description || "",
        isActive: item.isActive === undefined ? true : item.isActive,
        data: item.data || {}, // Ensure data is an object
      })
    } else {
      setEditingItem(null)
      // Reset data to an empty object or with default departmentId if applicable
      setCurrentItemData({ ...initialItemState, data: catalogType === "position" ? { departmentId: "default" } : {} })
    }
    setIsDialogOpen(true)
  }

  const handleSaveItem = async () => {
    if (!currentItemData.name.trim()) {
      toast({ title: "Error", description: "El nombre es obligatorio.", variant: "destructive" })
      return
    }

    // Ensure data is an object, especially if it was undefined
    const dataToSave = { ...currentItemData, data: currentItemData.data || {} }

    try {
      if (editingItem) {
        await updateCatalogItem(editingItem.id, { ...dataToSave, type: catalogType })
        toast({
          title: `${catalogName.slice(0, -1)} Actualizado`,
          description: `El ítem "${dataToSave.name}" ha sido actualizado.`,
        })
      } else {
        await addCatalogItem({ ...dataToSave, type: catalogType })
        toast({
          title: `${catalogName.slice(0, -1)} Agregado`,
          description: `El ítem "${dataToSave.name}" ha sido agregado.`,
        })
      }
      setIsDialogOpen(false)
      fetchItems() // Refresh list
    } catch (error: any) {
      console.error(`Error saving ${catalogName.slice(0, -1)}:`, error)
      let description = `No se pudo guardar el ítem.`
      if (error.message && error.message.includes("ConstraintError")) {
        description = `Ya existe un ítem de tipo "${catalogName}" con el nombre "${dataToSave.name}". Los nombres deben ser únicos.`
      } else if (error.message) {
        description = error.message
      }
      toast({ title: "Error al Guardar", description, variant: "destructive" })
    }
  }

  const handleDeleteItem = async () => {
    if (!itemToDelete) return
    try {
      await deleteCatalogItem(itemToDelete.id)
      toast({
        title: `${catalogName.slice(0, -1)} Eliminado`,
        description: `El ítem "${itemToDelete.name}" ha sido eliminado.`,
      })
      setItemToDelete(null)
      fetchItems() // Refresh list
    } catch (error) {
      console.error(`Error deleting ${catalogName.slice(0, -1)}:`, error)
      toast({ title: "Error", description: "No se pudo eliminar el ítem.", variant: "destructive" })
    }
  }

  const getDepartmentNameById = (departmentId?: string): string => {
    if (!departmentId) return "N/A"
    const department = departments.find((dept) => dept.id === departmentId)
    return department ? department.name : "Desconocido"
  }

  const filteredItems = items.filter(
    (item) =>
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.description && item.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (catalogType === "position" &&
        item.data?.departmentId &&
        getDepartmentNameById(item.data.departmentId).toLowerCase().includes(searchTerm.toLowerCase())),
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-2">
        <div className="relative w-full sm:w-auto sm:flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={`Buscar en ${catalogName.toLowerCase()}...`}
            className="pl-8 w-full"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Button onClick={() => handleOpenDialog()} className="w-full sm:w-auto">
          <PlusCircle className="mr-2 h-4 w-4" /> Agregar Nuevo
        </Button>
      </div>

      {isLoading ? (
        <p>Cargando {catalogName.toLowerCase()}...</p>
      ) : (
        <Table>
          <TableCaption>
            {filteredItems.length === 0
              ? `No hay ${catalogName.toLowerCase()} para mostrar.`
              : `Total de ${catalogName.toLowerCase()}: ${filteredItems.length}`}
          </TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              {catalogType === "position" && <TableHead>Departamento</TableHead>}
              <TableHead>Descripción</TableHead>
              <TableHead>Activo</TableHead>
              <TableHead>Creado</TableHead>
              <TableHead>Actualizado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredItems.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-medium">{item.name}</TableCell>
                {catalogType === "position" && <TableCell>{getDepartmentNameById(item.data?.departmentId)}</TableCell>}
                <TableCell className="max-w-xs truncate">{item.description || "N/A"}</TableCell>
                <TableCell>{item.isActive ? "Sí" : "No"}</TableCell>
                <TableCell>{formatDate(item.createdAt)}</TableCell>
                <TableCell>{formatDate(item.updatedAt)}</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(item)} className="mr-1">
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setItemToDelete(item)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>
              {editingItem ? "Editar" : "Agregar"} {catalogName.slice(0, -1)}
            </DialogTitle>
            <DialogDescription>
              {editingItem ? "Modifica los detalles" : `Agrega un nuevo ítem a ${catalogName.toLowerCase()}`}.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right">
                Nombre *
              </Label>
              <Input
                id="name"
                value={currentItemData.name}
                onChange={(e) => setCurrentItemData({ ...currentItemData, name: e.target.value })}
                className="col-span-3"
              />
            </div>
            {catalogType === "position" && (
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="department" className="text-right">
                  Departamento
                </Label>
                <Select
                  value={currentItemData.data?.departmentId || "default"}
                  onValueChange={(value) =>
                    setCurrentItemData({
                      ...currentItemData,
                      data: { ...currentItemData.data, departmentId: value },
                    })
                  }
                >
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Seleccionar departamento..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">Sin Departamento</SelectItem>
                    {departments.map((dept) => (
                      <SelectItem key={dept.id} value={dept.id}>
                        {dept.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="description" className="text-right">
                Descripción
              </Label>
              <Textarea
                id="description"
                value={currentItemData.description}
                onChange={(e) => setCurrentItemData({ ...currentItemData, description: e.target.value })}
                className="col-span-3"
                rows={3}
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="isActive" className="text-right">
                Activo
              </Label>
              <Switch
                id="isActive"
                checked={currentItemData.isActive}
                onCheckedChange={(checked) => setCurrentItemData({ ...currentItemData, isActive: checked })}
                className="col-span-3 justify-self-start"
              />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Cancelar
              </Button>
            </DialogClose>
            <Button type="button" onClick={handleSaveItem}>
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!itemToDelete} onOpenChange={() => setItemToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. Esto eliminará permanentemente el ítem "{itemToDelete?.name}" de{" "}
              {catalogName.toLowerCase()}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setItemToDelete(null)}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteItem} className="bg-red-600 hover:bg-red-700">
              Sí, eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
