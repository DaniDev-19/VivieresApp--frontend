"use client";

import React, { useState } from "react";
import {
    HelpCircle,
    LayoutDashboard,
    ScanBarcode,
    Receipt,
    Package,
    ShoppingBasket,
    Users,
    Megaphone,
    ShoppingBag,
    Truck,
    FileText,
    Settings,
    RefreshCw,
    Shield,
    ChevronDown,
    Smartphone,
    ArrowRight,
    CheckCircle2,
    BookOpen,
    Download,
    Wrench,
    Loader2,
    Wallet,
    HandCoins,
    DollarSign,
} from "lucide-react";
import api from "@/lib/api";
import { toast } from "sonner";

interface HelpSection {
    id: string;
    title: string;
    subtitle: string;
    icon: React.ElementType;
    colorClass: string;
    steps: string[];
    tip?: string;
}

const HELP_SECTIONS: HelpSection[] = [
    {
        id: "dashboard",
        title: "1. Dashboard (Panel Principal)",
        subtitle: "Resumen diario de ventas, métricas y alertas de stock.",
        icon: LayoutDashboard,
        colorClass: "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 dark:text-indigo-400",
        steps: [
            "Visualiza de un vistazo los ingresos del día, cantidad de ventas, devoluciones, cambios y productos con stock bajo.",
            "Consulta la gráfica de rendimiento de ventas para identificar los días de mayor movimiento.",
            "Usa los accesos rápidos para ir directo al Punto de Venta (POS) o revisar pedidos pendientes.",
        ],
    },
    {
        id: "tasas",
        title: "2. Tasas de Cambio (BCV y Paralelo)",
        subtitle: "Sincronización en tiempo real desde cualquier pantalla.",
        icon: RefreshCw,
        colorClass: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-400",
        steps: [
            "En la barra superior (Header) siempre verás el badge verde con la tasa BCV y Paralelo (USDT).",
            "Al tocar el badge se despliega un menú rápido con el detalle de cada tasa y el botón 'Sincronizar'.",
            "También puedes actualizar las tasas desde el botón de refrescar en el POS o en la Calculadora flotante; los tres lugares se sincronizan automáticamente entre sí.",
        ],
        tip: "Todos los comprobantes impresos y digitales convierten los montos a Bolívares (Bs.) usando la tasa efectiva de la operación.",
    },
    {
        id: "pos",
        title: "3. Punto de Venta (POS)",
        subtitle: "Facturación rápida en mostrador y teléfono.",
        icon: ScanBarcode,
        colorClass: "text-violet-600 bg-violet-50 dark:bg-violet-950/50 dark:text-violet-400",
        steps: [
            "Busca productos por nombre o escanea el código de barras directamente en el buscador superior.",
            "Puedes filtrar por categoría o proveedor. Al tocar el ícono del ojo en un producto verás su imagen y descripción sin exponer precios internos ni costos al cliente.",
            "Toca '+' para agregar al carrito. En teléfono, usa las pestañas superiores 'Productos / Carrito' o la barra flotante 'Ver Carrito y Cobrar' para ir directo al cobro sin scrollear.",
            "Selecciona el cliente (o busca por cédula/nombre), elige el método de pago (Efectivo USD, Efectivo Bs, Pago Móvil, Binance, Cashea, Zelle, Zinli, Paypal), activa Delivery si aplica y presiona 'Cobrar'.",
        ],
        tip: "Al finalizar el cobro se genera automáticamente el comprobante en Bolívares listo para imprimir en PDF (58mm/80mm), enviar por WhatsApp o por correo electrónico.",
    },
    {
        id: "ventas",
        title: "4. Ventas, Devoluciones y Cambios",
        subtitle: "Historial completo, reimpresión y ajustes de inventario.",
        icon: Receipt,
        colorClass: "text-blue-600 bg-blue-50 dark:bg-blue-950/50 dark:text-blue-400",
        steps: [
            "En 'Ventas' puedes buscar cualquier operación por número de recibo, fecha, método de pago o estado.",
            "Desde las acciones de cada venta puedes: ver/reimprimir el comprobante, generar el formato carta en el Facturero, ver el historial o procesar una devolución/cambio.",
            "Devolución: selecciona los productos devueltos y el método de reembolso (Efectivo, Nota de Crédito o Método Original). El stock regresa automáticamente al inventario.",
            "Cambio: selecciona los productos que entrega el cliente y los nuevos productos que se lleva; el sistema calcula automáticamente la diferencia a favor o a pagar y emite el Comprobante de Cambio.",
        ],
    },
    {
        id: "inventario",
        title: "5. Inventario y Kardex (Movimientos)",
        subtitle: "Control total de productos, precios, ofertas y auditoría.",
        icon: Package,
        colorClass: "text-amber-600 bg-amber-50 dark:bg-amber-950/50 dark:text-amber-400",
        steps: [
            "Crea productos manualmente o impórtalos masivamente desde Excel.",
            "Define costo, margen de ganancia, tasa de IVA, stock mínimo, precio de oferta y si el producto es visible en el catálogo web público.",
            "Usa la selección múltiple para actualizar precios o visibilidad web en lote.",
            "En 'Movimientos (Kardex)' puedes auditar cada entrada y salida de mercancía (ventas, compras, devoluciones, cambios y ajustes manuales).",
        ],
    },
    {
        id: "compras",
        title: "6. Compras y Proveedores",
        subtitle: "Órdenes de compra y recepción de mercancía.",
        icon: ShoppingBasket,
        colorClass: "text-orange-600 bg-orange-50 dark:bg-orange-950/50 dark:text-orange-400",
        steps: [
            "Registra tus proveedores con su RIF e información de contacto.",
            "Crea órdenes de compra seleccionando los productos y cantidades solicitadas.",
            "Reabastecimiento Automático: Pulsa 'Reabastecer Stock Bajo' para detectar todos los productos en o por debajo de su stock mínimo y generar automáticamente borradores de compra agrupados por proveedor.",
            "Al recibir la mercancía, confirma la orden para que las unidades se sumen automáticamente a tu inventario.",
        ],
    },
    {
        id: "clientes",
        title: "7. Clientes y Campañas",
        subtitle: "Base de datos de compradores y difusión promocional.",
        icon: Users,
        colorClass: "text-teal-600 bg-teal-50 dark:bg-teal-950/50 dark:text-teal-400",
        steps: [
            "Registra clientes con su cédula/RIF, nombre, teléfono y correo electrónico (también puedes crearlos rápido desde el POS).",
            "Contacta a cualquier cliente por WhatsApp con un toque desde su tarjeta.",
            "En 'Campañas' envía promociones personalizadas por WhatsApp o correo electrónico a tu lista de clientes.",
        ],
    },
    {
        id: "web",
        title: "8. Tienda Online, Pedidos Web y Delivery",
        subtitle: "Catálogo público y gestión de entregas.",
        icon: ShoppingBag,
        colorClass: "text-pink-600 bg-pink-50 dark:bg-pink-950/50 dark:text-pink-400",
        steps: [
            "Tus clientes pueden navegar el catálogo público en la página principal web, armar su carrito y enviar pedidos con comprobante de pago.",
            "En 'Pedidos Web' revisas el comprobante y apruebas o rechazas el pedido; al aprobarlo se convierte en venta y descuenta inventario.",
            "En 'Envíos (Delivery)' asignas repartidores, haces seguimiento de estado (Pendiente, En Ruta, Completado) y registras el costo de envío.",
        ],
    },
    {
        id: "reportes",
        title: "9. Reportes y Cierres",
        subtitle: "Exportación en PDF y Excel para tu contabilidad.",
        icon: FileText,
        colorClass: "text-purple-600 bg-purple-50 dark:bg-purple-950/50 dark:text-purple-400",
        steps: [
            "Genera reportes de ventas por rango de fechas y método de pago en PDF o Excel.",
            "Estados Financieros para Emprendedores (PDF y Excel): Descarga tu Estado de Resultados (ganancias reales), Balance General (qué tienes, qué debes y tu patrimonio) y Flujo de Efectivo (entradas por método de pago y salidas), con explicaciones sencillas en USD y Bolívares.",
            "Consulta la tabla de crecimiento mensual con ingresos y ganancias estimadas.",
            "Descarga reportes de inventario, devoluciones/cambios y pedidos web cuando los necesites.",
        ],
    },
    {
        id: "configuracion",
        title: "10. Configuración del Negocio, Métodos de Pago y App Móvil",
        subtitle: "Personaliza datos de la empresa, cuentas bancarias, delivery e impresoras térmicas.",
        icon: Settings,
        colorClass: "text-slate-600 bg-slate-100 dark:bg-slate-800 dark:text-slate-300",
        steps: [
            "Datos del Negocio: Modifica el Nombre comercial, RIF, Teléfono, Correo, Dirección física e Instagram directamente desde el panel sin tener que editar archivos del servidor.",
            "Cuentas de Pago y QR: Configura Pago Móvil (banco, teléfono, cédula), Zelle, Binance Pay ID, Zinli, PayPal y AirTM. Estos datos alimentan automáticamente el autopago web del catálogo y los códigos QR impresos en los comprobantes.",
            "Tarifas de Delivery: Ajusta las tarifas estándar y de zona extendida para el cálculo de fletes en pedidos web.",
            "Impresoras Térmicas: Elige el ancho de tu impresora (80mm estándar o 58mm mini) para que los tickets en PDF salgan perfectamente calibrados y sin desbordes.",
            "Instalación como App (PWA): Instala el sistema en tu teléfono o computadora desde el menú del navegador o banner inferior; al abrirla como app inicia directamente en la pantalla de inicio de sesión.",
            "Navegación Móvil Rápida: En teléfonos dispones de una barra inferior fija con los accesos principales de tu rol y un botón 'Más' para desplegar todas las opciones.",
            "Escaneo con Cámara del Teléfono: En el POS e Inventario puedes tocar el ícono de cámara para leer códigos de barras o QR directamente sin pistola láser.",
        ],
        tip: "Solo los usuarios con rol Administrador tienen acceso para modificar los datos comerciales y de pago en la pestaña Configuración.",
    },
    {
        id: "respaldos",
        title: "11. Respaldos Automáticos (Backups)",
        subtitle: "Copias de seguridad diarias programadas a las 8:00 AM y limpieza de espacio.",
        icon: Shield,
        colorClass: "text-emerald-600 bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300",
        steps: [
            "Respaldo Automático Diario: El sistema genera una copia de seguridad comprimida todos los días a las 8:00 AM (o automáticamente al encender la computadora si estuvo apagada a esa hora) sin frenar el funcionamiento de caja.",
            "Respaldo Manual con Descripción: En 'Configuración > Respaldos Automáticos', escribe una etiqueta (ej. 'Cierre de mes') y pulsa 'Crear respaldo ahora' para guardar un archivo con fecha, hora y tu descripción.",
            "Descarga Segura: Puedes descargar cualquier archivo .dump a tu computadora o teléfono para guardarlo en un pendrive o nube externa.",
            "Limpieza y Selección por Lotes: Marca varios respaldos con los checkboxes para borrarlos juntos, o usa el botón 'Limpiar respaldos antiguos' para conservar únicamente los más recientes y liberar espacio en disco.",
        ],
        tip: "Por seguridad, la carpeta de respaldos es privada y únicamente el usuario Administrador puede ver, crear, descargar o eliminar copias de seguridad.",
    },
    {
        id: "caja",
        title: "12. Control de Caja por Turno (Arqueo)",
        subtitle: "Apertura de gaveta, entradas/salidas manuales y arqueo de cierre.",
        icon: Wallet,
        colorClass: "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 dark:text-indigo-400",
        steps: [
            "Al iniciar tu jornada, entra en 'Caja (Turnos)' (o desde el acceso rápido 'Caja' en el POS) e ingresa el fondo inicial de efectivo en USD y Bolívares.",
            "Durante el turno puedes registrar 'Movimientos Manuales' (entradas o salidas de efectivo por vueltos, compra de insumos menores, etc.) con su motivo.",
            "Al finalizar, pulsa 'Cerrar Caja (Arqueo)', cuenta el efectivo físico en gaveta e ingrésalo: el sistema compara lo contado contra lo esperado y calcula si hubo sobrante o faltante.",
            "El Administrador puede consultar el historial completo de arqueos de todos los cajeros.",
        ],
    },
    {
        id: "creditos",
        title: "13. Cuentas por Cobrar (Fiado / Crédito)",
        subtitle: "Ventas a crédito, registro de abonos en USD o Bs. y recordatorios por WhatsApp.",
        icon: HandCoins,
        colorClass: "text-amber-600 bg-amber-50 dark:bg-amber-950/50 dark:text-amber-400",
        steps: [
            "En el POS, selecciona un cliente y activa la casilla 'Venta a Crédito (Fiado)'. Puedes registrar un abono inicial o dejar el saldo completo pendiente.",
            "En el módulo 'Cuentas por Cobrar' visualizas el total pendiente por cobrar, filtras por estado (Pendientes, Parciales, Pagados) y buscas por cliente.",
            "Pulsa 'Abonar' en cualquier cuenta para registrar pagos parciales o totales en Dólares o Bolívares (calculados a tasa BCV).",
            "Usa el botón 'WhatsApp' para enviar un recordatorio amable con el saldo pendiente directo al teléfono del cliente.",
        ],
    },
    {
        id: "gastos",
        title: "14. Gastos Operativos",
        subtitle: "Registro de alquiler, servicios, nómina y egresos del negocio.",
        icon: DollarSign,
        colorClass: "text-rose-600 bg-rose-50 dark:bg-rose-950/50 dark:text-rose-400",
        steps: [
            "En 'Gastos' (solo Administrador) registra egresos operativos como alquiler, luz, agua, internet, nómina, fletes o mantenimiento.",
            "Ingresa el monto en USD o Bolívares; el sistema guarda la conversión histórica a la tasa BCV del día.",
            "Todos los gastos registrados se descuentan automáticamente en tu Estado de Resultados, Balance General y Flujo de Efectivo para reflejar la ganancia neta real.",
        ],
    },
];

