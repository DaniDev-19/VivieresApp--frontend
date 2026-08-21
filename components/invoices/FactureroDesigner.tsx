"use client";

import React, { useState, useEffect } from "react";
import { InvoiceConfig } from "@/types/facturero";
import { FactureroControlPanel } from "./FactureroControlPanel";
import { FactureroPreview } from "./FactureroPreview";
import { generateFactureroPdf } from "@/lib/factureroPdfGenerator";
import { Download, Printer, Save, Sparkles, FileText, ArrowLeft, RefreshCw } from "lucide-react";
import Link from "next/link";

interface FactureroDesignerProps {
    initialSaleData?: any;
    bcvRate?: number;
}

export function FactureroDesigner({ initialSaleData, bcvRate = 1 }: FactureroDesignerProps) {
    // 1. Helper to build default config from .env
    const getDefaultConfig = (): InvoiceConfig => {
        const today = new Date().toISOString().split('T')[0];
        return {
            paperFormat: 'letter',
            theme: 'corporate',
            primaryColor: '#4f46e5',
            invoiceNumber: initialSaleData?.id ? initialSaleData.id.toString().padStart(6, '0') : '000001',
            controlNumber: '00-00001',
            issueDate: today,
            dueDate: '',
            business: {
                name: process.env.NEXT_PUBLIC_BUSINESS_NAME || "VIVERES APP",
                rif: process.env.NEXT_PUBLIC_BUSINESS_RIF || "J-12345678-9",
                phone: process.env.NEXT_PUBLIC_BUSINESS_PHONE || "0412-1234567",
                address: process.env.NEXT_PUBLIC_BUSINESS_ADDRESS || "Maracaibo, Venezuela",
                email: process.env.NEXT_PUBLIC_BUSINESS_EMAIL || "viveresapp@gmail.com",
                instagram: process.env.NEXT_PUBLIC_BUSINESS_IG || "@ViveresApp",
                logoUrl: ''
            },
            customer: {
                name: initialSaleData?.customer_name || "Cliente General",
                cedula: initialSaleData?.customer_cedula || "",
                phone: initialSaleData?.customer_phone || "",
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
                description: it.name || `Producto #${it.product_id}`,
                quantity: Number(it.quantity) || 1,
                unitPriceUsd: Number(it.unit_price_usd) || 0
            })) : [
                { id: '1', code: 'PROD-01', description: 'Aceite Vegetal 1L', quantity: 2, unitPriceUsd: 2.50 },
                { id: '2', code: 'PROD-02', description: 'Harina de Trigo 1Kg', quantity: 3, unitPriceUsd: 1.20 }
            ],
            taxRatePercent: 0,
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

    // Load saved template from localStorage on mount if available
    useEffect(() => {
        try {
            const saved = localStorage.getItem('facturero_custom_config');
            if (saved && !initialSaleData) {
                const parsed = JSON.parse(saved);
                setConfig(prev => ({
                    ...parsed,
                    // Keep fresh date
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
            setTimeout(() => setSavedNotice(false), 3000);
        } catch (e) {
            alert("No se pudo guardar la plantilla en el navegador");
        }
    };

    const handleResetEnvDefaults = () => {
        if (confirm("¿Deseas restablecer los datos de la empresa con los valores del archivo .env?")) {
            setConfig(getDefaultConfig());
        }
    };

    const handleDownloadPDF = () => {
        generateFactureroPdf(config, 'download');
    };

    const handlePreviewPDF = () => {
        generateFactureroPdf(config, 'preview');
    };

    return (
        <div className="min-h-screen bg-slate-100 dark:bg-slate-950 p-4 md:p-6 text-slate-900 dark:text-slate-100">
            {/* Top Toolbar */}
            <div className="max-w-7xl mx-auto mb-6 flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-3">
                    <Link
                        href="/sales"
                        className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </Link>
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">Facturero Personalizado</h1>
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                                {config.paperFormat === 'a4' ? 'A4' : 'Carta (Letter)'}
                            </span>
                        </div>
                        <p className="text-xs text-slate-500">Diseñador y Generador de Facturas con Motivos y Marca de Agua</p>
                    </div>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap w-full sm:w-auto justify-end">
                    <button
                        onClick={handleSaveTemplate}
                        title="Guardar Formato (Temporal)"
                        className="cursor-pointer flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-indigo-500 dark:bg-slate-800 hover:bg-indigo-600 dark:hover:bg-slate-700 text-white dark:text-slate-200 transition-all"
                    >
                        <Save className="w-4 h-4" />
                        {savedNotice ? "¡Guardado!" : "Guardar Plantilla"}
                    </button>
                    <button
                        onClick={handlePreviewPDF}
                        title="Imprimir en PDF (vista Previa)"
                        className="cursor-pointer flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl text-white bg-orange-600/70 dark:bg-orange-400 hover:bg-orange-500 dark:hover:bg-orange-500 dark:text-white shadow transition-all"
                    >
                        <Printer className="w-4 h-4" /> Imprimir / Vista PDF
                    </button>
                    <button
                        onClick={handleDownloadPDF}
                        title="Descargar Formato"
                        className="cursor-pointer flex items-center gap-2 px-5 py-2 text-xs font-black rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-500/25 transition-all"
                    >
                        <Download className="w-4 h-4" /> Descargar PDF
                    </button>
                </div>
            </div>

            {/* Main Workspace Layout */}
            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column: Control Panel */}
                <div className="lg:col-span-5 w-full">
                    <FactureroControlPanel
                        config={config}
                        onChange={setConfig}
                        onResetEnvDefaults={handleResetEnvDefaults}
                    />
                </div>

                {/* Right Column: Live Paper Preview */}
                <div className="lg:col-span-7 w-full flex flex-col items-center lg:sticky lg:top-6">
                    <div className="w-full bg-slate-200/60 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-300/60 dark:border-slate-800/60 flex flex-col items-center">
                        <div className="w-full flex justify-between items-center mb-2 px-2 text-xs text-slate-500 font-bold uppercase tracking-wider flex-shrink-0">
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
        </div>
    );
}
