"use client"
import EmployeeForm from "@/components/empleados/employee-form"

interface EmployeeDetailPageProps {
  params: { id: string }
}

export default function EmployeeDetailPage({ params }: EmployeeDetailPageProps) {
  const employeeId = params.id === "nuevo" ? undefined : Number.parseInt(params.id, 10)
  const key = params.id || "nuevo" // Unique key for the form

  return <EmployeeForm key={key} employeeId={employeeId} isNewEmployee={params.id === "nuevo"} />
}
