"use client"

import { useEffect, useState, useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { BarChart, PieChartIcon as PieIcon, Users, DollarSign, TrendingUp, UserCheck } from "lucide-react"
import {
  ResponsiveContainer,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  Line,
  Pie,
  Cell,
  PieChart as RechartsPieChart, // Alias to avoid conflict with lucide icon
  BarChart as RechartsBarChart, // Alias
  LineChart as RechartsLineChart, // Alias
} from "recharts"
import { initDB, getAllEmployees, type Employee } from "@/lib/db"
import { useToast } from "@/components/ui/use-toast"

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884D8", "#82CA9D"]

interface DepartmentData {
  name: string
  count: number
}

interface StatusData {
  name: string
  value: number
  [key: string]: string | number
}

interface HiringTrendData {
  month: string
  hires: number
}

export default function DashboardPage() {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const { toast } = useToast()

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true)
      try {
        await initDB()
        const allEmployees = await getAllEmployees()
        setEmployees(allEmployees)
      } catch (error) {
        console.error("Error fetching employees for dashboard:", error)
        toast({
          title: "Error de Carga",
          description: "No se pudieron cargar los datos de los empleados para el dashboard.",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }
    fetchData()
  }, [toast])

  const totalEmployees = useMemo(() => employees.length, [employees])

  const newHiresThisMonth = useMemo(() => {
    const today = new Date()
    const currentMonth = today.getMonth()
    const currentYear = today.getFullYear()
    return employees.filter((emp) => {
      if (!emp.hireDate) return false
      const hireDate = new Date(emp.hireDate)
      return hireDate.getMonth() === currentMonth && hireDate.getFullYear() === currentYear
    }).length
  }, [employees])

  const departmentDistribution: DepartmentData[] = useMemo(() => {
    const counts: Record<string, number> = {}
    employees.forEach((emp) => {
      const dept = emp.department || "Sin Departamento"
      counts[dept] = (counts[dept] || 0) + 1
    })
    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
  }, [employees])

  const employmentStatusDistribution: StatusData[] = useMemo(() => {
    const counts: Record<string, number> = {}
    employees.forEach((emp) => {
      const status = emp.employmentStatus || "Desconocido"
      counts[status] = (counts[status] || 0) + 1
    })
    return Object.entries(counts).map(([name, value]) => ({ name, value }))
  }, [employees])

  const hiringTrendLast6Months: HiringTrendData[] = useMemo(() => {
    const trend: Record<string, number> = {}
    const monthNames = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]
    const today = new Date()

    for (let i = 5; i >= 0; i--) {
      const date = new Date(today.getFullYear(), today.getMonth() - i, 1)
      const monthKey = `${monthNames[date.getMonth()]} ${date.getFullYear().toString().slice(-2)}`
      trend[monthKey] = 0
    }

    employees.forEach((emp) => {
      if (!emp.hireDate) return
      const hireDate = new Date(emp.hireDate)
      const sixMonthsAgo = new Date(today.getFullYear(), today.getMonth() - 5, 1)
      sixMonthsAgo.setHours(0, 0, 0, 0)

      if (hireDate >= sixMonthsAgo && hireDate <= today) {
        const monthKey = `${monthNames[hireDate.getMonth()]} ${hireDate.getFullYear().toString().slice(-2)}`
        if (trend[monthKey] !== undefined) {
          trend[monthKey]++
        }
      }
    })
    return Object.entries(trend).map(([month, hires]) => ({ month, hires }))
  }, [employees])

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard General</h1>
        <p className="text-muted-foreground">Cargando datos...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Dashboard General</h1>
      <p className="text-muted-foreground">Visualiza métricas clave y estadísticas del sistema de RRHH.</p>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Empleados</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalEmployees}</div>
            {/* <p className="text-xs text-muted-foreground">+5% desde el mes pasado (placeholder)</p> */}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Nuevas Contrataciones (Este Mes)</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{newHiresThisMonth}</div>
            {/* <p className="text-xs text-muted-foreground">+12% desde el mes pasado (placeholder)</p> */}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Costo de Nómina (Estimado)</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">N/A</div>
            <p className="text-xs text-muted-foreground">Cálculo de nómina pendiente</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart className="h-5 w-5" /> Distribución por Departamento
            </CardTitle>
            <CardDescription>Número de empleados en cada departamento.</CardDescription>
          </CardHeader>
          <CardContent className="h-[350px] pt-4">
            {departmentDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <RechartsBarChart data={departmentDistribution} margin={{ top: 5, right: 20, left: -20, bottom: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" angle={-30} textAnchor="end" interval={0} style={{ fontSize: "12px" }} />
                  <YAxis allowDecimals={false} />
                  <RechartsTooltip />
                  <Bar dataKey="count" fill="#8884d8" name="Empleados" />
                </RechartsBarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-muted-foreground text-center pt-10">No hay datos de departamento para mostrar.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" /> Tendencia de Contratación (Últ. 6 Meses)
            </CardTitle>
            <CardDescription>Nuevas contrataciones mes a mes.</CardDescription>
          </CardHeader>
          <CardContent className="h-[350px] pt-4">
            {hiringTrendLast6Months.some((d) => d.hires > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <RechartsLineChart data={hiringTrendLast6Months} margin={{ top: 5, right: 20, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" style={{ fontSize: "12px" }} />
                  <YAxis allowDecimals={false} />
                  <RechartsTooltip />
                  <Legend />
                  <Line type="monotone" dataKey="hires" stroke="#82ca9d" name="Nuevos Empleados" activeDot={{ r: 8 }} />
                </RechartsLineChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-muted-foreground text-center pt-10">
                No hay datos de contratación recientes para mostrar.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PieIcon className="h-5 w-5" /> Distribución por Estado Laboral
          </CardTitle>
          <CardDescription>Proporción de empleados activos, inactivos, etc.</CardDescription>
        </CardHeader>
        <CardContent className="h-[350px] flex items-center justify-center pt-4">
          {employmentStatusDistribution.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <RechartsPieChart>
                <Pie
                  data={employmentStatusDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(Number(percent ?? 0) * 100).toFixed(0)}%`}
                  outerRadius={120}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {employmentStatusDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip />
                <Legend />
              </RechartsPieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-muted-foreground text-center">No hay datos de estado laboral para mostrar.</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
