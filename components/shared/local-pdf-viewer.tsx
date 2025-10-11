"use client"

import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Download, Loader2, AlertTriangle } from "lucide-react"

interface LocalPdfViewerProps {
  fileBlob?: Blob
  fileName?: string
  isOpen: boolean
  onClose: () => void
}

export default function LocalPdfViewer({ fileBlob, fileName, isOpen, onClose }: LocalPdfViewerProps) {
  const [internalFileUrl, setInternalFileUrl] = useState<string | null>(null)
  const [isLoadingUrl, setIsLoadingUrl] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let url: string | null = null
    if (isOpen && fileBlob) {
      setIsLoadingUrl(true)
      setError(null)
      try {
        url = URL.createObjectURL(fileBlob)
        setInternalFileUrl(url)
      } catch (e) {
        console.error("Error creating object URL:", e)
        setError("No se pudo generar la URL para el archivo.")
        setInternalFileUrl(null)
      }
      setIsLoadingUrl(false)
    } else {
      setInternalFileUrl(null)
      setError(null)
    }

    return () => {
      if (url) {
        URL.revokeObjectURL(url)
      }
      if (internalFileUrl && internalFileUrl !== url) {
        URL.revokeObjectURL(internalFileUrl)
      }
    }
  }, [isOpen, fileBlob, internalFileUrl])

  if (!isOpen) {
    return null
  }

  const handleDownload = () => {
    if (internalFileUrl) {
      const link = document.createElement("a")
      link.href = internalFileUrl
      link.download = fileName || "documento.pdf"
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } else {
      alert("No hay URL disponible para descargar el archivo.")
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(openState) => !openState && onClose()}>
      <DialogContent className="max-w-3xl w-[90vw] h-[90vh] flex flex-col p-0 sm:p-2">
        <DialogHeader className="p-4 border-b">
          <DialogTitle className="truncate">{fileName || "Visor de PDF"}</DialogTitle>
        </DialogHeader>
        <div className="flex-1 p-0 m-0 bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
          {isLoadingUrl && <Loader2 className="h-8 w-8 animate-spin text-gray-500" />}
          {!isLoadingUrl && error && (
            <div className="text-red-500 flex flex-col items-center">
              <AlertTriangle className="h-12 w-12 mb-2" />
              <p>{error}</p>
              <p>Por favor, intente cargar el archivo de nuevo.</p>
            </div>
          )}
          {!isLoadingUrl && !error && internalFileUrl ? (
            <iframe
              src={internalFileUrl}
              title={fileName || "PDF Document"}
              width="100%"
              height="100%"
              style={{ border: "none" }}
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation allow-downloads"
            />
          ) : (
            !isLoadingUrl &&
            !error && <p className="text-gray-500">No hay PDF para mostrar o el archivo no es un PDF válido.</p>
          )}
        </div>
        <DialogFooter className="p-4 border-t">
          <Button
            variant="outline"
            onClick={handleDownload}
            disabled={!internalFileUrl || isLoadingUrl || !!error}
            className="mr-2"
          >
            <Download className="mr-2 h-4 w-4" />
            Descargar PDF
          </Button>
          <Button variant="outline" onClick={onClose}>
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
