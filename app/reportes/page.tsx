"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Download, FileText, FileSpreadsheet } from 'lucide-react'
import { useToast } from "@/components/ui/use-toast"
import { initDB, getAllEmployees, type Employee } from "@/lib/db"
import { formatDate, getAntiguedad, calculateAge } from "@/lib/utils"
import * as XLSX from "xlsx"
import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"

export default function ReportesPage() {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isGeneratingExcel, setIsGeneratingExcel] = useState(false)
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    const fetchEmployeesData = async () => {
      setIsLoading(true)
      try {
        await initDB()
        const allEmployees = await getAllEmployees()
        setEmployees(allEmployees)
      } catch (error) {
        console.error("Error fetching employees for reports:", error)
        toast({
          title: "Error de Carga",
          description: "No se pudieron cargar los datos de los empleados para los reportes.",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }
    fetchEmployeesData()
  }, [toast])

  const prepareReportData = (employeeList: Employee[]) => {
    return employeeList.map((emp) => ({
      ID: emp.id ?? "N/A",
      "Nombre Completo": `${emp.personalInfo.firstName} ${emp.personalInfo.lastName}`,
      Cédula: emp.personalInfo.cedula || "N/A",
      "N° INSS": emp.inssNumber || "N/A",
      Cargo: emp.position || "N/A",
      Departamento: emp.department || "N/A",
      "Fecha Ingreso": formatDate(emp.hireDate),
      Antigüedad: getAntiguedad(emp.hireDate).text,
      "Estado Laboral": emp.employmentStatus || "N/A",
      "Email Institucional": emp.contactInfo.institutionalEmail || "N/A",
      "Teléfono Móvil": emp.contactInfo.phoneMobile || "N/A",
      "Fecha Nacimiento": formatDate(emp.personalInfo.birthDate),
      Edad: calculateAge(emp.personalInfo.birthDate),
      Sexo: emp.personalInfo.gender || "N/A",
      "Estado Civil": emp.personalInfo.maritalStatus || "N/A",
      "Dirección Actual": emp.personalInfo.currentAddress || "N/A",
      "Tipo Contrato": emp.contractInfo?.type || "N/A",
      "Nivel Académico": emp.academicInfo?.educationLevel || "N/A",
      "Proveedor Seguro Médico": emp.healthInfo?.insuranceProvider || "N/A",
    }))
  }

  const handleExportExcel = () => {
    if (employees.length === 0) {
      toast({ title: "Sin Datos", description: "No hay empleados para exportar.", variant: "default" })
      return
    }
    setIsGeneratingExcel(true)
    try {
      const reportData = prepareReportData(employees)
      const worksheet = XLSX.utils.json_to_sheet(reportData)
      const workbook = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(workbook, worksheet, "Empleados")

      const colWidths = Object.keys(reportData[0] || {}).map((key) => ({
        wch: Math.max(key.length, ...reportData.map((row: any) => (row[key]?.toString() ?? "").length)) + 2,
      }))
      worksheet["!cols"] = colWidths

      // Generate Excel file content as an array buffer
      const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" })

      // Create a Blob from the array buffer
      const data = new Blob([excelBuffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8" })

      // Create a link element, set its href to the blob URL, and trigger a download
      const downloadUrl = URL.createObjectURL(data)
      const link = document.createElement("a")
      link.href = downloadUrl
      link.download = `Reporte_Empleados_${formatDate(new Date().toISOString(), { year: "numeric", month: "2-digit", day: "2-digit" }).replace(/\//g, "-")}.xlsx`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(downloadUrl) // Clean up the object URL

      toast({ title: "Exportación Exitosa", description: "Reporte de empleados generado en Excel." })
    } catch (error) {
      console.error("Error generating Excel report:", error)
      toast({
        title: "Error de Exportación",
        description: `No se pudo generar el reporte en Excel. ${error instanceof Error ? error.message : String(error)}`,
        variant: "destructive",
      })
    } finally {
      setIsGeneratingExcel(false)
    }
  }

  const handleExportPdf = () => {
    if (employees.length === 0) {
      toast({ title: "Sin Datos", description: "No hay empleados para exportar.", variant: "default" })
      return
    }
    setIsGeneratingPdf(true)
    try {
      const doc = new jsPDF({ orientation: "landscape" })
      const reportData = prepareReportData(employees)

      const tableColumn = Object.keys(reportData[0] || {})
      const tableRows = reportData.map((row) => Object.values(row))

      doc.setFontSize(18)
      doc.text("Reporte General de Empleados", 14, 20)
      doc.setFontSize(10)
      doc.text(
        `Generado el: ${formatDate(new Date().toISOString(), { dateStyle: "full", timeStyle: "short" })}`,
        14,
        28,
      )
      doc.text(`Total de Empleados: ${employees.length}`, doc.internal.pageSize.getWidth() - 14, 28, { align: "right" })

      autoTable(doc, {
        head: [tableColumn],
        body: tableRows,
        startY: 35,
        theme: "grid",
        headStyles: { fillColor: [22, 160, 133], textColor: 255, fontStyle: "bold" },
        styles: { fontSize: 7, cellPadding: 1.5, overflow: "linebreak" },
        columnStyles: {
          1: { cellWidth: 35 },
        },
        didDrawPage: (data: any) => {
          const pageCount = doc.internal.pages.length 
          doc.setFontSize(8)
          doc.text(
            `Página ${data.pageNumber} de ${pageCount > 1 ? pageCount - 1 : 1}`,
            data.settings.margin.left,
            doc.internal.pageSize.height - 10,
          )
        },
      })

      doc.save(
        `Reporte_Empleados_${formatDate(new Date().toISOString(), { year: "numeric", month: "2-digit", day: "2-digit" }).replace(/\//g, "-")}.pdf`,
      )
      toast({ title: "Exportación Exitosa", description: "Reporte de empleados generado en PDF." })
    } catch (error) {
      console.error("Error generating PDF report:", error)
      toast({
        title: "Error de Exportación",
        description: `No se pudo generar el reporte en PDF. ${error instanceof Error ? error.message : String(error)}`,
        variant: "destructive",
      })
    } finally {
      setIsGeneratingPdf(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Generación de Reportes</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="h-6 w-6" /> Reporte de Lista de Empleados
          </CardTitle>
          <CardDescription>
            Exporta la lista completa de empleados con su información detallada a formatos Excel o PDF.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isLoading ? (
            <p className="text-center text-muted-foreground py-8">Cargando datos de empleados...</p>
          ) : employees.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No hay empleados registrados para generar reportes.
            </p>
          ) : (
            <div className="flex flex-col sm:flex-row gap-4">
              <Button
                onClick={handleExportExcel}
                disabled={isGeneratingExcel || isGeneratingPdf}
                className="w-full sm:w-auto"
              >
                <FileSpreadsheet className="mr-2 h-4 w-4" />
                {isGeneratingExcel ? "Generando Excel..." : "Exportar a Excel"}
              </Button>
              <Button
                onClick={handleExportPdf}
                disabled={isGeneratingPdf || isGeneratingExcel}
                className="w-full sm:w-auto"
              >
                <FileText className="mr-2 h-4 w-4" />
                {isGeneratingPdf ? "Generando PDF..." : "Exportar a PDF"}
              </Button>
            </div>
          )}
          <p className="text-sm text-muted-foreground pt-2">
            Los reportes incluirán información personal, de contacto, laboral y académica básica de todos los empleados
            activos e inactivos.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
