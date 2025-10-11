import { openDB, type DBSchema, type IDBPDatabase } from "idb"
import type { Employee, FileAttachment, FamilyMember, CatalogItem, CatalogType } from "./db-types"
import { v4 as uuidv4 } from "uuid"

const DB_NAME = "HRManagementDB_SimpleAuth"
const DB_VERSION = 1
const EMPLOYEE_STORE = "employees"
const FILES_STORE = "files"
const CATALOG_ITEMS_STORE = "catalog_items"

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

async function base64ToBlob(base64: string, type = "application/octet-stream"): Promise<Blob> {
  const fetchRes = await fetch(base64)
  return fetchRes.blob()
}

interface HRDB extends DBSchema {
  [EMPLOYEE_STORE]: {
    key: number
    value: Employee
    indexes: { inssNumber: string; department: string; fullName: [string, string]; employmentStatus: string }
  }
  [FILES_STORE]: {
    key: string
    value: FileAttachment
  }
  [CATALOG_ITEMS_STORE]: {
    key: string
    value: CatalogItem
    indexes: { type: CatalogType; type_name: [CatalogType, string] }
  }
}

let db: IDBPDatabase<HRDB> | null = null

export async function initDB(): Promise<IDBPDatabase<HRDB>> {
  if (db) return db
  db = await openDB<HRDB>(DB_NAME, DB_VERSION, {
    upgrade(database, oldVersion, newVersion, transaction) {
      console.log(`Upgrading DB from version ${oldVersion} to ${newVersion} for SimpleAuth schema`)

      if (!database.objectStoreNames.contains(EMPLOYEE_STORE)) {
        const employeeStore = database.createObjectStore(EMPLOYEE_STORE, {
          keyPath: "id",
          autoIncrement: true,
        })
        employeeStore.createIndex("inssNumber", "inssNumber", { unique: true })
        employeeStore.createIndex("department", "department")
        employeeStore.createIndex("fullName", ["personalInfo.lastName", "personalInfo.firstName"])
        employeeStore.createIndex("employmentStatus", "employmentStatus")
        console.log(`Object store ${EMPLOYEE_STORE} created with indexes.`)
      } else {
        // If store exists, check/recreate indexes if necessary (e.g. for schema evolution)
        const employeeStore = transaction.objectStore(EMPLOYEE_STORE)
        if (!employeeStore.indexNames.contains("inssNumber"))
          employeeStore.createIndex("inssNumber", "inssNumber", { unique: true })
        if (!employeeStore.indexNames.contains("department")) employeeStore.createIndex("department", "department")
        if (!employeeStore.indexNames.contains("fullName"))
          employeeStore.createIndex("fullName", ["personalInfo.lastName", "personalInfo.firstName"])
        if (!employeeStore.indexNames.contains("employmentStatus"))
          employeeStore.createIndex("employmentStatus", "employmentStatus")
      }

      if (!database.objectStoreNames.contains(FILES_STORE)) {
        database.createObjectStore(FILES_STORE, { keyPath: "id" })
        console.log(`Object store ${FILES_STORE} created.`)
      }

      if (!database.objectStoreNames.contains(CATALOG_ITEMS_STORE)) {
        const catalogStore = database.createObjectStore(CATALOG_ITEMS_STORE, { keyPath: "id" })
        catalogStore.createIndex("type", "type")
        catalogStore.createIndex("type_name", ["type", "name"], { unique: true })
        console.log(`Object store ${CATALOG_ITEMS_STORE} created with indexes.`)
      } else {
        const catalogStore = transaction.objectStore(CATALOG_ITEMS_STORE)
        if (!catalogStore.indexNames.contains("type")) catalogStore.createIndex("type", "type")
        if (!catalogStore.indexNames.contains("type_name"))
          catalogStore.createIndex("type_name", ["type", "name"], { unique: true })
      }
    },
  })
  console.log("SimpleAuth IndexedDB initialized/upgraded successfully")
  return db
}


