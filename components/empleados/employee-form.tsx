"use client"

import type React from "react"
import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { useToast } from "@/components/ui/use-toast"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableCaption } from "@/components/ui/table"
import {
  initDB,
  getEmployeeById,
  addEmployee,
  updateEmployee,
  saveFile,
  deleteFileRecord,
  getActiveCatalogItemsByType, // Import new function
  type Employee,
  type FileAttachment,
  type AttendanceRecord, // Import AttendanceRecord
  type Sanction, // Import Sanction
  type CatalogItem, // Import CatalogItem
} from "@/lib/db"
import { v4 as uuidv4 } from "uuid"
import { formatFileSize, formatDate } from "@/lib/utils"

import {
  User,
  HeartPulse,
  ImagePlus,
  Trash2,
  Save,
  ArrowLeft,
  Edit,
  BookOpen,
  Info,
  PlusCircle,
  FileText,
  Paperclip,
  UploadCloud,
  X,
  Eye,
  Briefcase,
  Mail,
  XCircle,
  Users2,
  Stethoscope,
  Gift,
  CalendarClock,
  ShieldAlert,
} from "lucide-react"

interface EmployeeFormProps {
  employeeId?: number
  isNewEmployee?: boolean
}

const getFreshInitialEmployeeState = (): Omit<Employee, "id" | "changeHistory" | "createdAt" | "updatedAt"> => ({
  photo: undefined,
  contactInfo: {},
  personalInfo: { firstName: "", lastName: "", cedula: "" },
  inssNumber: "",
  position: "",
  department: "",
  hireDate: "",
  employmentStatus: "Activo",
  academicInfo: { diplomas: [], specializations: [], languages: [], certifications: [] },
  familyInfo: { members: [] },
  healthInfo: { selectedConditions: [], otherConditions: "", physicalRestrictions: "" },
  contractInfo: { renewalHistory: [] },
  benefits: {
    socialBenefits: {},
    otherAssignedBenefits: [],
    hasEyeglassesBenefit: false,
    eyeglassesBenefitAmount: undefined, // Use undefined for optional numbers
    eyeglassesBenefitFrequency: undefined,
    eyeglassesBenefitDetails: "",
    hasLifeInsurance: false,
    lifeInsuranceDetails: "",
    hasProductivityBonus: false,
    productivityBonusDetails: "",
    foodSubsidyAmount: 0,
    transportSubsidyAmount: undefined, // Use undefined for optional numbers
    trainingAndDevelopmentDetails: "",
  },
  attendanceRecords: [],
  sanctions: [], // Initialize sanctions
  additionalInfo: {},
})

const healthConditionCategories = [
  {
    id: "cardiovascular",
    name: "ENFERMEDAD CARDIOVASCULAR",
    conditions: ["HIPERTENSIÓN ARTERIAL", "CARDIOPATÍAS"],
  },
  {
    id: "respiratoria",
    name: "ENFERMEDAD RESPIRATORIA",
    conditions: ["ASMA BRONQUIAL", "ENFERMEDAD PULMONAR OBSTRUCTIVA CRÓNICA (EPOC)"],
  },
  {
    id: "autoinmunes",
    name: "ENFERMEDAD AUTOINMUNES",
    conditions: ["ARTRITIS REUMATOIDEA", "LUPUS ERITEMATOSO SISTÉMICO"],
  },
  {
    id: "articulares",
    name: "ENFERMEDAD ARTICULARES",
    conditions: [
      "ARTROSIS DEFORMANTE",
      "OSTEOPOROSIS",
      "LUMBALGIA QUE COMPROMETE MALFORMACIÓN VERTEBRAL",
      "HERNIAS DISCALES",
      "OSTEOARTRITIS",
    ],
  },
  {
    id: "neurologicas",
    name: "ENFERMEDAD NEUROLÓGICAS",
    conditions: ["CONVULSIONES DE ORIGEN DESCONOCIDO", "EPILEPSIA", "ENFERMEDAD MENTAL PSIQUIÁTRICA"],
  },
  {
    id: "endocrinas",
    name: "ENFERMEDAD ENDOCRINAS",
    conditions: ["DIABETES MELLITUS", "ENFERMEDAD DE LA TIROIDES"],
  },
  {
    id: "renales",
    name: "ENFERMEDADES RENALES",
    conditions: ["ENFERMEDAD RENAL CRÓNICA", "ENFERMEDAD RENAL AGUDA"],
  },
  {
    id: "discapacidad",
    name: "TIPO DE DISCAPACIDAD",
    conditions: ["DISCAPACIDAD MOTORA", "DISCAPACIDAD AUDITIVA", "DISCAPACIDAD VISUAL", "DISCAPACIDAD MÚLTIPLE"],
  },
]

// Restore original static options for fields not managed by catalog anymore
const staticGenderOptions = [
  { id: "masculino", name: "Masculino" },
  { id: "femenino", name: "Femenino" },
  { id: "otro_genero", name: "Otro" },
  { id: "prefiero_no_decir_genero", name: "Prefiero no decir" },
]

const staticMaritalStatusOptions = [
  { id: "soltero", name: "Soltero/a" },
  { id: "casado", name: "Casado/a" },
  { id: "divorciado", name: "Divorciado/a" },
  { id: "viudo", name: "Viudo/a" },
  { id: "union_libre", name: "Unión libre" },
]

const staticEducationLevelOptions = [
  { id: "primaria", name: "Primaria" },
  { id: "secundaria", name: "Secundaria" },
  { id: "tecnico_medio", name: "Técnico Medio" },
  { id: "tecnico_superior", name: "Técnico Superior" },
  { id: "licenciatura", name: "Licenciatura" },
  { id: "maestria", name: "Maestría" },
  { id: "doctorado", name: "Doctorado" },
  { id: "otro_nivel", name: "Otro" },
]

const staticAttendanceStatuses: string[] = [
  "Presente",
  "Ausencia Justificada",
  "Ausencia Injustificada",
  "Retraso",
  "Permiso",
  "Feriado",
  "Fin de Semana",
  "Vacaciones",
  "Otro",
]

const staticSanctionTypes: string[] = ["Amonestación Verbal", "Amonestación Escrita", "Suspensión", "Otra"]
// const defaultSanctionSeverities remains the same as it was not catalog-managed
const defaultSanctionSeverities: string[] = ["Leve", "Moderada", "Grave"]

