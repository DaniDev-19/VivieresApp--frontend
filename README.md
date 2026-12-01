# 💻 Viveres App - Interface de Administración y POS

Este es el frontend de alto rendimiento para **Viveres App**, una aplicación web moderna diseñada para la gestión de ventas en tiempo real, control de inventario y monitoreo financiero.

Desarrollado y Diseñado por: **DaniDev - Software Engineer**

---

## 🚀 Stack Tecnológico

La interfaz se ha construido utilizando las tecnologías más vanguardistas para garantizar una experiencia de usuario fluida y reactiva (SPA-like feel).

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router & React Server Components)
- **Lenguaje:** TypeScript (Tipado fuerte para robustez industrial)
- **Estilos:** [Tailwind CSS 4](https://tailwindcss.com/) (Sistema de diseño nativo basado en variables)
- **Estado Global:** [Zustand](https://github.com/pmndrs/zustand) (Ligero y escalable)
- **Fetching de Datos:** [React Query (TanStack)](https://tanstack.com/query) (Caché y sincronización de servidor)
- **Animaciones:** Framer Motion (Micro-interacciones premium)
- **UI Components:** Radix UI (Accesibilidad y componentes headless)
- **Notificaciones:** Sonner (Toasts eficientes)

---

## 📂 Estructura de Carpetas

Basado en el estándar de **Feature-Oriented Folder Structure** mezclado con el App Router de Next.js.

```text
frontend/
├── app/                    # Páginas y Layouts (Next.js App Router)
│   ├── dashboard/          # Métricas y Resumen
│   ├── pos/                # Interfaz de Punto de Venta (con modo móvil por pestañas)
│   ├── inventory/          # Gestión de Productos, Categorías y Kardex (movements)
│   ├── sales/              # Historial de Ventas, Devoluciones, Cambios y Facturero
│   ├── help/               # Centro de Ayuda interactivo con diagramas de flujo
│   ├── api/render-ticket/  # Renderizado HTML de comprobantes para correo electrónico
│   └── ...
├── components/             # Componentes React Reutilizables
│   ├── ui/                 # Componentes de diseño base (Botones, Inputs, Modales)
│   ├── layout/             # Header (Badge de tasas BCV/Paralelo), Sidebar y MobileBottomNav
│   ├── pwa/                # PwaManager (Service Worker + Banner de instalación)
│   ├── sales/              # Comprobantes en Bolívares (SaleTicket, ReturnTicket, ExchangeTicket)
│   ├── emails/             # Plantillas de correo de comprobantes en Bolívares
│   ├── shared/             # Calculadora de divisas, Marquee y componentes compartidos
│   └── [feature]/          # Componentes específicos de una funcionalidad
├── store/                  # Gestión de estados (authStore, salesStore, publicStore, uiStore)
├── hooks/                  # Hooks personalizados (useDebounce)
├── lib/                    # Utilidades (api.ts, ticketFormat.ts, factureroPdfGenerator.ts)
└── public/                 # Assets estáticos (manifest.json, sw.js, icons/, help/)
```

---

## 🛡️ Seguridad y Buenas Prácticas

1. **Protección de Rutas:** Middleware de Next.js para validar la sesión antes de renderizar páginas protegidas.
2. **Contexto de Autenticación:** Manejo centralizado de tokens JWT con persistencia segura.
3. **Axios Interceptors:** Manejo automático de errores 401 (Unauthorized) para cerrar sesión si el token expira.
4. **Validación de Formularios:** Uso riguroso de `React Hook Form` + `Zod` para validar datos en el cliente antes de enviar al servidor.
5. **Optimización de Renderizado:** Uso de `React.memo` y `useCallback` en secciones críticas como el carrito del POS para evitar re-renders innecesarios.
6. **Diseño Mobile-First y PWA Instalable:**
   - `manifest.json`, `sw.js`, íconos `192x192` / `512x512` y banner personalizado de instalación (`beforeinstallprompt`).
   - En modo PWA (`standalone`), inicia directamente en `/login`, mientras que en web normal `/` mantiene el catálogo público.
   - Navegación inferior (`MobileBottomNav`) en teléfonos, tablas adaptadas a tarjetas sin scroll horizontal, y POS con pestañas `Productos / Carrito` + barra rápida de cobro.
7. **Comprobantes en Bolívares (Bs.):**
   - Tickets de venta, devolución y cambio (vista HTML, PDF 58mm/80mm, QR, WhatsApp y correo) expresados exclusivamente en Bolívares a 2 decimales.
8. **Configuración Dinámica Persistente (`useBusinessConfig`):**
   - Los datos de la tienda, cuentas bancarias/digitales, mapa de Google Maps y delivery se cargan dinámicamente desde `/api/v1/settings/public/config` y se editan desde `/settings` por administradores.
9. **Respaldos Automáticos y Escáner Móvil:**
   - Gestión de respaldos diarios (`BackupManager` en `/settings`) con creación manual etiquetada, descarga segura, selección por lotes y limpieza de archivos antiguos.
   - Escáner de códigos de barras y QR mediante cámara del teléfono (`CameraScannerModal` con `html5-qrcode`) integrado en POS e Inventario.
10. **Optimización de Red y Autocobro Seguro:**
   - Eliminado el polling automático en Notificaciones, Dashboard y Pedidos Web, reemplazado por botones manuales de **Actualizar** para proteger el rendimiento del servidor local.
   - Subida de comprobantes del catálogo público (`CheckoutModal`) conectada al endpoint dedicado `/api/v1/uploads/payment-proof`.
11. **Centro de Ayuda (`/help`):**
   - Documentación interactiva para usuario final con diagramas de flujo y descarga directa de Manual de Usuario y Manual Técnico de Instalación en PDF.

---

## 🛠️ Instalación y Desarrollo

1. **Instalar Dependencias:**
   ```bash
   bun install  # O npm install
   ```

2. **Configurar el Entorno:**
   Crea un `.env.local`:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
   ```

3. **Ejecutar Desarrollo:**
   ```bash
   bun run dev  # O npm run dev
   ```

4. **Compilar para Producción:**
   ```bash
   bun run build
   ```

---

## 🎨 Principios de Diseño

- **Rich Aesthetics:** Colores vibrantes, gradientes sutiles y modo oscuro nativo.
- **Glassmorphism:** Uso de efectos de transparencia y desenfoque en modales y barras de navegación.
- **Micro-Animations:** Transiciones suaves que guían la atención del usuario sin ser intrusivas.
- **Mobile-First:** Vistas operativas diseñadas con tarjetas adaptativas en móviles (`< md`) y tablas completas en escritorio (`>= md`).

### Módulos Operativos Recientes
- **Control de Caja (`/cash-register`)**: Apertura/cierre de turno, movimientos de gaveta y arqueo con historial administrativo.
- **Gastos Operativos (`/expenses`)**: Registro de egresos por categoría con impacto directo en reportes financieros.
- **Cuentas por Cobrar (`/credits`)**: Gestión de ventas a crédito ("fiado" desde el POS), abonos parciales en USD/Bs. y recordatorio por WhatsApp.
- **Reabastecimiento Automático (`/purchases`)**: Botón "Reabastecer Stock Bajo" para generar borradores de compra por proveedor.

---

© 2026 - Proyecto **Viveres App** | Desarrollado con ❤️ por **DaniDev**