export async function addCatalogItem(itemData: Omit<CatalogItem, "id" | "createdAt" | "updatedAt">): Promise<string> {
  const currentDb = await initDB()
  const now = new Date().toISOString()
  const newItem: CatalogItem = {
    ...itemData,
    id: uuidv4(),
    isActive: itemData.isActive === undefined ? true : itemData.isActive,
    createdAt: now,
    updatedAt: now,
  }
  await currentDb.add(CATALOG_ITEMS_STORE, newItem)
  return newItem.id
}

export async function getCatalogItemsByType(type: CatalogType): Promise<CatalogItem[]> {
  const currentDb = await initDB()
  return currentDb.getAllFromIndex(CATALOG_ITEMS_STORE, "type", type)
}

export async function getActiveCatalogItemsByType(type: CatalogType): Promise<CatalogItem[]> {
  const items = await getCatalogItemsByType(type)
  return items.filter((item) => item.isActive)
}

export async function updateCatalogItem(
  id: string,
  updates: Partial<Omit<CatalogItem, "id" | "createdAt">>,
): Promise<void> {
  const currentDb = await initDB()
  const tx = currentDb.transaction(CATALOG_ITEMS_STORE, "readwrite")
  const store = tx.objectStore(CATALOG_ITEMS_STORE)
  const existingItem = await store.get(id)

  if (!existingItem) {
    throw new Error(`Catalog item with ID ${id} not found.`)
  }

  const updatedItem: CatalogItem = {
    ...existingItem,
    ...updates,
    id,
    updatedAt: new Date().toISOString(),
  }
  await store.put(updatedItem)
  await tx.done
}

export async function deleteCatalogItem(id: string): Promise<void> {
  const currentDb = await initDB()
  await currentDb.delete(CATALOG_ITEMS_STORE, id)
}


export async function saveFile(file: File): Promise<FileAttachment> {
  const currentDb = await initDB()
  const fileId = uuidv4()
  const fileAttachment: FileAttachment = {
    id: fileId,
    name: file.name,
    type: file.type,
    size: file.size,
    blob: file,
    uploadDate: new Date().toISOString(),
  }
  await currentDb.put(FILES_STORE, fileAttachment)
  return { ...fileAttachment, url: URL.createObjectURL(fileAttachment.blob) }
}

export async function getFile(fileId: string): Promise<FileAttachment | undefined> {
  const currentDb = await initDB()
  const fileAttachment = await currentDb.get(FILES_STORE, fileId)
  if (fileAttachment && fileAttachment.blob instanceof Blob) {
    const url = URL.createObjectURL(fileAttachment.blob)
    return { ...fileAttachment, url }
  }
  return fileAttachment
}

export async function deleteFileRecord(fileId: string): Promise<void> {
  const currentDb = await initDB()
  await currentDb.delete(FILES_STORE, fileId)
}

// emplados
export async function addEmployee(
  employeeData: Omit<Employee, "id" | "changeHistory" | "createdAt" | "updatedAt">,
): Promise<number> {
  const currentDb = await initDB()
  const now = new Date().toISOString()
  const newEmployee: Employee = {
    ...initialEmployeeState(),
    ...employeeData,
    changeHistory: [
      {
        date: now,
        user: "RRHH User (Local)",
        action: "Creación de Empleado",
      },
    ],
    createdAt: now,
    updatedAt: now,
  } as Employee
  return currentDb.add(EMPLOYEE_STORE, newEmployee)
}

