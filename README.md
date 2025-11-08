<div align="center">
  <a href="https://nextjs.org">
    <picture>
        <img width="200" height="200" alt="EonRH" src="https://github.com/user-attachments/assets/ac7963d3-be3c-4674-8a11-8aff4ca0b4f3" />
    </picture>
  </a>
  <h1>Eon RH — Sistema RRHH con Almacenamiento Local</h1>

<a href="https://deepwiki.com/kemuriz/eon-rh"><img alt="DeepWiki logo" src="https://deepwiki.com/badge.svg"></a>

</div>

## Descripción

- Aplicación cliente para gestión básica de recursos humanos: empleados, catálogos, reportes y backups.
- Interfaz construida con Next.js (App Router), React + TypeScript y Tailwind CSS. Usa IndexedDB para almacenamiento local y Recharts para gráficas.

## Tecnologías
- Next.js (app router) + React + TypeScript
- Tailwind CSS
- Recharts (gráficas)
- IndexedDB (lib/db.ts)
- Lucide icons, Sonner / Radix UI (UI)

## Instalación

Clona el repositorio
```bash
git clone https://github.com/kemuriz/eon-rh
```

Instala las dependencias
```bash
npm install
```

Inicia el entorno de desarrollo
```bash
npm run dev
```

# Estructura principal
- app/
  - dashboard/page.tsx — Dashboard con métricas y gráficas
  - empleados/page.tsx — Listado y CRUD de empleados
  - configuracion/page.tsx — Backup / Restore / limpieza de datos
  - reportes/page.tsx — Generación de reportes (Excel/PDF)
- components/ — componentes reutilizables (formularios, tarjetas, visor PDF, etc.)
- lib/
  - db.ts — inicialización y operaciones sobre IndexedDB (backup/restore, archivos)
  - db-types.ts — tipos (Employee, FileAttachment, ...)
  - utils.ts — utilidades (formatDate, formatFileSize, getAntiguedad)
- contexts/ — AuthProvider / useAuth (credenciales locales para desarrollo)
- package.json, tsconfig.json, tailwind.config.ts

# Notas importantes
- Datos y archivos se guardan en IndexedDB; las operaciones de backup/restore están en lib/db.ts.
- Revisa y actualiza credenciales en contexts/auth-context.tsx antes de producción.
- Dashboard muestra: total empleados, nuevas contrataciones del mes, distribución por departamento y estado laboral (ver app/dashboard/page.tsx).

# Backup / Restauración
- Desde UI (Configuración) puedes exportar un respaldo en JSON + archivos embebidos.
- Para restaurar, usa la opción de import en la misma página; el proceso está implementado en lib/db.ts.

# Credenciales

```bash
admin:password123
```