const ROLES_INFO = [
    {
        role: "Administrador",
        badge: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
        desc: "Acceso total: Dashboard, POS, Ventas, Inventario, Compras, Clientes, Campañas, Pedidos Web, Delivery, Reportes, Usuarios y Configuración.",
    },
    {
        role: "Cajero (Worker)",
        badge: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
        desc: "Enfocado en atención al cliente: POS, Ventas, Clientes, Campañas, Inventario (consulta), Delivery y Facturero.",
    },
    {
        role: "Gerente de Inventario",
        badge: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",
        desc: "Gestión de Inventario, Kardex de movimientos, Compras y Proveedores.",
    },
    {
        role: "Repartidor (Delivery)",
        badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
        desc: "Acceso a Pedidos Web y Envíos (Delivery) para actualizar rutas y completar entregas.",
    },
];

export default function HelpPage() {
    const [openSection, setOpenSection] = useState<string>("pos");
    const [downloadingManual, setDownloadingManual] = useState<"user" | "installation" | null>(null);

    const toggleSection = (id: string) => {
        setOpenSection((prev) => (prev === id ? "" : id));
    };

    const handleDownloadManual = async (type: "user" | "installation") => {
        try {
            setDownloadingManual(type);
            const endpoint = type === "user" ? "/reports/manuals/user" : "/reports/manuals/installation";
            const filename =
                type === "user" ? "Manual_Usuario_Final.pdf" : "Manual_Tecnico_Instalacion.pdf";

            const res = await api.get(endpoint, { responseType: "blob" });
            const url = window.URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
            const link = document.createElement("a");
            link.href = url;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => window.URL.revokeObjectURL(url), 60_000);
            toast.success(`${filename} abierto en una nueva pestaña`);
        } catch {
            toast.error("No se pudo descargar el manual en PDF");
        } finally {
            setDownloadingManual(null);
        }
    };

    return (
        <div className="mx-auto max-w-5xl space-y-6 pb-8">
            {/* Hero Header */}
            <div className="rounded-2xl bg-linear-to-br from-indigo-600 via-indigo-700 to-violet-700 p-5 text-white shadow-lg sm:p-8">
                <div className="flex items-start gap-3 sm:items-center sm:gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm">
                        <HelpCircle className="h-7 w-7 text-white" />
                    </div>
                    <div>
                        <h1 className="text-xl font-extrabold tracking-tight sm:text-3xl">
                            Centro de Ayuda y Guía de Usuario
                        </h1>
                        <p className="mt-1 text-xs text-indigo-100 sm:text-sm">
                            Aprende paso a paso cómo operar todo el sistema de principio a fin desde tu teléfono o computadora.
                        </p>
                    </div>
                </div>

                {/* Accesos rápidos */}
                <div className="mt-5 flex flex-wrap gap-2">
                    <a
                        href="#diagramas"
                        className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25 transition-colors"
                    >
                        <BookOpen className="h-3.5 w-3.5" />
                        Diagramas de Flujo
                    </a>
                    <a
                        href="#modulos"
                        className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25 transition-colors"
                    >
                        <Smartphone className="h-3.5 w-3.5" />
                        Guía por Módulos
                    </a>
                    <a
                        href="#roles"
                        className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25 transition-colors"
                    >
                        <Shield className="h-3.5 w-3.5" />
                        Roles y Permisos
                    </a>
                </div>
            </div>

            {/* Manuales Descargables en PDF */}
            <section className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900 sm:p-5">
                    <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                            <FileText className="h-5 w-5" />
                        </div>
                        <div>
                            <h2 className="text-sm font-bold text-gray-900 dark:text-white sm:text-base">
                                Manual de Usuario Final (PDF)
                            </h2>
                            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                                Guía completa de operación diaria para caja, inventario, tienda web, reportes y respaldos.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => handleDownloadManual("user")}
                        disabled={downloadingManual !== null}
                        className="cursor-pointer mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                    >
                        {downloadingManual === "user" ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <Download className="h-4 w-4" />
                        )}
                        Descargar Manual de Usuario
                    </button>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900 sm:p-5">
                    <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            <Wrench className="h-5 w-5" />
                        </div>
                        <div>
                            <h2 className="text-sm font-bold text-gray-900 dark:text-white sm:text-base">
                                Manual Técnico de Instalación (PDF)
                            </h2>
                            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                                Instalación paso a paso de Backend, Frontend, PostgreSQL 17 (Terminal y pgAdmin 4) y Cloudflare Tunnel.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => handleDownloadManual("installation")}
                        disabled={downloadingManual !== null}
                        className="cursor-pointer mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 disabled:opacity-50 transition-colors"
                    >
                        {downloadingManual === "installation" ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <Download className="h-4 w-4" />
                        )}
                        Descargar Manual Técnico
                    </button>
                </div>
            </section>

            {/* Diagramas de Flujo */}
            <section id="diagramas" className="space-y-4">
                <div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white sm:text-xl">
                        Diagramas del Proceso Completo
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 sm:text-sm">
                        Toca cualquier imagen para abrirla en pantalla completa y hacer zoom si estás en teléfono.
                    </p>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
                        <div className="border-b border-gray-100 bg-gray-50/70 px-4 py-3 dark:border-gray-800 dark:bg-gray-800/40">
                            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                                Flujo General de Operación (Principio a Fin)
                            </h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                Desde el ingreso de mercancía hasta el cobro y los reportes.
                            </p>
                        </div>
                        <a href="/help/flujo-general.png" target="_blank" rel="noopener noreferrer" className="block p-3">
                            <img
                                src="/help/flujo-general.png"
                                alt="Diagrama de flujo general del sistema"
                                className="w-full rounded-xl border border-gray-100 object-contain dark:border-gray-800"
                            />
                        </a>
                    </div>

                    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
                        <div className="border-b border-gray-100 bg-gray-50/70 px-4 py-3 dark:border-gray-800 dark:bg-gray-800/40">
                            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                                Flujo de Venta, Devolución y Cambio
                            </h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                Proceso en caja, emisión de comprobantes en Bs. y postventa.
                            </p>
                        </div>
                        <a href="/help/flujo-pos-devoluciones.png" target="_blank" rel="noopener noreferrer" className="block p-3">
                            <img
                                src="/help/flujo-pos-devoluciones.png"
                                alt="Diagrama de flujo de ventas, devoluciones y cambios"
                                className="w-full rounded-xl border border-gray-100 object-contain dark:border-gray-800"
                            />
                        </a>
                    </div>
                </div>
            </section>

            {/* Guía Paso a Paso por Módulos */}
            <section id="modulos" className="space-y-3">
                <div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white sm:text-xl">
                        Guía Detallada por Módulo
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 sm:text-sm">
                        Toca cada sección para ver los pasos de uso recomendados.
                    </p>
                </div>

                <div className="space-y-2.5">
                    {HELP_SECTIONS.map((section) => {
                        const isOpen = openSection === section.id;
                        const Icon = section.icon;
                        return (
                            <div
                                key={section.id}
                                className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs transition-all dark:border-gray-800 dark:bg-gray-900"
                            >
                                <button
                                    type="button"
                                    onClick={() => toggleSection(section.id)}
                                    className="cursor-pointer flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-gray-50/80 dark:hover:bg-gray-800/40 transition-colors"
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${section.colorClass}`}>
                                            <Icon className="h-5 w-5" />
                                        </div>
                                        <div className="min-w-0">
                                            <h3 className="text-sm font-bold text-gray-900 dark:text-white sm:text-base">
                                                {section.title}
                                            </h3>
                                            <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1">
                                                {section.subtitle}
                                            </p>
                                        </div>
                                    </div>
                                    <ChevronDown
                                        className={`h-5 w-5 shrink-0 text-gray-400 transition-transform duration-200 ${isOpen ? "rotate-180 text-indigo-600" : ""
                                            }`}
                                    />
                                </button>

                                {isOpen && (
                                    <div className="border-t border-gray-100 bg-gray-50/40 px-4 py-4 dark:border-gray-800 dark:bg-gray-950/30 sm:px-6">
                                        <ul className="space-y-2.5">
                                            {section.steps.map((step, idx) => (
                                                <li key={idx} className="flex items-start gap-2.5 text-xs text-gray-700 dark:text-gray-300 sm:text-sm leading-relaxed">
                                                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                                                    <span>{step}</span>
                                                </li>
                                            ))}
                                        </ul>
                                        {section.tip && (
                                            <div className="mt-3.5 flex items-start gap-2 rounded-xl border border-indigo-100 bg-indigo-50/70 p-3 text-xs text-indigo-800 dark:border-indigo-900/50 dark:bg-indigo-950/40 dark:text-indigo-300">
                                                <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                                <span>
                                                    <strong>Consejo:</strong> {section.tip}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* Roles y Permisos */}
            <section id="roles" className="space-y-3">
                <div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white sm:text-xl">
                        Roles de Usuario y Permisos
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 sm:text-sm">
                        Cada miembro de tu equipo ve únicamente las herramientas que necesita para trabajar.
                    </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                    {ROLES_INFO.map((item) => (
                        <div
                            key={item.role}
                            className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900"
                        >
                            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${item.badge}`}>
                                <Shield className="h-3.5 w-3.5" />
                                {item.role}
                            </span>
                            <p className="mt-2.5 text-xs leading-relaxed text-gray-600 dark:text-gray-300 sm:text-sm">
                                {item.desc}
                            </p>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}
