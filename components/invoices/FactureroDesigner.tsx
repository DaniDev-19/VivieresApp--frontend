"use client";

import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { InvoiceConfig, InvoiceItem } from "@/types/facturero";
import { FactureroControlPanel } from "./FactureroControlPanel";
import { FactureroPreview } from "./FactureroPreview";
import { generateFactureroPdf } from "@/lib/factureroPdfGenerator";
import { Download, Printer, Save, Sparkles, FileText, ArrowLeft, RefreshCw, History, Search, X, Check, Loader2, Sliders, Eye } from "lucide-react";
import Link from "next/link";
import api from "@/lib/api";
import { toast } from "sonner";
import { useBusinessConfig } from "@/hooks/useBusinessConfig";

interface FactureroDesignerProps {
    initialSaleData?: any;
    bcvRate?: number;
}

export function FactureroDesigner({ initialSaleData, bcvRate = 1 }: FactureroDesignerProps) {
    const { config: bizConfig } = useBusinessConfig();
    const biz = bizConfig.business_info;
    const pm = bizConfig.payment_methods.pago_movil;
    const [mobileTab, setMobileTab] = useState<"edit" | "preview">("edit");

    // 1. Helper to build default config from DB / .env
    const getDefaultConfig = (): InvoiceConfig => {
        const today = new Date().toISOString().split('T')[0];
        const pmString = pm.info || (pm.telefono ? `${pm.banco ? `${pm.banco} • ` : ''}${pm.telefono}${pm.rif_ci ? ` (${pm.rif_ci})` : ''}` : "");
        return {
            paperFormat: 'letter',
            theme: 'corporate',
            primaryColor: '#4f46e5',
            invoiceNumber: initialSaleData?.id ? initialSaleData.id.toString().padStart(6, '0') : '000001',
            controlNumber: '00-00001',
            issueDate: today,
            dueDate: '',
            business: {
                name: biz.name || process.env.NEXT_PUBLIC_BUSINESS_NAME || "VIVERES APP",
                rif: biz.rif || process.env.NEXT_PUBLIC_BUSINESS_RIF || "J-12345678-9",
                phone: biz.phone || process.env.NEXT_PUBLIC_BUSINESS_PHONE || "0412-1234567",
                address: biz.address || process.env.NEXT_PUBLIC_BUSINESS_ADDRESS || "Maracaibo, Venezuela",
                email: biz.email || process.env.NEXT_PUBLIC_BUSINESS_EMAIL || "viveresapp@gmail.com",
                instagram: biz.instagram || process.env.NEXT_PUBLIC_BUSINESS_IG || "@ViveresApp",
                logoUrl: ''
            },
            customer: {
                name: initialSaleData?.customer_name || initialSaleData?.customer?.name || "Cliente General",
                cedula: initialSaleData?.customer_cedula || initialSaleData?.customer?.cedula || "",
                phone: initialSaleData?.customer_phone || initialSaleData?.customer?.phone || "",
                address: initialSaleData?.customer_address || "",
                email: initialSaleData?.customer_email || ""
            },
            watermark: {
                enabled: true,
                text: "PAGADO",
                opacity: 0.15,
                color: "#ef4444",
                angle: -45,
                fontSize: 54
            },
            items: initialSaleData?.items ? initialSaleData.items.map((it: any, idx: number) => ({
                id: (idx + 1).toString(),
                code: it.code || it.barcode || '',
                description: it.name || it.product_name || `Producto #${it.product_id}`,
                quantity: Number(it.quantity) || 1,
                unitPriceUsd: Number(it.unit_price_usd) || 0,
                applyIva: Boolean(it.tax_rate && it.tax_rate > 0)
            })) : [
                { id: '1', code: 'PROD-01', description: 'Aceite Vegetal 1L', quantity: 2, unitPriceUsd: 2.50, applyIva: true },
                { id: '2', code: 'PROD-02', description: 'Harina de Trigo 1Kg', quantity: 3, unitPriceUsd: 1.20, applyIva: false }
            ],
            taxRatePercent: 16,
            deliveryFeeUsd: initialSaleData?.delivery_amount_usd || 0,
            bcvRate: bcvRate > 1 ? bcvRate : 60.00,
            notes: "Gracias por su compra. Conserve esta factura como comprobante.",
            terms: "Esta es una representación administrativa / fiscal de su factura.",
            showSignatures: true,
            paymentMethodInfo: process.env.NEXT_PUBLIC_PAYMENT_PAGO_MOVIL_INFO
                ? `Pago Móvil: ${process.env.NEXT_PUBLIC_PAYMENT_PAGO_MOVIL_INFO} (${process.env.NEXT_PUBLIC_PAYMENT_PAGO_MOVIL_EXTRA || ''})`
                : "Efectivo / Transferencia Bancaria"
        };
    };

    const [config, setConfig] = useState<InvoiceConfig>(getDefaultConfig);
    const [savedNotice, setSavedNotice] = useState<boolean>(false);

    // Sales Importer Modal states
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [saleSearchTerm, setSaleSearchTerm] = useState("");

    // Fetch sales for importer modal
    const { data: salesList, isLoading: isLoadingSales, refetch: refetchSales } = useQuery({
        queryKey: ["sales-importer", saleSearchTerm],
        queryFn: async () => {
            try {
                const res = await api.get("/sales", {
                    params: {
                        search: saleSearchTerm.trim() || undefined,
                        limit: 30
                    }
                });
                return res.data;
            } catch (e) {
                return [];
            }
        },
        enabled: isImportModalOpen,
        staleTime: 1000 * 30
    });

    // Check URL parameters for saleId on mount
    useEffect(() => {
        if (typeof window !== "undefined") {
            const params = new URLSearchParams(window.location.search);
            const saleIdParam = params.get("saleId");
            if (saleIdParam && !initialSaleData) {
                api.get(`/sales/${saleIdParam}`)
                    .then((res) => {
                        if (res.data) {
                            applySaleToConfig(res.data);
                        }
                    })
                    .catch((err) => console.warn("Could not load sale from URL param:", err));
            }
        }
    }, []);

    // Function to map and load a sale into the facturero
    const applySaleToConfig = (sale: any) => {
        const saleItems: InvoiceItem[] = (sale.items || []).map((it: any, idx: number) => ({
            id: (idx + 1).toString(),
            code: it.code || it.barcode || '',
            description: it.name || it.product_name || `Producto #${it.product_id || idx + 1}`,
            quantity: Number(it.quantity) || 1,
            unitPriceUsd: Number(it.unit_price_usd) || 0,
            applyIva: Boolean(it.tax_rate && it.tax_rate > 0)
        }));

        let calculatedTaxPercent = 0;
        if (sale.total_tax_usd && sale.total_tax_usd > 0) {
            const sub = sale.total_amount_usd - sale.total_tax_usd - (sale.delivery_amount_usd || 0);
            if (sub > 0) {
                calculatedTaxPercent = Math.round((sale.total_tax_usd / sub) * 100);
            }
            if (calculatedTaxPercent <= 0) calculatedTaxPercent = 16;
        }

        const dateStr = sale.created_at ? sale.created_at.split('T')[0] : new Date().toISOString().split('T')[0];

        // Format payment methods
        let paymentInfo = config.paymentMethodInfo;
        if (sale.payments && sale.payments.length > 0) {
            paymentInfo = "Métodos de Pago: " + sale.payments.map((p: any) => `${p.method.replace('_', ' ')} (${p.currency === 'VES' ? `Bs. ${p.amount}` : `$${p.amount}`})`).join(', ');
        }

        setConfig(prev => ({
            ...prev,
            invoiceNumber: sale.id ? sale.id.toString().padStart(6, '0') : prev.invoiceNumber,
            issueDate: dateStr,
            customer: {
                name: sale.customer_name || sale.customer?.name || "Cliente General",
                cedula: sale.customer_cedula || sale.customer?.cedula || "",
                phone: sale.customer_phone || sale.customer?.phone || "",
                address: sale.customer?.address || prev.customer.address || "",
                email: sale.customer_email || sale.customer?.email || ""
            },
            items: saleItems.length > 0 ? saleItems : prev.items,
            taxRatePercent: calculatedTaxPercent > 0 ? calculatedTaxPercent : (prev.taxRatePercent || 16),
            deliveryFeeUsd: Number(sale.delivery_amount_usd) || 0,
            paymentMethodInfo: paymentInfo
        }));

        setIsImportModalOpen(false);
        toast.success(`¡Venta #${sale.id} cargada con éxito! Puedes editar libremente todos los campos.`);
    };

    // Load saved template from localStorage on mount if available
    useEffect(() => {
        try {
            const saved = localStorage.getItem('facturero_custom_config');
            if (saved && !initialSaleData) {
                const parsed = JSON.parse(saved);
                setConfig(prev => ({
                    ...parsed,
                    issueDate: prev.issueDate
                }));
            }
        } catch (e) {
            console.warn("Could not load stored invoice template", e);
        }
    }, []);

    const handleSaveTemplate = () => {
        try {
            localStorage.setItem('facturero_custom_config', JSON.stringify(config));
            setSavedNotice(true);
            toast.success("Plantilla guardada en este navegador");
            setTimeout(() => setSavedNotice(false), 3000);
        } catch (e) {
            toast.error("No se pudo guardar la plantilla");
        }
    };

    const handleResetEnvDefaults = () => {
        if (confirm("¿Deseas restablecer los datos de la empresa con los valores del archivo .env?")) {
            setConfig(getDefaultConfig());
            toast.info("Configuración restablecida");
        }
    };

    const handleDownloadPDF = () => {
        generateFactureroPdf(config, 'download');
    };

    const handlePreviewPDF = () => {
        generateFactureroPdf(config, 'preview');
    };

    return (
        <div className="min-h-screen bg-slate-100 dark:bg-slate-950 p-2.5 sm:p-4 md:p-6 text-slate-900 dark:text-slate-100">
            {/* Top Toolbar */}
            <div className="max-w-7xl mx-auto mb-4 sm:mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-3">
                    <Link
                        href="/sales"
                        className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors shrink-0"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </Link>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-base sm:text-xl font-black tracking-tight text-slate-900 dark:text-white truncate">Facturero Personalizado</h1>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 shrink-0">
                                {config.paperFormat === 'a4' ? 'A4' : 'Carta'}
                            </span>
                        </div>
                        <p className="text-[11px] sm:text-xs text-slate-500 line-clamp-1">Diseñador y Generador de Facturas</p>
                    </div>
                </div>

                <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 sm:gap-2.5 sm:flex-wrap w-full lg:w-auto sm:justify-end">
                    {/* Botón Importar Venta */}
                    <button
                        onClick={() => {
                            setIsImportModalOpen(true);
                            refetchSales();
                        }}
                        className="cursor-pointer flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all"
                        title="Importar datos de una venta realizada"
                    >
                        <History className="w-4 h-4 shrink-0" />
                        <span className="truncate">Importar Venta</span>
                    </button>

                    <button
                        onClick={handleSaveTemplate}
                        title="Guardar Formato (Temporal)"
                        className="cursor-pointer flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl bg-indigo-500 dark:bg-slate-800 hover:bg-indigo-600 dark:hover:bg-slate-700 text-white dark:text-slate-200 transition-all"
                    >
                        <Save className="w-4 h-4 shrink-0" />
                        <span className="truncate">{savedNotice ? "¡Guardado!" : "Guardar"}</span>
                    </button>
                    <button
                        onClick={handlePreviewPDF}
                        title="Imprimir en PDF (vista Previa)"
                        className="cursor-pointer flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl text-white bg-orange-600/80 hover:bg-orange-600 dark:bg-orange-500 dark:hover:bg-orange-600 shadow transition-all"
                    >
                        <Printer className="w-4 h-4 shrink-0" />
                        <span className="truncate">Ver PDF</span>
                    </button>
                    <button
                        onClick={handleDownloadPDF}
                        title="Descargar Formato"
                        className="cursor-pointer flex items-center justify-center gap-1.5 px-3 sm:px-5 py-2 text-xs font-black rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-500/25 transition-all"
                    >
                        <Download className="w-4 h-4 shrink-0" />
                        <span className="truncate">Descargar PDF</span>
                    </button>
                </div>
            </div>

            {/* Mobile Switch Tabs (< lg) */}
            <div className="max-w-7xl mx-auto mb-4 grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-white p-1 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:hidden">
                <button
                    type="button"
                    onClick={() => setMobileTab("edit")}
                    className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition-all ${
                        mobileTab === "edit"
                            ? "bg-indigo-600 text-white shadow-xs"
                            : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                >
                    <Sliders className="h-4 w-4" />
                    Editar Datos
                </button>
                <button
                    type="button"
                    onClick={() => setMobileTab("preview")}
                    className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition-all ${
                        mobileTab === "preview"
                            ? "bg-indigo-600 text-white shadow-xs"
                            : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                >
                    <Eye className="h-4 w-4" />
                    Vista Previa
                </button>
            </div>

            {/* Main Workspace Layout */}
            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column: Control Panel */}
                <div className={`lg:col-span-5 w-full ${mobileTab === "edit" ? "block" : "hidden lg:block"}`}>
                    <FactureroControlPanel
                        config={config}
                        onChange={setConfig}
                        onResetEnvDefaults={handleResetEnvDefaults}
                    />
                </div>

                {/* Right Column: Live Paper Preview */}
                <div className={`lg:col-span-7 w-full flex-col items-center lg:sticky lg:top-6 ${mobileTab === "preview" ? "flex" : "hidden lg:flex"}`}>
                    <div className="w-full bg-slate-200/60 dark:bg-slate-900/60 p-2 sm:p-4 rounded-2xl border border-slate-300/60 dark:border-slate-800/60 flex flex-col items-center">
                        <div className="w-full flex justify-between items-center mb-2 px-2 text-[11px] sm:text-xs text-slate-500 font-bold uppercase tracking-wider shrink-0">
                            <span>Previsualización en Vivo</span>
                            <span>{config.paperFormat === 'a4' ? '210 x 297 mm' : '215.9 x 279.4 mm'}</span>
                        </div>

                        {/* Interactive WYSIWYG Preview component — scrollable container */}
                        <div className="w-full overflow-y-auto max-h-[80vh] rounded-lg">
                            <FactureroPreview config={config} />
                        </div>
                    </div>
                </div>
            </div>

            {/* MODAL: IMPORTAR VENTA REGISTRADA */}
            {isImportModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-800 overflow-hidden flex flex-col max-h-[85vh]">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between p-5 border-b border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/50">
                            <div className="flex items-center gap-3">
                                <div className="p-2.5 bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-xl">
                                    <History className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">Importar Venta Realizada</h3>
                                    <p className="text-xs text-gray-500">Selecciona una venta para cargar sus productos y cliente. Podrás modificarla libremente.</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setIsImportModalOpen(false)}
                                className="p-2 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Search Input */}
                        <div className="p-4 border-b border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900">
                            <div className="relative">
                                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                                <input
                                    type="text"
                                    placeholder="Buscar por # Factura, Cliente, CI/RIF o Fecha..."
                                    value={saleSearchTerm}
                                    onChange={(e) => setSaleSearchTerm(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2.5 text-xs bg-gray-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all text-gray-900 dark:text-white"
                                    autoFocus
                                />
                            </div>
                        </div>

                        {/* Sales List */}
                        <div className="p-4 overflow-y-auto custom-scrollbar flex-1 space-y-2.5">
                            {isLoadingSales ? (
                                <div className="py-12 flex flex-col items-center justify-center text-gray-400 gap-2">
                                    <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
                                    <p className="text-xs">Cargando ventas registradas...</p>
                                </div>
                            ) : salesList && salesList.length > 0 ? (
                                salesList.map((sale: any) => {
                                    const dateFormatted = sale.created_at
                                        ? new Date(sale.created_at).toLocaleDateString('es-VE') + " " + new Date(sale.created_at).toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' })
                                        : 'N/A';
                                    const clientName = sale.customer_name || sale.customer?.name || "Cliente General";
                                    const itemsCount = sale.items?.length || 0;

                                    return (
                                        <div
                                            key={sale.id}
                                            className="p-3.5 rounded-xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-800/50 hover:border-emerald-500/50 dark:hover:border-emerald-500/50 hover:bg-emerald-50/20 dark:hover:bg-emerald-950/20 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 group"
                                        >
                                            <div className="space-y-1">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-mono font-bold text-sm text-gray-900 dark:text-white">
                                                        #{sale.id.toString().padStart(6, '0')}
                                                    </span>
                                                    <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                                                        {clientName}
                                                    </span>
                                                    {sale.customer_cedula && (
                                                        <span className="text-[10px] text-gray-400 font-mono">
                                                            ({sale.customer_cedula})
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-3 text-[11px] text-gray-500">
                                                    <span>{dateFormatted}</span>
                                                    <span>•</span>
                                                    <span>{itemsCount} {itemsCount === 1 ? 'producto' : 'productos'}</span>
                                                    {sale.total_tax_usd > 0 && (
                                                        <>
                                                            <span>•</span>
                                                            <span className="text-emerald-600 dark:text-emerald-400 font-medium">Con IVA</span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                                                <div className="text-right">
                                                    <div className="font-black text-sm text-gray-900 dark:text-white">
                                                        ${Number(sale.total_amount_usd).toFixed(2)}
                                                    </div>
                                                    <div className="text-[10px] font-bold text-gray-400">
                                                        Total Venta
                                                    </div>
                                                </div>

                                                <button
                                                    onClick={() => applySaleToConfig(sale)}
                                                    className="cursor-pointer flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
                                                >
                                                    <Check className="w-3.5 h-3.5" />
                                                    Cargar
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="py-12 text-center text-gray-400 space-y-1">
                                    <FileText className="w-8 h-8 mx-auto text-gray-300 dark:text-slate-700" />
                                    <p className="text-xs font-medium">No se encontraron ventas registradas.</p>
                                    <p className="text-[11px] text-gray-400">Intenta con otro término de búsqueda.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
