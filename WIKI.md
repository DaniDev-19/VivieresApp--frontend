# 📖 Wiki Técnica - Frontend: Viveres App

Esta Wiki detalla la arquitectura de cliente y los flujos de frontend de **Viveres App**.

Ingeniero de Frontend: **DaniDev**

---

## 🧠 Gestión de Estado con Zustand

Para evitar la complejidad innecesaria de Redux, utilizamos **Zustand**. Tenemos tiendas (stores) separadas por preocupación:

- **`useAuthStore`**: Maneja el token JWT, los datos del usuario logueado y el estado de sesión.
- **`useSalesStore`**: Gestiona el carrito del Punto de Venta (POS), tasas (BCV y Paralelo/USDT), moneda de visualización (`USD`, `BCV`, `USDT`) y cálculos reactivos en tiempo real.
- **`usePublicStore`**: Carrito del catálogo público web.
- **`useUIStore`**: Preferencias de interfaz (estado colapsado/abierto de la barra lateral).

---

## ⚙️ Configuración Dinámica del Negocio (`useBusinessConfig`)

Para independizar el sistema de variables de entorno estáticas en cada despliegue, el frontend implementa el hook `useBusinessConfig`:
- **Consumo Centralizado**:
  - `CheckoutModal`: Presenta al cliente las cuentas actualizadas de Pago Móvil, Zelle, Binance, Zinli, etc.
  - `ContactSection` y `PublicFooter`: Renderizan teléfono, WhatsApp, dirección y redes sociales actualizadas.
  - `SaleTicket`, `ReturnTicket` y `ExchangeTicket`: Generan encabezados comerciales, enlaces de WhatsApp y códigos QR de validación con los datos vigentes del comercio.
  - `POST /api/render-ticket`: Envía la configuración activa para el renderizado del comprobante enviado por email.
- **Formulario Administrativo (`/settings`)**:
  - Los administradores (`ADMIN`) pueden modificar en tiempo real:
    - Información del negocio (Nombre, RIF, Teléfono, Dirección, Email, Instagram).
    - Datos bancarios y billeteras digitales (Pago Móvil, Zelle, Binance Pay ID, Zinli, PayPal, AirTM).
    - Tarifas de despacho (Delivery estándar y extendido).
  - Al guardar, los cambios se propagan de inmediato a toda la aplicación invalidando la caché de React Query.

---

## 💾 Respaldos, Escáner Móvil y Optimización de Red
- **`BackupManager` (`/settings`):** Panel *mobile-first* exclusivo para `ADMIN` que gestiona copias de seguridad de PostgreSQL 17 (`backend/backups/`), programación diaria a las 8:00 AM, eliminación por checkboxes y limpieza rápida de respaldos viejos.
- **`CameraScannerModal` (`html5-qrcode`):** Escáner integrado en `app/pos/page.tsx` y `ProductForm.tsx` para leer códigos EAN-13, Code-128, UPC y QR con la cámara trasera del teléfono.
- **Notificaciones Bajo Demanda:** `NotificationDropdown` evita el polling constante al servidor y actualiza mediante botón manual **"Actualizar"**.
- **Estados Financieros (`/reports`):** Pestaña dedicada para descargar Estado de Resultados, Balance General y Flujo de Efectivo en PDF y Excel.

---

## 🛒 Lógica del Punto de Venta (POS)

El módulo de POS es el más complejo del frontend. Sigue este flujo técnico:

1. **Escaneo/Búsqueda**: El sistema escucha eventos de teclado (para escáneres) o entradas de texto para buscar productos (aun en prueba).
2. **Cálculo Reactivo**: Cada cambio en el carrito dispara una actualización de:
   - Subtotal USD
   - IVA (calculado por producto)
   - Total Final
3. **Múltiples Pagos**: El usuario puede añadir varios métodos de pago para una sola venta. El frontend valida que el monto pagado cubra el total de la venta antes de permitir finalizar.

---

## 🔁 Sincronización de Datos (React Query)

Utilizamos `@tanstack/react-query` para gestionar la comunicación con la API:

- **Caching**: Los listados de productos y categorías se cachean para cargas instantáneas.
- **Optimistic Updates**: Cuando se añade un producto, la UI se actualiza mientras la petición viaja al servidor para mayor sensación de velocidad.
- **Prefetching**: Las páginas de reportes precargan datos mientras el usuario navega por el dashboard.

---

## 🎨 Sistema de Diseño, Mobile-First y PWA

- **Tailwind CSS 4**: Variables CSS nativas para tema claro/oscuro y diseño **mobile-first**.
- **Navegación Adaptativa**:
  - **Escritorio (`>= lg`)**: `Sidebar` lateral colapsable + `Header` completo con saludo, usuario/rol, badge de tasas (`RatesBadgeDropdown`), notificaciones, botón de ayuda (`/help`) y cambio de tema.
  - **Móvil (`< lg`)**: `MobileBottomNav` fijo inferior con los 4 accesos principales del rol + menú desplegable "Más", header compacto y tablas convertidas automáticamente en tarjetas apiladas sin scroll horizontal.
- **PWA Instalable**:
  - `public/manifest.json` (`start_url: "/login?source=pwa"`), `public/sw.js` y `PwaManager` (escucha `beforeinstallprompt` y oculta el banner automáticamente si ya está instalada).
  - En modo `standalone` (PWA), la raíz `/` redirige a `/login` si no hay sesión activa.
- **Comprobantes y Privacidad en POS**:
  - `SaleTicket`, `ReturnTicket`, `ExchangeTicket` y sus plantillas de correo usan `lib/ticketFormat.ts` para mostrar todos los montos exclusivamente en **Bolívares (`Bs.`)** a 2 decimales.
  - `ProductDetailModal` en modo `posMode` oculta costos, márgenes y ofertas cuando se consulta desde caja.
  - **Ventas a Crédito (Fiado)**: El POS permite marcar `Venta a Crédito (Fiado)` (requiere cliente seleccionado) con abono inicial opcional en USD/Bs., creando automáticamente la cuenta en `/credits`.
  - **Control de Caja (`/cash-register`)**, **Gastos (`/expenses`)** y **Reabastecimiento (`/purchases`)**: Interfaces *mobile-first* integradas en `config/roles.ts` según permisos de rol (`admin`, `worker`, `inventory_manager`).

---

## 🛠️ Catálogo Público y Pedidos Web (E-commerce)

ViveresApp cuenta con una tienda pública de alto rendimiento:
1. **Catálogo en Vivo**: Visualización dinámica de productos con precios actualizados según tasa.
2. **Checkout WhatsApp**: Generación automática de pedidos formateados para recepción instantánea vía móvil.
3. **Gestión de Estatus**: El administrador puede rastrear y actualizar el progreso de cada pedido web desde el módulo dedicado.

---

## 🛡️ Manejo de Tokens y Seguridad

El frontend nunca guarda el token en texto plano sin protección. Se utiliza un mecanismo de interceptores que añade el `Authorization: Bearer <token>` a cada petición saliente y redirige al `/login` si detecta que la sesión ha expirado o el token es inválido.

---

© 2026 - **Viveres App Wiki** | **DaniDev software Engineer**