export default function EmployeeForm({ employeeId, isNewEmployee = false }: EmployeeFormProps) {
  // 1. Add or update these state variables at the top of your EmployeeForm component:
  // const [viewingPdfUrl, setViewingPdfUrl] = useState<string | null>(null); // REMOVE THIS or rename if used for non-PDFs
  const [viewingPdfBlob, setViewingPdfBlob] = useState<Blob | undefined>(undefined)
  const [viewingPdfName, setViewingPdfName] = useState<string | undefined>(undefined)
  const [isPdfViewerOpen, setIsPdfViewerOpen] = useState(false)

  const [employee, setEmployee] = useState<Omit<Employee, "id" | "changeHistory" | "createdAt" | "updatedAt">>(
    getFreshInitialEmployeeState(),
  )
  const [originalEmployee, setOriginalEmployee] = useState<Employee | null>(null)
  const [isLoading, setIsLoading] = useState(!isNewEmployee)
  const [isEditing, setIsEditing] = useState(isNewEmployee)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState("infoTrabajador")

  // const [viewingPdfUrl, setViewingPdfUrl] = useState<string | null>(null)
  // const [viewingPdfName, setViewingPdfName] = useState<string | null>(null)

  // State for catalog data - Keep only the necessary ones
  const [departments, setDepartments] = useState<CatalogItem[]>([])
  const [positions, setPositions] = useState<CatalogItem[]>([])
  const [insuranceProviders, setInsuranceProviders] = useState<CatalogItem[]>([])
  const [contractTypes, setContractTypes] = useState<CatalogItem[]>([])
  const [filteredPositions, setFilteredPositions] = useState<CatalogItem[]>([])

  const [activeInfoTrabajadorSubTab, setActiveInfoTrabajadorSubTab] = useState("personal")

  const infoTrabajadorSubTabs = [
    { id: "personal", label: "Información Personal", icon: User },
    { id: "contacto", label: "Información de Contacto", icon: Mail },
    { id: "laboral", label: "Detalles Laborales", icon: Briefcase },
  ]

  const router = useRouter()
  const { toast } = useToast()

  useEffect(() => {
    setIsEditing(isNewEmployee)
  }, [isNewEmployee, employeeId])

  const loadCatalogs = useCallback(async () => {
    try {
      await initDB() // Ensure DB is initialized before fetching
      setDepartments(await getActiveCatalogItemsByType("department"))
      setPositions(await getActiveCatalogItemsByType("position"))
      setInsuranceProviders(await getActiveCatalogItemsByType("insurance_provider"))
      setContractTypes(await getActiveCatalogItemsByType("contract_type"))
      // REMOVE calls for deleted catalog types
    } catch (error) {
      console.error("Error loading catalogs:", error)
      toast({ title: "Error", description: "No se pudieron cargar los catálogos.", variant: "destructive" })
    }
  }, [toast])
  const loadEmployee = useCallback(async () => {
    if (employeeId && !isNewEmployee) {
      setIsLoading(true)
      try {
        await initDB()
        const empData = await getEmployeeById(employeeId)
        if (empData) {
          const { id, changeHistory, createdAt, updatedAt, ...rest } = empData
          const fullRestData = {
            ...getFreshInitialEmployeeState(),
            ...rest,
            personalInfo: { ...getFreshInitialEmployeeState().personalInfo, ...empData.personalInfo },
            healthInfo: { ...getFreshInitialEmployeeState().healthInfo, ...empData.healthInfo },
            familyInfo: empData.familyInfo || { members: [] },
            academicInfo: empData.academicInfo || {
              diplomas: [],
              specializations: [],
              languages: [],
              certifications: [],
            },
            contractInfo: empData.contractInfo || { renewalHistory: [] },
            benefits: { ...getFreshInitialEmployeeState().benefits, ...empData.benefits },
            attendanceRecords: empData.attendanceRecords || [], // Ensure initialization
            sanctions: empData.sanctions || [], // Ensure initialization
            additionalInfo: empData.additionalInfo || {},
          }

          setEmployee(fullRestData)
          setOriginalEmployee(JSON.parse(JSON.stringify(empData)))
          if (empData.photo?.url) setPhotoPreview(empData.photo.url)
          setIsEditing(false)
        } else {
          toast({ title: "Error", description: "Empleado no encontrado.", variant: "destructive" })
          router.push("/empleados")
        }
      } catch (error) {
        console.error("Error loading employee:", error)
        toast({ title: "Error", description: "No se pudo cargar la información del empleado.", variant: "destructive" })
      } finally {
        setIsLoading(false)
      }
    } else if (isNewEmployee) {
      setEmployee(getFreshInitialEmployeeState())
      setOriginalEmployee(null)
      setPhotoPreview(null)
      setIsEditing(true)
      setIsLoading(false)
    }
  }, [employeeId, isNewEmployee, router, toast])

  useEffect(() => {
    loadEmployee()
    loadCatalogs()
  }, [loadEmployee, loadCatalogs])

  useEffect(() => {
    if (!employee.department || departments.length === 0 || positions.length === 0) {
      // If no department is selected, or data isn't ready, show all positions
      // or positions explicitly without a departmentId
      const unassignedPositions = positions.filter((p) => !p.data?.departmentId)
      setFilteredPositions(unassignedPositions)
      // Optionally, if you want to show ALL positions when no dept is selected:
      // setFilteredPositions(positions);

      // If current position is not in this "unassigned" list, clear it
      if (employee.position && !unassignedPositions.find((p) => p.name === employee.position)) {
        // Only clear if it's not already being cleared by department change handler
        // This check might be redundant if department change always clears position
      }
      return
    }

    const selectedDepartment = departments.find((d) => d.name === employee.department)

    if (selectedDepartment) {
      const newFilteredPositions = positions.filter((pos) => pos.data?.departmentId === selectedDepartment.id)
      setFilteredPositions(newFilteredPositions)

      // If current position is not in the new filtered list, clear it
      if (employee.position && !newFilteredPositions.find((p) => p.name === employee.position)) {
        handleRootInputChange("position", "") // Clear position
      }
    } else {
      // Department selected by name doesn't exist in catalog (should not happen with select)
      // or "Sin Departamento" is selected.
      // Show positions with no departmentId or all if preferred.
      const unassignedOrAllPositions = positions.filter((p) => !p.data?.departmentId)
      setFilteredPositions(unassignedOrAllPositions)
      if (employee.position && !unassignedOrAllPositions.find((p) => p.name === employee.position)) {
        handleRootInputChange("position", "")
      }
    }
  }, [employee.department, positions, departments, employee.position]) // Added employee.position to dependencies

  useEffect(() => {
    const urlsToRevoke: string[] = []
    if (photoPreview && photoPreview.startsWith("blob:")) urlsToRevoke.push(photoPreview)
    employee.academicInfo?.diplomas?.forEach((d) => {
      if (d.url && d.url.startsWith("blob:")) urlsToRevoke.push(d.url)
    })
    employee.academicInfo?.certifications?.forEach((c) => {
      if (c.file?.url && c.file.url.startsWith("blob:")) urlsToRevoke.push(c.file.url)
    })
    if (
      employee.contractInfo?.contractDocument?.url &&
      employee.contractInfo.contractDocument.url.startsWith("blob:")
    ) {
      urlsToRevoke.push(employee.contractInfo.contractDocument.url)
    }
    employee.sanctions?.forEach((s) => {
      if (s.document?.url && s.document.url.startsWith("blob:")) {
        urlsToRevoke.push(s.document.url)
      }
    })
    return () => {
      urlsToRevoke.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [photoPreview, employee.academicInfo, employee.contractInfo?.contractDocument, employee.sanctions])

  const handleSubTabClick = (subTabId: string) => {
    setActiveInfoTrabajadorSubTab(subTabId)
  }

  // 2. Add or update these helper functions within EmployeeForm:
  const openPdfInViewer = (file: FileAttachment) => {
    if (file.blob && file.type === "application/pdf") {
      setViewingPdfBlob(file.blob)
      setViewingPdfName(file.name)
      setIsPdfViewerOpen(true)
    } else {
      // Fallback for non-PDFs or if blob is somehow missing but URL exists
      if (file.url) {
        window.open(file.url, "_blank")
      } else {
        toast({
          title: "Error de Archivo",
          description: "No se puede previsualizar o abrir el archivo. Puede que no sea un PDF o esté corrupto.",
          variant: "destructive",
        })
      }
    }
  }

  const closePdfViewer = () => {
    setIsPdfViewerOpen(false)
    // Optional: Clear state if desired, though it will be overwritten on next open
    // setViewingPdfBlob(undefined);
    // setViewingPdfName(undefined);
  }

  const openLocalPdfViewer = (file: FileAttachment) => {
    if (file.url && file.type === "application/pdf") {
      // setViewingPdfUrl(file.url)
      // setViewingPdfName(file.name)
      openPdfInViewer(file)
    } else if (file.url) {
      window.open(file.url, "_blank")
    } else {
      toast({ title: "Error", description: "No se puede previsualizar el archivo.", variant: "destructive" })
    }
  }

  const handleInputChange = (section: keyof Employee, field: string, value: any) => {
    setEmployee((prev) => {
      const sectionData = prev[section] || {}
      return { ...prev, [section]: { ...sectionData, [field]: value } }
    })
  }

  const handleHealthConditionChange = (conditionName: string, checked: boolean | string) => {
    const isChecked = typeof checked === "string" ? checked === "true" : checked
    setEmployee((prev) => {
      const currentSelected = prev.healthInfo?.selectedConditions || []
      let newSelected: string[]
      if (isChecked) {
        newSelected = [...currentSelected, conditionName]
      } else {
        newSelected = currentSelected.filter((name) => name !== conditionName)
      }
      return {
        ...prev,
        healthInfo: {
          ...(prev.healthInfo || getFreshInitialEmployeeState().healthInfo),
          selectedConditions: newSelected,
        },
      }
    })
  }

  const handleListInputChange = (
    listName: "familyInfo.members" | "attendanceRecords" | "sanctions" | "academicInfo.certifications",
    index: number,
    itemField: string,
    value: any,
  ) => {
    setEmployee((prev) => {
      const [sectionKey, listField] = listName.split(".") as [keyof Employee, string | undefined]

      let newList
      if (listField) {
        // Nested list like familyInfo.members
        const sectionData = prev[sectionKey] as any
        if (sectionData && Array.isArray(sectionData[listField])) {
          newList = [...sectionData[listField]]
          const itemToUpdate = newList[index] as any
          if (itemToUpdate) {
            itemToUpdate[itemField] = value
            return { ...prev, [sectionKey]: { ...sectionData, [listField]: newList } }
          }
        }
      } else {
        // Root level list like attendanceRecords or sanctions
        const currentList = prev[sectionKey] as any[] | undefined
        if (Array.isArray(currentList)) {
          newList = [...currentList]
          const itemToUpdate = newList[index] as any
          if (itemToUpdate) {
            itemToUpdate[itemField] = value
            return { ...prev, [sectionKey]: newList }
          }
        }
      }
      return prev
    })
  }

  const handleAddListItem = (
    listName: "familyInfo.members" | "attendanceRecords" | "sanctions" | "academicInfo.certifications",
    newItem: any,
  ) => {
    setEmployee((prev) => {
      const [sectionKey, listField] = listName.split(".") as [keyof Employee, string | undefined]
      let currentList: any[] = []

      if (listField) {
        const sectionData = prev[sectionKey] as any
        currentList =
          sectionData && sectionData[listField] && Array.isArray(sectionData[listField]) ? sectionData[listField] : []
        return { ...prev, [sectionKey]: { ...sectionData, [listField]: [...currentList, newItem] } }
      } else {
        currentList = (prev[sectionKey] as any[] | undefined) || []
        return { ...prev, [sectionKey]: [...currentList, newItem] }
      }
    })
  }

  const handleRemoveListItem = (
    listName: "familyInfo.members" | "attendanceRecords" | "sanctions" | "academicInfo.certifications",
    indexToRemove: number,
  ) => {
    setEmployee((prev) => {
      const [sectionKey, listField] = listName.split(".") as [keyof Employee, string | undefined]
      if (listField) {
        const sectionData = prev[sectionKey] as any
        if (sectionData && Array.isArray(sectionData[listField])) {
          const newList = sectionData[listField].filter((_: any, index: number) => index !== indexToRemove)
          return { ...prev, [sectionKey]: { ...sectionData, [listField]: newList } }
        }
      } else {
        const currentList = prev[sectionKey] as any[] | undefined
        if (Array.isArray(currentList)) {
          const newList = currentList.filter((_: any, index: number) => index !== indexToRemove)
          return { ...prev, [sectionKey]: newList }
        }
      }
      return prev
    })
  }

  const handleRootInputChange = (
    field: keyof Omit<Employee, "id" | "changeHistory" | "createdAt" | "updatedAt">,
    value: any,
  ) => {
    setEmployee((prev) => ({ ...prev, [field]: value }))
  }

  const handleFileChange = async (
    file: File | null,
    fieldType: "photo" | "contractDocument" | "diploma" | "certificationFile" | "sanctionDocument",
    itemIndex?: number, // Used for certifications and sanctions
  ) => {
    if (!file) return
    try {
      const savedFile = await saveFile(file)
      if (fieldType === "photo") {
        if (employee.photo?.id) await deleteFileRecord(employee.photo.id)
        setEmployee((prev) => ({ ...prev, photo: savedFile }))
        setPhotoPreview(savedFile.url || null)
      } else if (fieldType === "contractDocument") {
        if (employee.contractInfo?.contractDocument?.id)
          await deleteFileRecord(employee.contractInfo.contractDocument.id)
        handleInputChange("contractInfo", "contractDocument", savedFile)
      } else if (fieldType === "diploma") {
        const updatedDiplomas = [...(employee.academicInfo?.diplomas || []), savedFile]
        handleInputChange("academicInfo", "diplomas", updatedDiplomas)
      } else if (
        fieldType === "certificationFile" &&
        itemIndex !== undefined &&
        employee.academicInfo?.certifications
      ) {
        const updatedCerts = [...employee.academicInfo.certifications]
        if (updatedCerts[itemIndex]) {
          if (updatedCerts[itemIndex].file?.id) await deleteFileRecord(updatedCerts[itemIndex].file!.id)
          updatedCerts[itemIndex].file = savedFile
          handleListInputChange("academicInfo.certifications", itemIndex, "file", savedFile)
        }
      } else if (fieldType === "sanctionDocument" && itemIndex !== undefined && employee.sanctions) {
        const updatedSanctions = [...employee.sanctions]
        if (updatedSanctions[itemIndex]) {
          if (updatedSanctions[itemIndex].document?.id) await deleteFileRecord(updatedSanctions[itemIndex].document!.id)
          updatedSanctions[itemIndex].document = savedFile
          handleListInputChange("sanctions", itemIndex, "document", savedFile)
        }
      }
      toast({ title: "Archivo Cargado", description: `${savedFile.name} ha sido cargado.` })
    } catch (error) {
      console.error("Error saving file:", error)
      toast({ title: "Error de Archivo", description: "No se pudo guardar el archivo.", variant: "destructive" })
    }
  }

  const handleRemoveDiploma = async (diplomaId: string, index: number) => {
    if (!employee.academicInfo?.diplomas) return
    try {
      await deleteFileRecord(diplomaId)
      const updatedDiplomas = employee.academicInfo.diplomas.filter((_, i) => i !== index)
      handleInputChange("academicInfo", "diplomas", updatedDiplomas)
      toast({ title: "Diploma Eliminado", description: "El diploma ha sido eliminado." })
    } catch (error) {
      toast({ title: "Error", description: "No se pudo eliminar el diploma.", variant: "destructive" })
    }
  }

  const handleRemoveCertificationFile = async (certIndex: number) => {
    if (!employee.academicInfo?.certifications || !employee.academicInfo.certifications[certIndex]?.file) return
    const fileId = employee.academicInfo.certifications[certIndex].file!.id
    try {
      await deleteFileRecord(fileId)
      handleListInputChange("academicInfo.certifications", certIndex, "file", undefined)
      toast({ title: "Archivo de Certificación Eliminado" })
    } catch (error) {
      toast({ title: "Error", description: "No se pudo eliminar el archivo de certificación.", variant: "destructive" })
    }
  }

  const handleRemoveSanctionFile = async (sanctionIndex: number) => {
    if (!employee.sanctions || !employee.sanctions[sanctionIndex]?.document) return
    const fileId = employee.sanctions[sanctionIndex].document!.id
    try {
      await deleteFileRecord(fileId)
      handleListInputChange("sanctions", sanctionIndex, "document", undefined)
      toast({ title: "Archivo de Sanción Eliminado" })
    } catch (error) {
      toast({ title: "Error", description: "No se pudo eliminar el archivo de sanción.", variant: "destructive" })
    }
  }

  const handleRemoveFile = async (fieldType: "photo" | "contractDocument", fileId?: string) => {
    if (!fileId) return
    try {
      await deleteFileRecord(fileId)
      if (fieldType === "photo") {
        setEmployee((prev) => ({ ...prev, photo: undefined }))
        if (photoPreview && photoPreview.startsWith("blob:")) URL.revokeObjectURL(photoPreview)
        setPhotoPreview(null)
      } else if (fieldType === "contractDocument") {
        const oldUrl = employee.contractInfo?.contractDocument?.url
        handleInputChange("contractInfo", "contractDocument", undefined)
        if (oldUrl && oldUrl.startsWith("blob:")) URL.revokeObjectURL(oldUrl)
      }
      toast({ title: "Archivo Eliminado", description: "El archivo ha sido eliminado." })
    } catch (error) {
      toast({ title: "Error", description: "No se pudo eliminar el archivo.", variant: "destructive" })
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isEditing) return

    if (
      !employee.personalInfo.firstName ||
      !employee.personalInfo.lastName ||
      !employee.personalInfo.cedula ||
      !employee.inssNumber ||
      !employee.position ||
      !employee.department ||
      !employee.hireDate
    ) {
      toast({
        title: "Campos Requeridos",
        description: "Por favor, complete todos los campos marcados como obligatorios.",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)
    try {
      if (isNewEmployee || !employeeId) {
        const newId = await addEmployee(employee)
        toast({
          title: "Empleado Creado",
          description: `${employee.personalInfo.firstName} ${employee.personalInfo.lastName} ha sido registrado.`,
        })
        router.push(`/empleados/${newId}`)
      } else {
        await updateEmployee(employeeId, employee, "Actualización Manual de Empleado")
        toast({ title: "Empleado Actualizado", description: "La información del empleado ha sido actualizada." })
        setOriginalEmployee(JSON.parse(JSON.stringify({ ...employee, id: employeeId })))
        setIsEditing(false)
      }
    } catch (error) {
      console.error("Error saving employee:", error)
      const action = isNewEmployee ? "crear" : "actualizar"
      toast({
        title: "Error",
        description: `No se pudo ${action} el empleado. ${error instanceof Error ? error.message : ""}`,
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleCancelEdit = () => {
    setIsEditing(false)
    if (originalEmployee && !isNewEmployee) {
      const { id, changeHistory, createdAt, updatedAt, ...rest } = originalEmployee
      setEmployee({ ...getFreshInitialEmployeeState(), ...rest }) // Revert to original, ensuring all fields are present
      if (originalEmployee.photo?.url) setPhotoPreview(originalEmployee.photo.url)
      else setPhotoPreview(null)
    } else if (isNewEmployee) {
      router.push("/empleados")
    }
  }

  const calculateAntiguedad = () => {
    if (!employee.hireDate) return "N/A"
    const start = new Date(employee.hireDate)
    const now = new Date()
    let years = now.getFullYear() - start.getFullYear()
    let months = now.getMonth() - start.getMonth()
    if (months < 0 || (months === 0 && now.getDate() < start.getDate())) {
      years--
      months += 12
    }
    return `${years} años, ${months} meses`
  }

  const calculateAge = (birthDate?: string): string | number => {
    if (!birthDate) return "N/A"
    const birth = new Date(birthDate)
    const now = new Date()
    let age = now.getFullYear() - birth.getFullYear()
    const monthDiff = now.getMonth() - birth.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) {
      age--
    }
    return age >= 0 ? age : "N/A"
  }

  if (isLoading && !isNewEmployee && !originalEmployee) {
    return (
      <div className="flex justify-center items-center h-64">
        <p>Cargando información del empleado...</p>
      </div>
    )
  }

  const renderFamilyMembersTable = () => (
    <div className="space-y-4">
      {isEditing && (
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            handleAddListItem("familyInfo.members", {
              id: uuidv4(),
              fullName: "",
              identityCode: "",
              birthDate: "",
              relationship: "",
              address: "",
              phone: "",
              isEmergencyContact: false,
            })
          }
          disabled={!isEditing}
          className="mb-4"
        >
          <PlusCircle className="h-4 w-4 mr-2" /> Agregar Familiar
        </Button>
      )}
      <Table>
        <TableCaption className="mt-4">
          {employee.familyInfo?.members?.length === 0
            ? "No hay familiares registrados."
            : `Total de familiares: ${employee.familyInfo?.members?.length || 0}`}
        </TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Nombres</TableHead>
            <TableHead>Cód. Identidad</TableHead>
            <TableHead>Fecha Nac.</TableHead>
            <TableHead>Edad</TableHead>
            <TableHead>Parentesco</TableHead>
            <TableHead>Dirección</TableHead>
            <TableHead>Teléfono</TableHead>
            <TableHead>Cont. Emerg?</TableHead>
            {isEditing && <TableHead className="text-right">Acciones</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {employee.familyInfo?.members && employee.familyInfo.members.length > 0 ? (
            employee.familyInfo.members.map((member, index) => (
              <TableRow key={member.id}>
                <TableCell>
                  {isEditing ? (
                    <Input
                      value={member.fullName}
                      onChange={(e) => handleListInputChange("familyInfo.members", index, "fullName", e.target.value)}
                      className="min-w-[150px]"
                    />
                  ) : (
                    member.fullName
                  )}
                </TableCell>
                <TableCell>
                  {isEditing ? (
                    <Input
                      value={member.identityCode || ""}
                      onChange={(e) =>
                        handleListInputChange("familyInfo.members", index, "identityCode", e.target.value)
                      }
                      className="min-w-[120px]"
                    />
                  ) : (
                    member.identityCode
                  )}
                </TableCell>
                <TableCell>
                  {isEditing ? (
                    <Input
                      type="date"
                      value={member.birthDate || ""}
                      onChange={(e) => handleListInputChange("familyInfo.members", index, "birthDate", e.target.value)}
                      className="min-w-[130px]"
                    />
                  ) : (
                    formatDate(member.birthDate)
                  )}
                </TableCell>
                <TableCell>{calculateAge(member.birthDate)}</TableCell>
                <TableCell>
                  {isEditing ? (
                    <Input
                      value={member.relationship}
                      onChange={(e) =>
                        handleListInputChange("familyInfo.members", index, "relationship", e.target.value)
                      }
                      className="min-w-[120px]"
                    />
                  ) : (
                    member.relationship
                  )}
                </TableCell>
                <TableCell>
                  {isEditing ? (
                    <Input
                      value={member.address || ""}
                      onChange={(e) => handleListInputChange("familyInfo.members", index, "address", e.target.value)}
                      className="min-w-[180px]"
                    />
                  ) : (
                    member.address
                  )}
                </TableCell>
                <TableCell>
                  {isEditing ? (
                    <Input
                      value={member.phone || ""}
                      onChange={(e) => handleListInputChange("familyInfo.members", index, "phone", e.target.value)}
                      className="min-w-[100px]"
                    />
                  ) : (
                    member.phone
                  )}
                </TableCell>
                <TableCell className="text-center">
                  {isEditing ? (
                    <Checkbox
                      checked={!!member.isEmergencyContact}
                      onCheckedChange={(checked) =>
                        handleListInputChange("familyInfo.members", index, "isEmergencyContact", checked)
                      }
                    />
                  ) : member.isEmergencyContact ? (
                    "Sí"
                  ) : (
                    "No"
                  )}
                </TableCell>
                {isEditing && (
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-red-500 hover:text-red-700"
                      onClick={() => handleRemoveListItem("familyInfo.members", index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={isEditing ? 9 : 8} className="h-24 text-center">
                No se encontraron familiares.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )

  const renderFileUploadButton = (
    onFileSelected: (file: File) => void,
    accept?: string,
    buttonText?: string,
    icon?: React.ElementType,
    disabled?: boolean,
  ) => {
    const IconComponent = icon || UploadCloud
    return (
      <>
        <Input
          type="file"
          accept={accept || ".pdf,.jpg,.png,.jpeg"}
          id={`file-upload-${Math.random().toString(36).substring(7)}`}
          className="hidden"
          onChange={(e) => e.target.files?.[0] && onFileSelected(e.target.files[0])}
          disabled={disabled}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={(e) => (e.currentTarget.previousSibling as HTMLElement)?.click()}
          disabled={disabled}
        >
          <IconComponent className="mr-2 h-4 w-4" /> {buttonText || "Cargar Archivo"}
        </Button>
      </>
    )
  }

  const renderAttendanceTable = () => (
    <div className="space-y-4">
      {isEditing && (
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            handleAddListItem("attendanceRecords", {
              id: uuidv4(),
              date: new Date().toISOString().split("T")[0], // Default to today
              checkIn: "",
              checkOut: "",
              status: "Presente",
              observations: "",
            } as AttendanceRecord)
          }
          disabled={!isEditing}
          className="mb-4"
        >
          <PlusCircle className="h-4 w-4 mr-2" /> Agregar Registro de Asistencia
        </Button>
      )}
      <Table>
        <TableCaption className="mt-4">
          {employee.attendanceRecords?.length === 0
            ? "No hay registros de asistencia."
            : `Total de registros: ${employee.attendanceRecords?.length || 0}`}
        </TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Fecha</TableHead>
            <TableHead>Entrada</TableHead>
            <TableHead>Salida</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead>Observaciones</TableHead>
            {isEditing && <TableHead className="text-right">Acciones</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {employee.attendanceRecords && employee.attendanceRecords.length > 0 ? (
            employee.attendanceRecords.map((record, index) => (
              <TableRow key={record.id}>
                <TableCell>
                  {isEditing ? (
                    <Input
                      type="date"
                      value={record.date}
                      onChange={(e) => handleListInputChange("attendanceRecords", index, "date", e.target.value)}
                      className="min-w-[130px]"
                    />
                  ) : (
                    formatDate(record.date)
                  )}
                </TableCell>
                <TableCell>
                  {isEditing ? (
                    <Input
                      type="time"
                      value={record.checkIn || ""}
                      onChange={(e) => handleListInputChange("attendanceRecords", index, "checkIn", e.target.value)}
                      className="min-w-[100px]"
                    />
                  ) : (
                    record.checkIn || "N/A"
                  )}
                </TableCell>
                <TableCell>
                  {isEditing ? (
                    <Input
                      type="time"
                      value={record.checkOut || ""}
                      onChange={(e) => handleListInputChange("attendanceRecords", index, "checkOut", e.target.value)}
                      className="min-w-[100px]"
                    />
                  ) : (
                    record.checkOut || "N/A"
                  )}
                </TableCell>
                <TableCell>
                  {isEditing ? (
                    <Select
                      value={record.status}
                      onValueChange={(val) => handleListInputChange("attendanceRecords", index, "status", val)}
                    >
                      <SelectTrigger className="min-w-[180px]">
                        <SelectValue placeholder="Seleccionar estado..." />
                      </SelectTrigger>
                      <SelectContent>
                        {staticAttendanceStatuses.map(
                          (
                            status, // CHANGED
                          ) => (
                            <SelectItem key={status} value={status}>
                              {status}
                            </SelectItem>
                          ),
                        )}
                      </SelectContent>
                    </Select>
                  ) : (
                    record.status
                  )}
                </TableCell>
                <TableCell>
                  {isEditing ? (
                    <Input
                      value={record.observations || ""}
                      onChange={(e) =>
                        handleListInputChange("attendanceRecords", index, "observations", e.target.value)
                      }
                      className="min-w-[200px]"
                    />
                  ) : (
                    record.observations || "N/A"
                  )}
                </TableCell>
                {isEditing && (
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-red-500 hover:text-red-700"
                      onClick={() => handleRemoveListItem("attendanceRecords", index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={isEditing ? 6 : 5} className="h-24 text-center">
                No se encontraron registros de asistencia.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )

  const renderSanctionsTable = () => (
    <div className="space-y-4">
      {isEditing && (
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            handleAddListItem("sanctions", {
              id: uuidv4(),
              date: new Date().toISOString().split("T")[0],
              type: "Amonestación Verbal",
              reason: "",
              severity: "Leve",
              notes: "",
              document: undefined,
            } as Sanction)
          }
          disabled={!isEditing}
          className="mb-4"
        >
          <PlusCircle className="h-4 w-4 mr-2" /> Agregar Sanción
        </Button>
      )}
      <Table>
        <TableCaption className="mt-4">
          {employee.sanctions?.length === 0
            ? "No hay sanciones registradas."
            : `Total de sanciones: ${employee.sanctions?.length || 0}`}
        </TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Fecha</TableHead>
            <TableHead>Tipo</TableHead>
            <TableHead>Motivo</TableHead>
            <TableHead>Severidad</TableHead>
            <TableHead>Notas</TableHead>
            <TableHead>Documento</TableHead>
            {isEditing && <TableHead className="text-right">Acciones</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {employee.sanctions && employee.sanctions.length > 0 ? (
            employee.sanctions.map((sanction, index) => (
              <TableRow key={sanction.id}>
                <TableCell>
                  {isEditing ? (
                    <Input
                      type="date"
                      value={sanction.date}
                      onChange={(e) => handleListInputChange("sanctions", index, "date", e.target.value)}
                      className="min-w-[130px]"
                    />
                  ) : (
                    formatDate(sanction.date)
                  )}
                </TableCell>
                <TableCell>
                  {isEditing ? (
                    <Select
                      value={sanction.type}
                      onValueChange={(val) => handleListInputChange("sanctions", index, "type", val)}
                    >
                      <SelectTrigger className="min-w-[180px]">
                        <SelectValue placeholder="Seleccionar tipo..." />
                      </SelectTrigger>
                      <SelectContent>
                        {staticSanctionTypes.map(
                          (
                            type, // CHANGED
                          ) => (
                            <SelectItem key={type} value={type}>
                              {type}
                            </SelectItem>
                          ),
                        )}
                      </SelectContent>
                    </Select>
                  ) : (
                    sanction.type
                  )}
                </TableCell>
                <TableCell>
                  {isEditing ? (
                    <Textarea
                      value={sanction.reason}
                      onChange={(e) => handleListInputChange("sanctions", index, "reason", e.target.value)}
                      className="min-w-[200px]"
                      rows={2}
                    />
                  ) : (
                    sanction.reason
                  )}
                </TableCell>
                <TableCell>
                  {isEditing ? (
                    <Select
                      value={sanction.severity}
                      onValueChange={(val) => handleListInputChange("sanctions", index, "severity", val)}
                    >
                      <SelectTrigger className="min-w-[120px]">
                        <SelectValue placeholder="N/A" />
                      </SelectTrigger>
                      <SelectContent>
                        {defaultSanctionSeverities.map(
                          (
                            sev, // Keep default or make catalog
                          ) => (
                            <SelectItem key={sev} value={sev}>
                              {sev}
                            </SelectItem>
                          ),
                        )}
                      </SelectContent>
                    </Select>
                  ) : (
                    sanction.severity || "N/A"
                  )}
                </TableCell>
                <TableCell>
                  {isEditing ? (
                    <Textarea
                      value={sanction.notes || ""}
                      onChange={(e) => handleListInputChange("sanctions", index, "notes", e.target.value)}
                      className="min-w-[150px]"
                      rows={2}
                    />
                  ) : (
                    sanction.notes || "N/A"
                  )}
                </TableCell>
                <TableCell>
                  {sanction.document ? (
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="link"
                        size="sm"
                        className="p-0 h-auto"
                        onClick={() => openPdfInViewer(sanction.document!)}
                      >
                        <Paperclip className="h-4 w-4 mr-1" />
                        {sanction.document.name.length > 15
                          ? `${sanction.document.name.substring(0, 15)}...`
                          : sanction.document.name}
                      </Button>
                      {isEditing && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-red-500 hover:text-red-700"
                          onClick={() => handleRemoveSanctionFile(index)}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                  ) : (
                    isEditing &&
                    renderFileUploadButton(
                      (file) => handleFileChange(file, "sanctionDocument", index),
                      ".pdf,.doc,.docx,.png,.jpg",
                      "Adjuntar",
                      Paperclip,
                      !isEditing,
                    )
                  )}
                </TableCell>
                {isEditing && (
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-red-500 hover:text-red-700"
                      onClick={() => handleRemoveListItem("sanctions", index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={isEditing ? 7 : 6} className="h-24 text-center">
                No se encontraron sanciones.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex flex-wrap justify-between items-center gap-2">
          <h1 className="text-3xl font-bold tracking-tight">
            {isNewEmployee
              ? "Registrar Nuevo Empleado"
              : `${employee.personalInfo.firstName || "Detalles del"} ${employee.personalInfo.lastName || "Empleado"}`}
          </h1>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => router.push("/empleados")}>
              <ArrowLeft className="mr-2 h-4 w-4" /> Volver
            </Button>
            {isEditing ? (
              <>
                <Button type="button" variant="outline" onClick={handleCancelEdit}>
                  <XCircle className="mr-2 h-4 w-4" /> Cancelar
                </Button>
                <Button type="submit" disabled={isLoading}>
                  <Save className="mr-2 h-4 w-4" /> {isLoading ? "Guardando..." : "Guardar"}
                </Button>
              </>
            ) : (
              <Button
                type="button"
                onClick={() => {
                  setIsEditing(true)
                }}
              >
                <Edit className="mr-2 h-4 w-4" /> Editar
              </Button>
            )}
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="flex flex-wrap gap-2 justify-start bg-transparent p-0 border-none">
            <TabsTrigger
              value="infoTrabajador"
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white dark:bg-gray-900 shadow hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-sm font-medium border border-gray-200 dark:border-gray-700"
            >
              <User className="h-4 w-4" />
              Info Trabajador
            </TabsTrigger>
            <TabsTrigger
              value="infoEstudios"
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white dark:bg-gray-900 shadow hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-sm font-medium border border-gray-200 dark:border-gray-700"
            >
              <BookOpen className="h-4 w-4" />
              Estudios
            </TabsTrigger>
            <TabsTrigger
              value="datosFamiliares"
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white dark:bg-gray-900 shadow hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-sm font-medium border border-gray-200 dark:border-gray-700"
            >
              <Users2 className="h-4 w-4" />
              Familia
            </TabsTrigger>
            <TabsTrigger
              value="infoSalud"
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white dark:bg-gray-900 shadow hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-sm font-medium border border-gray-200 dark:border-gray-700"
            >
              <HeartPulse className="h-4 w-4" />
              Salud
            </TabsTrigger>
            <TabsTrigger
              value="beneficios"
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white dark:bg-gray-900 shadow hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-sm font-medium border border-gray-200 dark:border-gray-700"
            >
              <Gift className="h-4 w-4" />
              Beneficios
            </TabsTrigger>
            <TabsTrigger
              value="infoAsistencias"
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white dark:bg-gray-900 shadow hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-sm font-medium border border-gray-200 dark:border-gray-700"
            >
              <CalendarClock className="h-4 w-4" />
              Asistencias
            </TabsTrigger>
            <TabsTrigger
              value="infoAdicional"
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white dark:bg-gray-900 shadow hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-sm font-medium border border-gray-200 dark:border-gray-700"
            >
              <Info className="h-4 w-4" />
              Adicional
            </TabsTrigger>
          </TabsList>

          <TabsContent value="infoTrabajador" className="mt-4">
            <Card>
              <CardHeader className="border-b">
                <div className="flex flex-col items-center gap-4 pb-6">
                  {photoPreview ? (
                    <img
                      src={photoPreview || "/placeholder.png"}
                      alt="Foto de perfil"
                      className="w-32 h-32 rounded-full object-cover border-2 border-gray-300 dark:border-gray-600 shadow-md"
                    />
                  ) : (
                    <div className="w-32 h-32 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-gray-500 dark:text-gray-400 border-2 border-gray-300 dark:border-gray-600 shadow-md">
                      <User className="w-16 h-16" />
                    </div>
                  )}
                  {isEditing && (
                    <div className="flex gap-2">
                      {renderFileUploadButton(
                        (file) => handleFileChange(file, "photo"),
                        "image/*",
                        "Cambiar Foto",
                        ImagePlus,
                        !isEditing,
                      )}
                      {employee.photo && (
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => handleRemoveFile("photo", employee.photo?.id)}
                          disabled={!isEditing}
                        >
                          <Trash2 className="mr-2 h-4 w-4" /> Quitar Foto
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="flex flex-col md:flex-row">
                  <div className="w-full md:w-64 lg:w-72 bg-gray-50 dark:bg-gray-800/50 p-4 md:rounded-l-md border-r border-gray-200 dark:border-gray-700">
                    <div className="p-1 mb-3 text-center md:text-left">
                      <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400 px-3 py-1.5 bg-gray-200 dark:bg-gray-700 rounded-md shadow-sm">
                        Empleado
                      </span>
                    </div>
                    <nav className="flex flex-col space-y-1.5">
                      {infoTrabajadorSubTabs.map((subTab) => (
                        <Button
                          key={subTab.id}
                          type="button"
                          variant="ghost"
                          className={`w-full justify-start h-11 px-3 text-sm font-medium rounded-md transition-colors duration-150 ease-in-out
                  ${
                    activeInfoTrabajadorSubTab === subTab.id
                      ? "bg-gray-800 text-white hover:bg-gray-700 dark:bg-gray-300 dark:text-gray-900 dark:hover:bg-gray-400 shadow-md"
                      : "text-gray-700 hover:bg-gray-200 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700/60 dark:hover:text-gray-100"
                  }`}
                          onClick={() => handleSubTabClick(subTab.id)}
                        >
                          <subTab.icon className="mr-3 h-5 w-5 flex-shrink-0" />
                          {subTab.label}
                        </Button>
                      ))}
                    </nav>
                  </div>

                  <div className="flex-1 min-w-0 p-6">
                    {activeInfoTrabajadorSubTab === "personal" && (
                      <div className="space-y-6">
                        <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-200 border-b border-gray-300 dark:border-gray-600 pb-3 mb-5 flex items-center">
                          <User className="mr-2.5 h-5 w-5 text-gray-700 dark:text-gray-400" />
                          Información Personal
                        </h3>
                        <div className="grid md:grid-cols-2 gap-x-6 gap-y-4">
                          <div>
                            <Label htmlFor="firstName">Nombres *</Label>
                            <Input
                              id="firstName"
                              value={employee.personalInfo.firstName}
                              onChange={(e) => handleInputChange("personalInfo", "firstName", e.target.value)}
                              disabled={!isEditing}
                              required={isEditing}
                            />
                          </div>
                          <div>
                            <Label htmlFor="lastName">Apellidos *</Label>
                            <Input
                              id="lastName"
                              value={employee.personalInfo.lastName}
                              onChange={(e) => handleInputChange("personalInfo", "lastName", e.target.value)}
                              disabled={!isEditing}
                              required={isEditing}
                            />
                          </div>
                          <div>
                            <Label htmlFor="cedula">Cédula de Identidad *</Label>
                            <Input
                              id="cedula"
                              value={employee.personalInfo.cedula || ""}
                              onChange={(e) => handleInputChange("personalInfo", "cedula", e.target.value)}
                              disabled={!isEditing}
                              required={isEditing}
                            />
                          </div>
                          <div>
                            <Label htmlFor="gender">Sexo</Label>
                            <Select
                              value={employee.personalInfo.gender}
                              onValueChange={(val) => handleInputChange("personalInfo", "gender", val)}
                              disabled={!isEditing}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Seleccionar..." />
                              </SelectTrigger>
                              <SelectContent>
                                {staticGenderOptions.map((g) => (
                                  <SelectItem key={g.id} value={g.name}>
                                    {g.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label htmlFor="maritalStatus">Estado Civil</Label>
                            <Select
                              value={employee.personalInfo.maritalStatus}
                              onValueChange={(val) => handleInputChange("personalInfo", "maritalStatus", val)}
                              disabled={!isEditing}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Seleccionar..." />
                              </SelectTrigger>
                              <SelectContent>
                                {staticMaritalStatusOptions.map((ms) => (
                                  <SelectItem key={ms.id} value={ms.name}>
                                    {ms.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label htmlFor="birthDate">Fecha de Nacimiento</Label>
                            <Input
                              type="date"
                              id="birthDate"
                              value={employee.personalInfo.birthDate || ""}
                              onChange={(e) => handleInputChange("personalInfo", "birthDate", e.target.value)}
                              disabled={!isEditing}
                            />
                          </div>
                          <div className="md:col-span-2">
                            <Label htmlFor="currentAddress">Dirección Actual</Label>
                            <Textarea
                              id="currentAddress"
                              value={employee.personalInfo.currentAddress || ""}
                              onChange={(e) => handleInputChange("personalInfo", "currentAddress", e.target.value)}
                              disabled={!isEditing}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {activeInfoTrabajadorSubTab === "contacto" && (
                      <div className="space-y-6">
                        <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-200 border-b border-gray-300 dark:border-gray-600 pb-3 mb-5 flex items-center">
                          <Mail className="mr-2.5 h-5 w-5 text-gray-700 dark:text-gray-400" />
                          Información de Contacto
                        </h3>
                        <div className="grid md:grid-cols-2 gap-x-6 gap-y-4">
                          <div>
                            <Label htmlFor="institutionalEmail">Correo Institucional</Label>
                            <Input
                              type="email"
                              id="institutionalEmail"
                              value={employee.contactInfo.institutionalEmail || ""}
                              onChange={(e) => handleInputChange("contactInfo", "institutionalEmail", e.target.value)}
                              disabled={!isEditing}
                            />
                          </div>
                          <div>
                            <Label htmlFor="personalEmail">Correo Personal</Label>
                            <Input
                              type="email"
                              id="personalEmail"
                              value={employee.contactInfo.personalEmail || ""}
                              onChange={(e) => handleInputChange("contactInfo", "personalEmail", e.target.value)}
                              disabled={!isEditing}
                            />
                          </div>
                          <div>
                            <Label htmlFor="phoneFixed">Teléfono Fijo</Label>
                            <Input
                              id="phoneFixed"
                              value={employee.contactInfo.phoneFixed || ""}
                              onChange={(e) => handleInputChange("contactInfo", "phoneFixed", e.target.value)}
                              disabled={!isEditing}
                            />
                          </div>
                          <div>
                            <Label htmlFor="phoneMobile">Teléfono Móvil</Label>
                            <Input
                              id="phoneMobile"
                              value={employee.contactInfo.phoneMobile || ""}
                              onChange={(e) => handleInputChange("contactInfo", "phoneMobile", e.target.value)}
                              disabled={!isEditing}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {activeInfoTrabajadorSubTab === "laboral" && (
                      <div className="space-y-6">
                        <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-200 border-b border-gray-300 dark:border-gray-600 pb-3 mb-5 flex items-center">
                          <Briefcase className="mr-2.5 h-5 w-5 text-gray-700 dark:text-gray-400" />
                          Detalles Laborales
                        </h3>
                        <div className="grid md:grid-cols-2 gap-x-6 gap-y-4">
                          <div>
                            <Label htmlFor="inssNumber">Número de INSS *</Label>
                            <Input
                              id="inssNumber"
                              value={employee.inssNumber}
                              onChange={(e) => handleRootInputChange("inssNumber", e.target.value)}
                              disabled={!isEditing && !isNewEmployee}
                              required={isEditing}
                            />
                          </div>
                          <div>
                            <Label htmlFor="position">Cargo *</Label>
                            <Input
                              id="position-text"
                              value={employee.position}
                              onChange={(e) => handleRootInputChange("position", e.target.value)}
                              disabled={!isEditing}
                              required={isEditing}
                              className="hidden" // Hide if using Select
                            />
                            <Select
                              value={employee.position}
                              onValueChange={(val) => handleRootInputChange("position", val)}
                              disabled={!isEditing}
                            >
                              <SelectTrigger id="position">
                                <SelectValue placeholder="Seleccionar cargo..." />
                              </SelectTrigger>
                              <SelectContent>
                                {filteredPositions.length > 0 ? (
                                  filteredPositions.map((pos) => (
                                    <SelectItem key={pos.id} value={pos.name}>
                                      {pos.name}
                                    </SelectItem>
                                  ))
                                ) : (
                                  <SelectItem value="no_positions" disabled>
                                    No hay cargos para este departamento
                                  </SelectItem>
                                )}
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label htmlFor="department">Departamento *</Label>
                            <Input
                              id="department-text"
                              value={employee.department}
                              onChange={(e) => handleRootInputChange("department", e.target.value)}
                              disabled={!isEditing}
                              required={isEditing}
                              className="hidden" // Hide if using Select
                            />
                            <Select
                              value={employee.department}
                              onValueChange={(val) => {
                                handleRootInputChange("department", val)
                                handleRootInputChange("position", "") // Clear position when department changes
                              }}
                              disabled={!isEditing}
                            >
                              <SelectTrigger id="department">
                                <SelectValue placeholder="Seleccionar departamento..." />
                              </SelectTrigger>
                              <SelectContent>
                                {departments.map((dept) => (
                                  <SelectItem key={dept.id} value={dept.name}>
                                    {dept.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label htmlFor="hireDate">Fecha de Ingreso *</Label>
                            <Input
                              type="date"
                              id="hireDate"
                              value={employee.hireDate}
                              onChange={(e) => handleRootInputChange("hireDate", e.target.value)}
                              disabled={!isEditing}
                              required={isEditing}
                            />
                          </div>
                          <div>
                            <Label>Antigüedad</Label>
                            <Input value={calculateAntiguedad()} disabled />
                          </div>
                          <div>
                            <Label htmlFor="employmentStatus">Estado Actual</Label>
                            <Select
                              value={employee.employmentStatus}
                              onValueChange={(val) => handleRootInputChange("employmentStatus", val)}
                              disabled={!isEditing}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Activo">Activo</SelectItem>
                                <SelectItem value="Inactivo">Inactivo</SelectItem>
                                <SelectItem value="Licencia">Licencia</SelectItem>
                                <SelectItem value="Terminado">Terminado</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="infoEstudios" className="mt-4">
            <Card>
              <CardHeader>
                <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">Información de Estudios</h2>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <Label htmlFor="educationLevel">Nivel Académico</Label>
                  <Select
                    value={employee.academicInfo?.educationLevel}
                    onValueChange={(val) => handleInputChange("academicInfo", "educationLevel", val)}
                    disabled={!isEditing}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccionar..." />
                    </SelectTrigger>
                    <SelectContent>
                      {staticEducationLevelOptions.map((level) => (
                        <SelectItem key={level.id} value={level.name}>
                          {level.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-3">
                  <h4 className="font-medium text-gray-700 dark:text-gray-300">Diplomas</h4>
                  {employee.academicInfo?.diplomas && employee.academicInfo.diplomas.length > 0 && (
                    <ul className="space-y-2">
                      {employee.academicInfo.diplomas.map((diploma, idx) => (
                        <li
                          key={diploma.id || idx}
                          className="flex items-center justify-between p-2 border rounded-md bg-gray-50 dark:bg-gray-800/30"
                        >
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <FileText className="h-5 w-5 text-gray-500 dark:text-gray-400 shrink-0" />
                            <div className="truncate">
                              <span
                                className="text-sm font-medium text-gray-700 dark:text-gray-200 hover:underline truncate cursor-pointer"
                                title={diploma.name}
                                onClick={() => openPdfInViewer(diploma)}
                              >
                                {diploma.name}
                              </span>
                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                {formatFileSize(diploma.size)} - {formatDate(diploma.uploadDate)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center">
                            {diploma.type === "application/pdf" ? (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
                                onClick={() => openPdfInViewer(diploma)}
                                title="Ver PDF"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            ) : (
                              diploma.url && (
                                <a href={diploma.url} target="_blank" rel="noopener noreferrer" title="Abrir archivo">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
                                  >
                                    <Eye className="h-4 w-4" />
                                  </Button>
                                </a>
                              )
                            )}
                            {isEditing && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-red-500 hover:text-red-700 dark:hover:text-red-400"
                                onClick={() => handleRemoveDiploma(diploma.id, idx)}
                                disabled={!isEditing}
                              >
                                <Trash2 className="h-4 w-4" />
                                <span className="sr-only">Eliminar diploma</span>
                              </Button>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                  {isEditing &&
                    renderFileUploadButton(
                      (file) => handleFileChange(file, "diploma"),
                      undefined,
                      "Cargar Diploma",
                      PlusCircle,
                      !isEditing,
                    )}
                </div>
                <div className="space-y-3">
                  <h4 className="font-medium text-gray-700 dark:text-gray-300">Certificaciones</h4>
                  {employee.academicInfo?.certifications && employee.academicInfo.certifications.length > 0 && (
                    <div className="space-y-4">
                      {employee.academicInfo.certifications.map((cert, idx) => (
                        <Card key={cert.id || idx} className="p-3 bg-gray-50 dark:bg-gray-800/30">
                          <div className="grid gap-2">
                            <div>
                              <Label htmlFor={`certName-${idx}`}>Nombre Certificación</Label>
                              <Input
                                id={`certName-${idx}`}
                                value={cert.name}
                                onChange={(e) =>
                                  handleListInputChange("academicInfo.certifications", idx, "name", e.target.value)
                                }
                                disabled={!isEditing}
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <Label htmlFor={`certInstitution-${idx}`}>Institución</Label>
                                <Input
                                  id={`certInstitution-${idx}`}
                                  value={cert.institution || ""}
                                  onChange={(e) =>
                                    handleListInputChange(
                                      "academicInfo.certifications",
                                      idx,
                                      "institution",
                                      e.target.value,
                                    )
                                  }
                                  disabled={!isEditing}
                                />
                              </div>
                              <div>
                                <Label htmlFor={`certDate-${idx}`}>Fecha</Label>
                                <Input
                                  type="date"
                                  id={`certDate-${idx}`}
                                  value={cert.date || ""}
                                  onChange={(e) =>
                                    handleListInputChange("academicInfo.certifications", idx, "date", e.target.value)
                                  }
                                  disabled={!isEditing}
                                />
                              </div>
                            </div>
                            {cert.file ? (
                              <div className="flex items-center justify-between p-2 border rounded-md bg-white dark:bg-gray-700/50 mt-1">
                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                  <Paperclip className="h-5 w-5 text-gray-500 dark:text-gray-400 shrink-0" />
                                  <div className="truncate">
                                    <span
                                      className="text-sm font-medium text-gray-700 dark:text-gray-200 hover:underline truncate cursor-pointer"
                                      title={cert.file.name}
                                      onClick={() => cert.file && openPdfInViewer(cert.file)}
                                    >
                                      {cert.file.name}
                                    </span>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">
                                      {formatFileSize(cert.file.size)} - {formatDate(cert.file.uploadDate)}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center">
                                  {cert.file?.type === "application/pdf" ? (
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
                                      onClick={() => openPdfInViewer(cert.file!)}
                                      title="Ver PDF"
                                    >
                                      <Eye className="h-4 w-4" />
                                    </Button>
                                  ) : (
                                    cert.file?.url && (
                                      <a
                                        href={cert.file.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        title="Abrir archivo"
                                      >
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="icon"
                                          className="h-8 w-8 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
                                        >
                                          <Eye className="h-4 w-4" />
                                        </Button>
                                      </a>
                                    )
                                  )}
                                  {isEditing && (
                                    <>
                                      {renderFileUploadButton(
                                        (file) => handleFileChange(file, "certificationFile", idx),
                                        undefined,
                                        "",
                                        Edit,
                                        !isEditing,
                                      )}
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-red-500 hover:text-red-700 dark:hover:text-red-400"
                                        onClick={() => handleRemoveCertificationFile(idx)}
                                        disabled={!isEditing}
                                      >
                                        <X className="h-4 w-4" />
                                        <span className="sr-only">Quitar archivo</span>
                                      </Button>
                                    </>
                                  )}
                                </div>
                              </div>
                            ) : (
                              isEditing &&
                              renderFileUploadButton(
                                (file) => handleFileChange(file, "certificationFile", idx),
                                undefined,
                                "Adjuntar Archivo",
                                Paperclip,
                                !isEditing,
                              )
                            )}
                          </div>
                          {isEditing && (
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              className="mt-2"
                              onClick={() => handleRemoveListItem("academicInfo.certifications", idx)}
                              disabled={!isEditing}
                            >
                              <Trash2 className="h-4 w-4 mr-1" /> Eliminar Certificación
                            </Button>
                          )}
                        </Card>
                      ))}
                    </div>
                  )}
                  {isEditing && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        handleAddListItem("academicInfo.certifications", {
                          id: uuidv4(),
                          name: "",
                          institution: "",
                          date: "",
                          file: undefined,
                        })
                      }
                      disabled={!isEditing}
                    >
                      <PlusCircle className="h-4 w-4 mr-2" /> Agregar Certificación
                    </Button>
                  )}
                </div>
                <div>
                  <Label htmlFor="specializations">Especializaciones (separadas por coma)</Label>
                  <Input
                    id="specializations"
                    value={employee.academicInfo?.specializations?.join(", ") || ""}
                    onChange={(e) =>
                      handleInputChange(
                        "academicInfo",
                        "specializations",
                        e.target.value.split(",").map((s) => s.trim()),
                      )
                    }
                    disabled={!isEditing}
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="datosFamiliares" className="mt-4">
            <Card>
              <CardHeader>
                <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">Datos Familiares</h2>
              </CardHeader>
              <CardContent>{renderFamilyMembersTable()}</CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="infoSalud" className="mt-4">
            <Card>
              <CardHeader>
                <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">Información de Salud</h2>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {healthConditionCategories.map((category) => (
                    <div key={category.id} className="space-y-3 p-4 border rounded-lg bg-muted/20">
                      <h4 className="font-semibold text-md text-primary flex items-center">
                        <Stethoscope className="h-5 w-5 mr-2 text-primary/80" />
                        {category.name}
                      </h4>
                      <div className="space-y-2 pl-2">
                        {category.conditions.map((condition) => (
                          <div key={condition} className="flex items-center space-x-2">
                            <Checkbox
                              id={`health-${category.id}-${condition.replace(/\s+/g, "-")}`}
                              checked={(employee.healthInfo?.selectedConditions || []).includes(condition)}
                              onCheckedChange={(checked) => handleHealthConditionChange(condition, checked)}
                              disabled={!isEditing}
                            />
                            <Label
                              htmlFor={`health-${category.id}-${condition.replace(/\s+/g, "-")}`}
                              className="text-sm font-normal"
                            >
                              {condition}
                            </Label>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t mt-6">
                  <Label htmlFor="otherConditions">Otras Condiciones (no listadas)</Label>
                  <Textarea
                    id="otherConditions"
                    value={employee.healthInfo?.otherConditions || ""}
                    onChange={(e) => handleInputChange("healthInfo", "otherConditions", e.target.value)}
                    disabled={!isEditing}
                    placeholder="Especifique otras condiciones médicas relevantes..."
                  />
                </div>

                <div className="pt-4 border-t mt-6">
                  <Label htmlFor="physicalRestrictions">Restricciones Físicas o de Horario</Label>
                  <Textarea
                    id="physicalRestrictions"
                    value={employee.healthInfo?.physicalRestrictions || ""}
                    onChange={(e) => handleInputChange("healthInfo", "physicalRestrictions", e.target.value)}
                    disabled={!isEditing}
                    placeholder="Especifique restricciones físicas, alergias importantes, o consideraciones de horario..."
                  />
                </div>

                <div className="pt-4 border-t mt-6 space-y-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="hasMedicalInsurance"
                      checked={!!employee.healthInfo?.hasMedicalInsurance}
                      onCheckedChange={(checked) => handleInputChange("healthInfo", "hasMedicalInsurance", checked)}
                      disabled={!isEditing}
                    />
                    <Label htmlFor="hasMedicalInsurance" className="text-sm font-medium">
                      Tiene Seguro Médico
                    </Label>
                  </div>
                  {employee.healthInfo?.hasMedicalInsurance && (
                    <div className="grid md:grid-cols-2 gap-4 pl-6">
                      <div>
                        <Label htmlFor="insurancePolicyNumber">Número de Póliza</Label>
                        <Input
                          id="insurancePolicyNumber"
                          value={employee.healthInfo?.insurancePolicyNumber || ""}
                          onChange={(e) => handleInputChange("healthInfo", "insurancePolicyNumber", e.target.value)}
                          disabled={!isEditing}
                        />
                      </div>
                      <div>
                        <Label htmlFor="insuranceProvider">Proveedor de Seguro</Label>
                        <Input
                          id="insuranceProvider-text"
                          value={employee.healthInfo?.insuranceProvider || ""}
                          onChange={(e) => handleInputChange("healthInfo", "insuranceProvider", e.target.value)}
                          disabled={!isEditing}
                          className="hidden" // Hide if using Select
                        />
                        <Select
                          value={employee.healthInfo?.insuranceProvider || ""}
                          onValueChange={(val) => handleInputChange("healthInfo", "insuranceProvider", val)}
                          disabled={!isEditing}
                        >
                          <SelectTrigger id="insuranceProvider">
                            <SelectValue placeholder="Seleccionar..." />
                          </SelectTrigger>
                          <SelectContent>
                            {insuranceProviders.map((ip) => (
                              <SelectItem key={ip.id} value={ip.name}>
                                {ip.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="beneficios" className="mt-4">
            <Card>
              <CardHeader>
                <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">Beneficios del Empleado</h2>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Beneficio de Lentes - Existing Section */}
                <div className="space-y-4 p-4 border rounded-lg bg-muted/20">
                  <h4 className="font-medium text-gray-700 dark:text-gray-300">Beneficio de Lentes</h4>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="hasEyeglassesBenefit"
                      checked={!!employee.benefits?.hasEyeglassesBenefit}
                      onCheckedChange={(checked) => handleInputChange("benefits", "hasEyeglassesBenefit", checked)}
                      disabled={!isEditing}
                    />
                    <Label htmlFor="hasEyeglassesBenefit" className="text-sm font-normal">
                      Posee beneficio de lentes
                    </Label>
                  </div>
                  {employee.benefits?.hasEyeglassesBenefit && (
                    <div className="grid md:grid-cols-2 gap-4 pl-6 pt-2">
                      <div>
                        <Label htmlFor="eyeglassesBenefitAmount">Monto/Equivalente del Gasto (C$)</Label>
                        <Input
                          type="number"
                          id="eyeglassesBenefitAmount"
                          value={employee.benefits?.eyeglassesBenefitAmount || ""}
                          onChange={(e) =>
                            handleInputChange(
                              "benefits",
                              "eyeglassesBenefitAmount",
                              Number.parseFloat(e.target.value) || 0,
                            )
                          }
                          disabled={!isEditing}
                          placeholder="Ej: 1500"
                        />
                      </div>
                      <div>
                        <Label htmlFor="eyeglassesBenefitFrequency">Frecuencia del Beneficio/Descuento</Label>
                        <Select
                          value={employee.benefits?.eyeglassesBenefitFrequency}
                          onValueChange={(val) => handleInputChange("benefits", "eyeglassesBenefitFrequency", val)}
                          disabled={!isEditing}
                        >
                          <SelectTrigger id="eyeglassesBenefitFrequency">
                            <SelectValue placeholder="Seleccionar frecuencia..." />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Única Vez">Única Vez</SelectItem>
                            <SelectItem value="Mensual">Mensual</SelectItem>
                            <SelectItem value="Anual">Anual</SelectItem>
                            <SelectItem value="Otro">Otro (especificar)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      {employee.benefits?.eyeglassesBenefitFrequency === "Otro" && (
                        <div className="md:col-span-2">
                          <Label htmlFor="eyeglassesBenefitDetails">Detalles Adicionales (Frecuencia/Descuento)</Label>
                          <Textarea
                            id="eyeglassesBenefitDetails"
                            value={employee.benefits?.eyeglassesBenefitDetails || ""}
                            onChange={(e) => handleInputChange("benefits", "eyeglassesBenefitDetails", e.target.value)}
                            disabled={!isEditing}
                            placeholder="Especifique detalles como 'Al cumplir 6 meses', 'Descuento en 2 cuotas', etc."
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Seguro de Vida */}
                <div className="space-y-4 p-4 border rounded-lg bg-muted/20">
                  <h4 className="font-medium text-gray-700 dark:text-gray-300">Seguro de Vida</h4>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="hasLifeInsurance"
                      checked={!!employee.benefits?.hasLifeInsurance}
                      onCheckedChange={(checked) => handleInputChange("benefits", "hasLifeInsurance", checked)}
                      disabled={!isEditing}
                    />
                    <Label htmlFor="hasLifeInsurance" className="text-sm font-normal">
                      Cuenta con Seguro de Vida
                    </Label>
                  </div>
                  {employee.benefits?.hasLifeInsurance && (
                    <div className="pl-6 pt-2">
                      <Label htmlFor="lifeInsuranceDetails">
                        Detalles del Seguro de Vida (Cobertura, Proveedor, etc.)
                      </Label>
                      <Textarea
                        id="lifeInsuranceDetails"
                        value={employee.benefits?.lifeInsuranceDetails || ""}
                        onChange={(e) => handleInputChange("benefits", "lifeInsuranceDetails", e.target.value)}
                        disabled={!isEditing}
                        placeholder="Especifique detalles sobre la póliza de seguro de vida..."
                      />
                    </div>
                  )}
                </div>

                {/* Bonos y Subsidios */}
                <div className="space-y-4 p-4 border rounded-lg bg-muted/20">
                  <h4 className="font-medium text-gray-700 dark:text-gray-300">Bonos y Subsidios</h4>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="hasProductivityBonus"
                        checked={!!employee.benefits?.hasProductivityBonus}
                        onCheckedChange={(checked) => handleInputChange("benefits", "hasProductivityBonus", checked)}
                        disabled={!isEditing}
                      />
                      <Label htmlFor="hasProductivityBonus" className="text-sm font-normal">
                        Recibe Bono de Productividad
                      </Label>
                    </div>
                    {employee.benefits?.hasProductivityBonus && (
                      <div className="pl-6">
                        <Label htmlFor="productivityBonusDetails">
                          Detalles del Bono de Productividad (Condiciones, Frecuencia)
                        </Label>
                        <Textarea
                          id="productivityBonusDetails"
                          value={employee.benefits?.productivityBonusDetails || ""}
                          onChange={(e) => handleInputChange("benefits", "productivityBonusDetails", e.target.value)}
                          disabled={!isEditing}
                          placeholder="Especifique cómo y cuándo se otorga el bono..."
                        />
                      </div>
                    )}
                  </div>
                  <div className="grid md:grid-cols-2 gap-4 pt-2">
                    <div>
                      <Label htmlFor="foodSubsidyAmount">Subsidio de Alimentación (C$ Mensual)</Label>
                      <Input
                        type="number"
                        id="foodSubsidyAmount"
                        value={employee.benefits?.foodSubsidyAmount || ""}
                        onChange={(e) =>
                          handleInputChange("benefits", "foodSubsidyAmount", Number.parseFloat(e.target.value) || 0)
                        }
                        disabled={!isEditing}
                        placeholder="Ej: 1000"
                      />
                    </div>
                    <div>
                      <Label htmlFor="transportSubsidyAmount">Subsidio de Transporte (C$ Mensual)</Label>
                      <Input
                        type="number"
                        id="transportSubsidyAmount"
                        value={employee.benefits?.transportSubsidyAmount || ""}
                        onChange={(e) =>
                          handleInputChange(
                            "benefits",
                            "transportSubsidyAmount",
                            Number.parseFloat(e.target.value) || 0,
                          )
                        }
                        disabled={!isEditing}
                        placeholder="Ej: 500"
                      />
                    </div>
                  </div>
                </div>

                {/* Desarrollo Profesional */}
                <div className="space-y-4 p-4 border rounded-lg bg-muted/20">
                  <h4 className="font-medium text-gray-700 dark:text-gray-300">Desarrollo Profesional</h4>
                  <div>
                    <Label htmlFor="trainingAndDevelopmentDetails">Oportunidades de Capacitación y Desarrollo</Label>
                    <Textarea
                      id="trainingAndDevelopmentDetails"
                      value={employee.benefits?.trainingAndDevelopmentDetails || ""}
                      onChange={(e) => handleInputChange("benefits", "trainingAndDevelopmentDetails", e.target.value)}
                      disabled={!isEditing}
                      placeholder="Describa programas de capacitación, cursos, certificaciones cubiertas, etc."
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* New Asistencias Tab Content */}
          <TabsContent value="infoAsistencias" className="mt-4">
            <Card>
              <CardHeader>
                <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">
                  Información de Asistencias y Sanciones
                </h2>
              </CardHeader>
              <CardContent className="space-y-8">
                <div>
                  <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center">
                    <CalendarClock className="h-5 w-5 mr-2" /> Registros de Asistencia
                  </h3>
                  {renderAttendanceTable()}
                </div>
                <div className="border-t pt-6">
                  <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center">
                    <ShieldAlert className="h-5 w-5 mr-2" /> Sanciones Disciplinarias
                  </h3>
                  {renderSanctionsTable()}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="infoAdicional" className="mt-4">
            <Card>
              <CardHeader>
                <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">Información Adicional</h2>
              </CardHeader>
              <CardContent className="space-y-6">
                <section>
                  <h3 className="text-lg font-medium text-gray-700 dark:text-gray-300 mb-2">Contrato</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="contractStatus">Estado del Contrato</Label>
                      <Select
                        value={employee.contractInfo?.status}
                        onValueChange={(val) => handleInputChange("contractInfo", "status", val)}
                        disabled={!isEditing}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Seleccionar..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Activo">Activo</SelectItem>
                          <SelectItem value="Vencido">Vencido</SelectItem>
                          <SelectItem value="Renovado">Renovado</SelectItem>
                          <SelectItem value="Terminado">Terminado</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="contractType">Tipo de Contrato</Label>
                      <Select
                        value={employee.contractInfo?.type}
                        onValueChange={(val) => handleInputChange("contractInfo", "type", val)}
                        disabled={!isEditing}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Seleccionar..." />
                        </SelectTrigger>
                        <SelectContent>
                          {contractTypes.map((ct) => (
                            <SelectItem key={ct.id} value={ct.name}>
                              {ct.name}
                            </SelectItem>
                          ))}
                          <SelectItem value="Otro">Otro (especificar)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {employee.contractInfo?.contractDocument && (
                      <Button type="button" onClick={() => openPdfInViewer(employee.contractInfo.contractDocument!)}>
                        Ver Contrato
                      </Button>
                    )}
                  </div>
                </section>
                <section>
                  <h3 className="text-lg font-medium text-gray-700 dark:text-gray-300 mb-2">Notas Adicionales</h3>
                  <div>
                    <Label htmlFor="additionalNotes">Notas o Comentarios Adicionales</Label>
                    <Textarea
                      id="additionalNotes"
                      value={employee.additionalInfo?.notes || ""}
                      onChange={(e) => handleInputChange("additionalInfo", "notes", e.target.value)}
                      disabled={!isEditing}
                      placeholder="Información adicional relevante sobre el empleado..."
                    />
                  </div>
                </section>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
        <section className="border-t pt-6">
          <h3 className="text-lg font-medium text-gray-700 dark:text-gray-300 mb-3">Historial de Cambios</h3>
          {/* Implementar lógica para mostrar el historial de cambios */}
          <p className="text-sm text-gray-500 dark:text-gray-400">
            El historial de cambios estará disponible una vez que se guarden las modificaciones.
          </p>
        </section>

        <div className="flex justify-end mt-6">
          {isEditing ? (
            <>
              <Button type="button" variant="outline" onClick={handleCancelEdit}>
                <XCircle className="mr-2 h-4 w-4" /> Cancelar
              </Button>
              <Button type="submit" disabled={isLoading}>
                <Save className="mr-2 h-4 w-4" /> {isLoading ? "Guardando..." : "Guardar"}
              </Button>
            </>
          ) : (
            <Button
              type="button"
              onClick={() => {
                setIsEditing(true)
              }}
            >
              <Edit className="mr-2 h-4 w-4" /> Editar
            </Button>
          )}
        </div>
      </form>
      <LocalPdfViewer
        isOpen={isPdfViewerOpen}
        onClose={closePdfViewer}
        fileBlob={viewingPdfBlob}
        fileName={viewingPdfName}
      />
    </>
  )
}

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

interface LocalPdfViewerProps {
  isOpen: boolean
  onClose: () => void
  fileBlob: Blob | undefined
  fileName: string | undefined
}

const LocalPdfViewer: React.FC<LocalPdfViewerProps> = ({ isOpen, onClose, fileBlob, fileName }) => {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null)

  useEffect(() => {
    if (fileBlob) {
      const url = URL.createObjectURL(fileBlob)
      setPdfUrl(url)
      return () => URL.revokeObjectURL(url) // Cleanup on unmount
    } else {
      setPdfUrl(null)
    }
  }, [fileBlob])

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[80%] md:max-w-[70%] lg:max-w-[60%] xl:max-w-[50%]">
        <DialogHeader>
          <DialogTitle>Visualización de PDF</DialogTitle>
          <DialogDescription>{fileName || "Documento PDF"}</DialogDescription>
        </DialogHeader>
        {pdfUrl ? (
          <iframe src={pdfUrl} width="100%" height="600px" title="Visor de PDF" />
        ) : (
          <p>No se puede cargar el PDF.</p>
        )}
      </DialogContent>
    </Dialog>
  )
}
