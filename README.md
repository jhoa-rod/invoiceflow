# Gestión de facturas

Aplicación web en React, TypeScript y Tailwind CSS para crear, guardar, buscar, compartir y descargar facturas con cálculo automático de total bruto, IRPF y total neto.

## Funcionalidades

- Dashboard con resumen de facturación.
- Acceso por email sin depender de Google/OpenAI.
- Separación de facturas por usuario en el navegador.
- Crear y editar facturas con datos de emisor, cliente, número, fecha, período, estado e IRPF configurable.
- Añadir, modificar y eliminar líneas de servicios.
- Cálculo automático en formato español/europeo.
- Vista previa con diseño profesional tipo plantilla PDF/Excel.
- Archivo de facturas con búsqueda por cliente, número, fecha y rango de fechas.
- Enlace compartible con vista pública solo lectura.
- Exportación de factura individual a CSV.
- Exportación del archivo completo a CSV.
- Descarga PDF mediante la opción de impresión del navegador.
- Persistencia en `localStorage`.
- Datos de ejemplo precargados con la factura `2/26`.

## Instalación

```bash
npm install
npm run dev
```

La app se sirve normalmente en:

```text
http://localhost:5173
```

## Producción

```bash
npm run build
npm run preview
```

## Nota sobre el PDF

El botón `PDF` abre la versión imprimible de la factura. Desde el diálogo del navegador se puede guardar como PDF.
