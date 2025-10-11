"use client"

import type React from "react"
import { useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import CatalogManager from "@/components/configuracion/catalog-manager"
import type { CatalogType } from "@/lib/db-types"
import { Building, Briefcase, ShieldCheck, FileText } from "lucide-react"

interface CatalogTab {
  value: CatalogType
  label: string
  description: string
  icon: React.ElementType
}

const catalogTabs: CatalogTab[] = [
  {
    value: "department",
    label: "Departamentos",
    description: "Gestiona los departamentos de la empresa.",
    icon: Building,
  },
  { value: "position", label: "Cargos", description: "Define los cargos o puestos de trabajo.", icon: Briefcase },
  {
    value: "insurance_provider",
    label: "Aseguradoras",
    description: "Administra la lista de compañías aseguradoras.",
    icon: ShieldCheck,
  },
  {
    value: "contract_type",
    label: "Tipos de Contrato",
    description: "Gestiona los diferentes tipos de contratos laborales.",
    icon: FileText,
  },
]

export default function CatalogosPage() {
  const [activeTab, setActiveTab] = useState<CatalogType>(catalogTabs[0].value)

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Gestión de Catálogos</h1>
      <p className="text-muted-foreground">
        Administra las listas maestras para Departamentos, Cargos, Aseguradoras y Tipos de Contrato.
      </p>

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as CatalogType)} className="w-full">
        <TabsList className="flex flex-wrap gap-2 justify-start bg-transparent p-0 border-none">
          {catalogTabs.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white dark:bg-gray-900 shadow hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-sm font-medium border border-gray-200 dark:border-gray-700"
            >
              <tab.icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </TabsTrigger>
          ))}
        </TabsList>

        {catalogTabs.map((tab) => (
          <TabsContent key={tab.value} value={tab.value} className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <tab.icon className="h-6 w-6" /> {tab.label}
                </CardTitle>
                <CardDescription>{tab.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <CatalogManager catalogType={tab.value} catalogName={tab.label} />
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}