async function populateFileAttachmentUrls(employee: Employee): Promise<Employee> {
  const populatedEmployee = { ...employee }

  if (populatedEmployee.photo?.id && !populatedEmployee.photo.url) {
    const fileData = await getFile(populatedEmployee.photo.id)
    if (fileData) populatedEmployee.photo = fileData
  }
  if (populatedEmployee.contractInfo?.contractDocument?.id && !populatedEmployee.contractInfo.contractDocument.url) {
    const fileData = await getFile(populatedEmployee.contractInfo.contractDocument.id)
    if (fileData) populatedEmployee.contractInfo.contractDocument = fileData
  }
  if (populatedEmployee.academicInfo?.diplomas) {
    populatedEmployee.academicInfo.diplomas = await Promise.all(
      populatedEmployee.academicInfo.diplomas.map(async (diploma) => {
        if (diploma.id && !diploma.url) {
          const fileData = await getFile(diploma.id)
          return fileData || diploma
        }
        return diploma
      }),
    )
  }
  if (populatedEmployee.academicInfo?.certifications) {
    populatedEmployee.academicInfo.certifications = await Promise.all(
      populatedEmployee.academicInfo.certifications.map(async (cert) => {
        if (cert.file?.id && !cert.file.url) {
          const fileData = await getFile(cert.file.id)
          if (fileData) return { ...cert, file: fileData }
        }
        return cert
      }),
    )
  }
  if (populatedEmployee.contractInfo?.renewalHistory) {
    populatedEmployee.contractInfo.renewalHistory = await Promise.all(
      populatedEmployee.contractInfo.renewalHistory.map(async (renewal) => {
        if (renewal.document?.id && !renewal.document.url) {
          const fileData = await getFile(renewal.document.id)
          return fileData ? { ...renewal, document: fileData } : renewal
        }
        return renewal
      }),
    )
  }
  if (populatedEmployee.sanctions) {
    populatedEmployee.sanctions = await Promise.all(
      populatedEmployee.sanctions.map(async (sanction) => {
        if (sanction.document?.id && !sanction.document.url) {
          const fileData = await getFile(sanction.document.id)
          return fileData ? { ...sanction, document: fileData } : sanction
        }
        return sanction
      }),
    )
  }
  return populatedEmployee
}

export async function getEmployeeById(id: number): Promise<Employee | undefined> {
  const currentDb = await initDB()
  const employee = await currentDb.get(EMPLOYEE_STORE, id)
  if (employee) {
    return populateFileAttachmentUrls(employee)
  }
  return undefined
}

export async function getAllEmployees(): Promise<Employee[]> {
  const currentDb = await initDB()
  const employees = await currentDb.getAll(EMPLOYEE_STORE)
  return Promise.all(employees.map((emp) => populateFileAttachmentUrls(emp)))
}

export async function updateEmployee(
  id: number,
  updates: Partial<Omit<Employee, "id" | "changeHistory" | "createdAt" | "updatedAt">>,
  changeAction = "Actualización de Empleado",
): Promise<number> {
  const currentDb = await initDB()
  const tx = currentDb.transaction(EMPLOYEE_STORE, "readwrite")
  const store = tx.objectStore(EMPLOYEE_STORE)
  const existingEmployee = await store.get(id)

  if (!existingEmployee) {
    throw new Error(`Empleado con ID ${id} no encontrado.`)
  }
  const now = new Date().toISOString()
  const updatedEmployee: Employee = {
    ...existingEmployee,
    ...updates,
    contactInfo: { ...existingEmployee.contactInfo, ...updates.contactInfo },
    personalInfo: { ...existingEmployee.personalInfo, ...updates.personalInfo },
    academicInfo: { ...existingEmployee.academicInfo, ...updates.academicInfo },
    familyInfo: {
      ...existingEmployee.familyInfo,
      ...updates.familyInfo,
      members: updates.familyInfo?.members || existingEmployee.familyInfo?.members || [],
    },
    healthInfo: { ...existingEmployee.healthInfo, ...updates.healthInfo },
    contractInfo: {
      ...existingEmployee.contractInfo,
      ...updates.contractInfo,
      renewalHistory: updates.contractInfo?.renewalHistory || existingEmployee.contractInfo?.renewalHistory || [],
    },
    benefits: {
      ...existingEmployee.benefits,
      ...updates.benefits,
      otherAssignedBenefits:
        updates.benefits?.otherAssignedBenefits || existingEmployee.benefits?.otherAssignedBenefits || [],
    },
    attendanceRecords: updates.attendanceRecords || existingEmployee.attendanceRecords || [],
    sanctions: updates.sanctions || existingEmployee.sanctions || [],
    additionalInfo: { ...existingEmployee.additionalInfo, ...updates.additionalInfo },
    id,
    changeHistory: [
      ...(existingEmployee.changeHistory || []),
      { date: now, user: "RRHH User (Local)", action: changeAction },
    ],
    updatedAt: now,
  }
  await store.put(updatedEmployee)
  await tx.done
  return id
}

