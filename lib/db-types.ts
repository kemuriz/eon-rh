// Define complex types here to keep db.ts cleaner
export interface FileAttachment {
  id: string // Unique ID for the file, e.g., UUID
  name: string
  type: string // MIME type
  size: number
  blob: Blob // The actual file data
  url?: string // Object URL for preview, generated on load
  uploadDate: string
}

export interface ContactInfo {
  institutionalEmail?: string
  personalEmail?: string
  phoneFixed?: string
  phoneMobile?: string
}

export interface PersonalInfo {
  firstName: string
  lastName: string
  cedula?: string
  gender?: string // Now sourced from catalog or free text
  maritalStatus?: string // Now sourced from catalog or free text
  birthDate?: string // ISO YYYY-MM-DD
  currentAddress?: string
}

export interface AcademicInfo {
  diplomas?: FileAttachment[]
  educationLevel?: string // Now sourced from catalog or free text
  specializations?: string[]
  languages?: { language: string; level: "Básico" | "Intermedio" | "Avanzado" | "Nativo" }[]
  certifications?: { id?: string; name: string; institution?: string; date?: string; file?: FileAttachment }[]
}

export interface HealthInfo {
  selectedConditions?: string[] // Array of selected condition names
  otherConditions?: string // For conditions not in the predefined list
  physicalRestrictions?: string
  hasMedicalInsurance?: boolean
  insurancePolicyNumber?: string
  insuranceProvider?: string // Now sourced from catalog or free text
}

export interface FamilyMember {
  id: string // uuid
  fullName: string
  relationship: string // e.g., Esposo/a, Hijo/a, Padre/Madre - could be from catalog
  birthDate?: string
  phone?: string
  isEmergencyContact?: boolean
  identityCode?: string
  address?: string
}

export interface FamilyInfo {
  members?: FamilyMember[]
}

export interface ContractInfo {
  status?: string // Could be from catalog
  type?: string // Now sourced from catalog or free text
  contractDocument?: FileAttachment
  renewalHistory?: {
    id: string // uuid
    renewalDate: string
    newEndDate?: string
    document?: FileAttachment
    notes?: string
  }[]
}

export interface BenefitDetail {
  // Renamed from Benefit to avoid conflict with catalog
  id: string // uuid for this specific assigned benefit instance
  name: string // Could be from benefit_template catalog or free text
  description?: string
  provider?: string // Could be from insurance_provider catalog
  type?: string // Could be from a benefit_type catalog or free text
  coverage?: string
  amount?: number
}
export interface Benefits {
  medicalInsurance?: BenefitDetail
  lifeInsurance?: BenefitDetail
  socialBenefits?: {
    vacationsDaysPerYear?: number
    hasChristmasBonus?: boolean // Aguinaldo
    paysInatec?: boolean // Nicaragua specific
  }
  otherAssignedBenefits?: BenefitDetail[]
  hasEyeglassesBenefit?: boolean
  eyeglassesBenefitAmount?: number
  eyeglassesBenefitFrequency?: "Única Vez" | "Mensual" | "Anual" | "Otro"
  eyeglassesBenefitDetails?: string
  hasLifeInsuranceFlag?: boolean // Differentiates from lifeInsurance object
  lifeInsuranceDetails?: string // Specific details if not using full BenefitDetail object for life insurance
  hasProductivityBonus?: boolean
  productivityBonusDetails?: string
  foodSubsidyAmount?: number
  transportSubsidyAmount?: number
  trainingAndDevelopmentDetails?: string
}

export interface AttendanceRecord {
  id: string // uuid
  date: string // ISO YYYY-MM-DD
  checkIn?: string // HH:mm
  checkOut?: string // HH:mm
  status: string // Now sourced from catalog or free text
  observations?: string
}

export interface Sanction {
  id: string // uuid
  date: string // ISO YYYY-MM-DD
  type: string // Now sourced from catalog or free text
  reason: string
  severity?: "Leve" | "Moderada" | "Grave" // Could be from catalog
  document?: FileAttachment // Optional: for uploading a sanction document
  notes?: string
}

export interface AdditionalInfo {
  notes?: string
}

export interface ChangeHistoryEntry {
  date: string // ISO datetime
  user: string // Simulated: "RRHH User"
  action: string // e.g., "Creación de empleado", "Actualización de Información Personal"
  details?: string // Optional: specific fields changed
}

export interface Employee {
  id?: number // Auto-incremented
  photo?: FileAttachment // Profile picture

  contactInfo: ContactInfo
  personalInfo: PersonalInfo

  inssNumber: string
  position: string // Now sourced from catalog
  department: string // Now sourced from catalog
  hireDate: string
  employmentStatus: string // Could be from catalog

  academicInfo?: AcademicInfo
  familyInfo?: FamilyInfo
  healthInfo?: HealthInfo
  contractInfo?: ContractInfo
  benefits?: Benefits
  attendanceRecords?: AttendanceRecord[]
  sanctions?: Sanction[]
  additionalInfo?: AdditionalInfo

  changeHistory: ChangeHistoryEntry[]
  createdAt: string
  updatedAt: string
}

// Catalog System
export type CatalogType = "department" | "position" | "insurance_provider" | "contract_type"
// Add more as needed

export interface CatalogItem {
  id: string // uuid
  type: CatalogType
  name: string
  description?: string
  isActive?: boolean // To allow disabling options without deleting
  data?: Record<string, any> // For extra type-specific data
  createdAt: string
  updatedAt: string
}