export async function deleteEmployee(id: number): Promise<void> {
  const currentDb = await initDB()
  const employee = await getEmployeeById(id)

  const fileIdsToDelete: string[] = []
  if (employee?.photo?.id) fileIdsToDelete.push(employee.photo.id)
  if (employee?.contractInfo?.contractDocument?.id) fileIdsToDelete.push(employee.contractInfo.contractDocument.id)
  employee?.academicInfo?.diplomas?.forEach((d) => d.id && fileIdsToDelete.push(d.id))
  employee?.academicInfo?.certifications?.forEach((c) => c.file?.id && fileIdsToDelete.push(c.file.id))
  employee?.contractInfo?.renewalHistory?.forEach((r) => r.document?.id && fileIdsToDelete.push(r.document.id))
  employee?.sanctions?.forEach((s) => s.document?.id && fileIdsToDelete.push(s.document.id))

  for (const fileId of fileIdsToDelete) {
    await deleteFileRecord(fileId)
  }
  await currentDb.delete(EMPLOYEE_STORE, id)
}

// backup
export async function backupData() {
  const currentDb = await initDB()
  const employees = await currentDb.getAll(EMPLOYEE_STORE)
  const files = await currentDb.getAll(FILES_STORE)
  const catalogItems = await currentDb.getAll(CATALOG_ITEMS_STORE)

  const serializableFiles = await Promise.all(
    files.map(async (f) => {
      if (f.blob instanceof Blob) {
        const base64 = await blobToBase64(f.blob)
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { blob, url, ...rest } = f
        return { ...rest, base64 }
      }
      return f
    }),
  )

  const backup = { employees, files: serializableFiles, catalogItems, backupDate: new Date().toISOString() }
  const json = JSON.stringify(backup, null, 2)
  const blob = new Blob([json], { type: "application/json" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `rrhh_backup_simple_${new Date().toISOString().split("T")[0]}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export async function restoreData(file: File): Promise<void> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = async (event) => {
      try {
        if (!event.target?.result) {
          throw new Error("No se pudo leer el archivo de respaldo.")
        }
        const backup = JSON.parse(event.target.result as string)
        const currentDb = await initDB()


        const preparedFiles = []
        if (backup.files && Array.isArray(backup.files)) {
          for (const fileData of backup.files) {
            if (typeof fileData.base64 === "string") {
              const blob = await base64ToBlob(fileData.base64, fileData.type)
              // eslint-disable-next-line @typescript-eslint/no-unused-vars
              const { base64, ...rest } = fileData
              preparedFiles.push({ ...rest, blob })
            } else {
              preparedFiles.push(fileData)
            }
          }
        }

        // Limpiar URLs
        const preparedEmployees = (backup.employees || []).map((employee: Employee) => {
          const cleanEmployee = JSON.parse(JSON.stringify(employee)) // Deep copy
          if (cleanEmployee.photo) delete cleanEmployee.photo.url
          if (cleanEmployee.contractInfo?.contractDocument) delete cleanEmployee.contractInfo.contractDocument.url
          if (cleanEmployee.academicInfo?.diplomas) {
            cleanEmployee.academicInfo.diplomas.forEach((d: any) => {
              if (d) delete d.url
            })
          }
          if (cleanEmployee.academicInfo?.certifications) {
            cleanEmployee.academicInfo.certifications.forEach((c: any) => {
              if (c && c.file) delete c.file.url
            })
          }
          if (cleanEmployee.contractInfo?.renewalHistory) {
            cleanEmployee.contractInfo.renewalHistory.forEach((r: any) => {
              if (r && r.document) delete r.document.url
            })
          }
          if (cleanEmployee.sanctions) {
            cleanEmployee.sanctions.forEach((s: any) => {
              if (s && s.document) delete s.document.url
            })
          }
          return cleanEmployee
        })

        const preparedCatalogItems = backup.catalogItems || []

        // Paso 2: Realizar todas las operaciones de base de datos en una nueva transacción.
        const tx = currentDb.transaction([EMPLOYEE_STORE, FILES_STORE, CATALOG_ITEMS_STORE], "readwrite")
        const employeeStore = tx.objectStore(EMPLOYEE_STORE)
        const fileStore = tx.objectStore(FILES_STORE)
        const catalogStore = tx.objectStore(CATALOG_ITEMS_STORE)

        // Limpiar los almacenes existentes
        await Promise.all([employeeStore.clear(), fileStore.clear(), catalogStore.clear()])

        // Añadir los datos preparados
        for (const pFile of preparedFiles) {
          await fileStore.put(pFile)
        }
        for (const pEmployee of preparedEmployees) {
          await employeeStore.put(pEmployee)
        }
        for (const pCatalogItem of preparedCatalogItems) {
          await catalogStore.put(pCatalogItem)
        }

        await tx.done // Esperar a que la transacción se complete

        alert("Datos restaurados exitosamente. Por favor, recarga la página.")
        resolve()
      } catch (error) {
        console.error("Error restaurando datos:", error)
        alert(
          `Error al restaurar los datos: ${error instanceof Error ? error.message : "Error desconocido."}. Verifica el archivo de respaldo.`,
        )
        reject(error)
      }
    }
    reader.onerror = (error) => {
      console.error("Error leyendo archivo de respaldo:", error)
      alert("Error al leer el archivo de respaldo.")
      reject(error)
    }
    reader.readAsText(file)
  })
}

// Nueva función para limpiar todos los datos
export async function clearAllData(): Promise<void> {
  const currentDb = await initDB()
  const tx = currentDb.transaction([EMPLOYEE_STORE, FILES_STORE, CATALOG_ITEMS_STORE], "readwrite")
  const employeeStore = tx.objectStore(EMPLOYEE_STORE)
  const fileStore = tx.objectStore(FILES_STORE)
  const catalogStore = tx.objectStore(CATALOG_ITEMS_STORE)

  await Promise.all([employeeStore.clear(), fileStore.clear(), catalogStore.clear()])

  await tx.done
  console.log("Todos los datos de la aplicación han sido eliminados de IndexedDB.")
}

export const initialEmployeeState = (): Omit<Employee, "id" | "changeHistory" | "createdAt" | "updatedAt"> => ({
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
    eyeglassesBenefitAmount: 0,
    eyeglassesBenefitFrequency: undefined,
    eyeglassesBenefitDetails: "",
    hasLifeInsuranceFlag: false,
    lifeInsuranceDetails: "",
    hasProductivityBonus: false,
    productivityBonusDetails: "",
    foodSubsidyAmount: 0,
    transportSubsidyAmount: 0,
    trainingAndDevelopmentDetails: "",
  },
  attendanceRecords: [],
  sanctions: [],
  additionalInfo: {},
})

export type { Employee, FileAttachment, FamilyMember, CatalogItem, CatalogType }
import type { AttendanceRecord, Sanction, BenefitDetail } from "./db-types"
export type { AttendanceRecord, Sanction, BenefitDetail }
