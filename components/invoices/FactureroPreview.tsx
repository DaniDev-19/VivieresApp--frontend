"use client";

import React from "react";
import { InvoiceConfig } from "@/types/facturero";
import { Building2, Phone, Mail, MapPin, User, FileText, CheckCircle2 } from "lucide-react";

interface FactureroPreviewProps {
    config: InvoiceConfig;
}

export function FactureroPreview({ config }: FactureroPreviewProps) {
    const isA4 = config.paperFormat === 'a4';
    // Aspect ratios: Carta ~ 1 : 1.294 (215.9 x 279.4), A4 ~ 1 : 1.414 (210 x 297)
    // Totals calculations
    const subtotalUsd = config.items.reduce((acc, item) => acc + (item.quantity * item.unitPriceUsd), 0);
    const taxUsd = subtotalUsd * ((config.taxRatePercent || 0) / 100);
    const deliveryUsd = config.deliveryFeeUsd || 0;
    const totalUsd = subtotalUsd + taxUsd + deliveryUsd;
    const totalVes = totalUsd * (config.bcvRate || 1);

    const primaryColor = config.primaryColor || '#4f46e5';

    return (
        <div className="w-full overflow-x-auto py-2 sm:py-4 px-1 sm:px-2 select-none">
            {/* Paper Sheet Container — maintains printable proportions with horizontal scroll on narrow phones */}
            <div
                className="relative w-full min-w-[600px] sm:min-w-0 max-w-[21.5cm] mx-auto bg-white text-gray-900 shadow-2xl rounded-sm border border-gray-200 p-6 sm:p-8 flex flex-col justify-between transition-all duration-300"
                style={{
                    fontFamily: 'Inter, system-ui, sans-serif'
                }}
            >
                {/* --- WATERMARK OVERLAY ("MARCA DE AGUA") --- */}
                {config.watermark?.enabled && config.watermark?.text && (
                    <div
                        className="absolute inset-0 pointer-events-none flex items-center justify-center z-10 overflow-hidden"
                        style={{
                            opacity: config.watermark.opacity || 0.15,
                        }}
                    >
                        <span
                            className="font-black tracking-widest uppercase whitespace-nowrap"
                            style={{
                                color: config.watermark.color || '#ef4444',
                                fontSize: `${config.watermark.fontSize || 54}px`,
                                transform: `rotate(${config.watermark.angle || -45}deg)`,
                            }}
                        >
                            {config.watermark.text}
                        </span>
                    </div>
                )}

                {/* --- HEADER SECTION BY THEME --- */}
                <div>
                    {config.theme === 'corporate' && (
                        <div className="mb-6 pt-2">
                            {/* Absolute top accent line extending 100% corner to corner */}
                            <div className="absolute top-0 left-0 right-0 h-3 rounded-t-sm" style={{ backgroundColor: primaryColor }} />
                            <div className="flex justify-between items-start">
                                <div className="flex items-center gap-4">
                                    {config.business.logoUrl && (
                                        <img src={config.business.logoUrl} alt="Logo" className="h-16 w-auto object-contain rounded" />
                                    )}
                                    <div>
                                        <h1 className="text-2xl font-black uppercase tracking-tight" style={{ color: primaryColor }}>
                                            {config.business.name || "NOMBRE DE TU EMPRESA"}
                                        </h1>
                                        <p className="text-xs font-bold text-gray-500">RIF: {config.business.rif || "J-00000000-0"}</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <h2 className="text-xl font-black text-gray-800 tracking-wider">FACTURA</h2>
                                    <p className="text-sm font-bold text-gray-600">N° #{config.invoiceNumber || "000001"}</p>
                                    {config.controlNumber && <p className="text-xs text-gray-400">Ctrl: {config.controlNumber}</p>}
                                </div>
                            </div>
                        </div>
                    )}

                    {config.theme === 'modern' && (
                        <div className="mb-6 bg-slate-900 text-white p-5 shadow-sm flex justify-between items-center w-[calc(100%+4rem)] -ml-8 -mr-8 -mt-8 rounded-t-sm">
                            <div className="flex items-center gap-3">
                                {config.business.logoUrl && (
                                    <img src={config.business.logoUrl} alt="Logo" className="h-12 w-auto object-contain bg-white/10 rounded p-1" />
                                )}
                                <div>
                                    <h1 className="text-xl font-black uppercase tracking-tight text-white">
                                        {config.business.name || "NOMBRE DE TU EMPRESA"}
                                    </h1>
                                    <p className="text-xs text-slate-300">RIF: {config.business.rif || "J-00000000-0"}</p>
                                </div>
                            </div>
                            <div className="text-right">
                                <span className="inline-block px-3 py-1 bg-white/10 rounded-full text-xs font-bold uppercase tracking-widest text-slate-200 mb-1">
                                    FACTURA
                                </span>
                                <h2 className="text-lg font-black text-white">#{config.invoiceNumber || "000001"}</h2>
                            </div>
                        </div>
                    )}

                    {config.theme === 'classic' && (
                        <div className="mb-6 border-b-2 border-double border-gray-800 pb-4">
                            <div className="flex justify-between items-start">
                                <div>
                                    <h1 className="text-2xl font-bold uppercase text-gray-900 tracking-wide">
                                        {config.business.name || "NOMBRE DE TU EMPRESA"}
                                    </h1>
                                    <p className="text-xs font-semibold text-gray-700">RIF: {config.business.rif || "J-00000000-0"}</p>
                                </div>
                                <div className="text-right border border-gray-800 p-2 rounded bg-gray-50">
                                    <h2 className="text-sm font-bold text-gray-900 uppercase">FACTURA FISCAL</h2>
                                    <p className="text-sm font-black text-red-600">N° #{config.invoiceNumber || "000001"}</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {config.theme === 'executive' && (
                        <div className="mb-6 bg-slate-900 text-white p-6 shadow-md w-[calc(100%+4rem)] -ml-8 -mr-8 -mt-8 rounded-t-sm border-b-4" style={{ borderColor: primaryColor }}>
                            <div className="flex justify-between items-start">
                                <div className="flex items-center gap-4">
                                    {config.business.logoUrl && (
                                        <img src={config.business.logoUrl} alt="Logo" className="h-14 w-auto object-contain bg-white/10 rounded p-1" />
                                    )}
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: primaryColor }} />
                                            <h1 className="text-xl font-black uppercase tracking-tight text-white">
                                                {config.business.name || "NOMBRE DE TU EMPRESA"}
                                            </h1>
                                        </div>
                                        <p className="text-xs text-slate-300 font-medium mt-0.5">RIF: {config.business.rif || "J-00000000-0"}</p>
                                        <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-2">
                                            <span>{config.business.phone}</span>
                                            <span>•</span>
                                            <span>{config.business.address}</span>
                                        </p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <span className="inline-block px-3 py-1 bg-white/10 rounded text-[10px] font-bold uppercase tracking-widest text-slate-300 mb-1.5 border border-white/15">
                                        FACTURA
                                    </span>
                                    <h2 className="text-xl font-black tracking-tight text-white">#{config.invoiceNumber || "000001"}</h2>
                                    {config.controlNumber && <p className="text-[10px] text-slate-400 font-mono mt-0.5">Ctrl: {config.controlNumber}</p>}
                                    <p className="text-[10px] text-slate-400 mt-1">Fecha: <strong className="text-slate-200">{config.issueDate}</strong></p>
                                </div>
                            </div>
                        </div>
                    )}

                    {config.theme === 'fiscal' && (
                        <div className="mb-5 space-y-3">
                            <div className="grid grid-cols-2 gap-3">
                                {/* Emisor Box */}
                                <div className="border border-gray-800 rounded p-3 bg-white text-xs">
                                    <div className="border-b border-gray-800 pb-1 mb-2 flex items-center justify-between">
                                        <span className="font-bold text-[10px] uppercase text-gray-900">DATOS DEL EMISOR</span>
                                        <span className="text-[9px] font-mono text-gray-500 font-bold">SENIAT COMPROBANTE</span>
                                    </div>
                                    <h1 className="font-black text-sm uppercase text-gray-900 mb-0.5">
                                        {config.business.name || "NOMBRE DE TU EMPRESA"}
                                    </h1>
                                    <p className="font-bold text-gray-800 text-xs">RIF: {config.business.rif || "J-00000000-0"}</p>
                                    <p className="text-[10px] text-gray-600 mt-1">Dom. Fiscal: {config.business.address}</p>
                                    <p className="text-[10px] text-gray-600">Teléfono: {config.business.phone}</p>
                                </div>

                                {/* Factura Box */}
                                <div className="border border-gray-800 rounded p-3 bg-gray-50/50 text-xs flex flex-col justify-between">
                                    <div className="border-b border-gray-800 pb-1 mb-1 text-center">
                                        <h2 className="text-sm font-black text-gray-900 tracking-wider">FACTURA</h2>
                                    </div>
                                    <div className="space-y-1 text-right py-1">
                                        <div className="flex justify-between items-center text-xs">
                                            <span className="font-bold text-gray-700">N° FACTURA:</span>
                                            <span className="font-black font-mono text-red-600 text-sm">#{config.invoiceNumber || "000001"}</span>
                                        </div>
                                        {config.controlNumber && (
                                            <div className="flex justify-between items-center text-xs">
                                                <span className="font-bold text-gray-700">N° CONTROL:</span>
                                                <span className="font-mono font-bold text-gray-800">{config.controlNumber}</span>
                                            </div>
                                        )}
                                        <div className="flex justify-between items-center text-[11px]">
                                            <span className="text-gray-600">FECHA EMISIÓN:</span>
                                            <span className="font-bold text-gray-800">{config.issueDate}</span>
                                        </div>
                                        {config.dueDate && (
                                            <div className="flex justify-between items-center text-[11px]">
                                                <span className="text-gray-600">VENCIMIENTO:</span>
                                                <span className="font-bold text-gray-800">{config.dueDate}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Business Sub-details (if not modern/executive/fiscal) */}
                    {config.theme !== 'modern' && config.theme !== 'executive' && config.theme !== 'fiscal' && (
                        <div className="grid grid-cols-2 text-[11px] text-gray-500 mb-6 gap-2 bg-gray-50/60 p-3 rounded-lg border border-gray-100">
                            <div className="space-y-0.5">
                                <p className="flex items-center gap-1.5 font-medium"><Phone className="w-3 h-3 text-gray-400" /> {config.business.phone}</p>
                                <p className="flex items-center gap-1.5 font-medium"><MapPin className="w-3 h-3 text-gray-400" /> {config.business.address}</p>
                            </div>
                            <div className="space-y-0.5 text-right">
                                {config.business.email && <p className="flex items-center justify-end gap-1.5 font-medium"><Mail className="w-3 h-3 text-gray-400" /> {config.business.email}</p>}
                                <p className="font-semibold text-gray-700">Fecha Emisión: <span className="font-normal">{config.issueDate}</span></p>
                                {config.dueDate && <p className="font-semibold text-gray-700">Vencimiento: <span className="font-normal">{config.dueDate}</span></p>}
                            </div>
                        </div>
                    )}

                    {/* Customer Box */}
                    <div className={`mb-6 ${
                        config.theme === 'fiscal' 
                            ? 'border border-gray-800 rounded p-3 bg-white' 
                            : config.theme === 'executive'
                            ? 'bg-slate-50 border border-slate-300 rounded-xl p-4'
                            : 'bg-slate-50/80 border border-slate-200/80 rounded-xl p-4'
                    }`}>
                        <div className={`flex items-center justify-between pb-2 mb-2 ${config.theme === 'fiscal' ? 'border-b border-gray-800' : 'border-b border-slate-200/60'}`}>
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-700 flex items-center gap-1">
                                <User className="w-3 h-3" /> Datos del Cliente / Receptor de la Factura
                            </span>
                        </div>
                        <div className="grid grid-cols-2 text-xs gap-x-4 gap-y-1">
                            <div>
                                <p className="font-bold text-slate-800">{config.customer.name || "Cliente General"}</p>
                                <p className="text-slate-600 text-[11px]">CI / RIF: <strong>{config.customer.cedula || "N/A"}</strong></p>
                            </div>
                            <div className="text-right">
                                <p className="text-slate-600 text-[11px]">Teléfono: {config.customer.phone || "N/A"}</p>
                                <p className="text-slate-500 text-[11px] truncate">{config.customer.address || "N/A"}</p>
                            </div>
                        </div>
                    </div>

                    {/* Items Table */}
                    <div className="mb-6">
                        <table className={`w-full text-left text-xs border-collapse ${config.theme === 'fiscal' ? 'border border-gray-800' : ''}`}>
                            <thead>
                                <tr 
                                    className={`uppercase font-bold text-[10px] tracking-wider ${
                                        config.theme === 'fiscal'
                                            ? 'bg-gray-100 text-gray-900 border-b border-gray-800'
                                            : config.theme === 'executive'
                                            ? 'bg-slate-900 text-white'
                                            : 'text-white'
                                    }`} 
                                    style={config.theme !== 'fiscal' && config.theme !== 'executive' ? { backgroundColor: primaryColor } : {}}
                                >
                                    <th className={`p-2.5 ${config.theme === 'fiscal' ? 'border-r border-gray-800' : 'rounded-tl-lg'}`}>Descripción del Producto</th>
                                    <th className={`p-2.5 text-center ${config.theme === 'fiscal' ? 'border-r border-gray-800' : ''}`}>Cant.</th>
                                    <th className={`p-2.5 text-right ${config.theme === 'fiscal' ? 'border-r border-gray-800' : ''}`}>P. Unit (Bs.)</th>
                                    <th className={`p-2.5 text-right ${config.theme === 'fiscal' ? '' : 'rounded-tr-lg'}`}>Total (Bs.)</th>
                                </tr>
                            </thead>
                            <tbody className={`divide-y text-gray-700 ${config.theme === 'fiscal' ? 'divide-gray-800 border-b border-gray-800' : 'divide-gray-100 border-b border-gray-200'}`}>
                                {config.items.length === 0 ? (
                                    <tr>
                                        <td colSpan={4} className="py-8 text-center text-gray-400 italic text-xs">
                                            No hay productos agregados a la factura
                                        </td>
                                    </tr>
                                ) : (
                                    config.items.map((item, idx) => {
                                        const rate = config.bcvRate || 1;
                                        const unitVes = item.unitPriceUsd * rate;
                                        const lineVes = item.quantity * unitVes;
                                        return (
                                            <tr key={item.id || idx} className={config.theme === 'fiscal' ? 'hover:bg-gray-50' : 'hover:bg-gray-50/50'}>
                                                <td className={`p-2.5 font-medium ${config.theme === 'fiscal' ? 'border-r border-gray-800' : ''}`}>
                                                    <div>{item.description}</div>
                                                    {item.code && <span className="text-[9px] text-gray-400 font-mono">Cód: {item.code}</span>}
                                                </td>
                                                <td className={`p-2.5 text-center font-semibold ${config.theme === 'fiscal' ? 'border-r border-gray-800' : ''}`}>{item.quantity}</td>
                                                <td className={`p-2.5 text-right ${config.theme === 'fiscal' ? 'border-r border-gray-800' : ''}`}>
                                                    Bs. {new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(unitVes)}
                                                </td>
                                                <td className="p-2.5 text-right font-semibold text-gray-900">
                                                    Bs. {new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(lineVes)}
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* --- FOOTER & TOTALS SECTION --- */}
                <div className="mt-auto pt-4 border-t border-gray-100">
                    <div className="flex justify-between items-start gap-6">
                        {/* Payment & Notes */}
                        <div className="flex-1 space-y-2 text-[10px]">
                            {config.paymentMethodInfo && (
                                <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-100">
                                    <p className="font-bold text-gray-700 uppercase tracking-wider mb-0.5">Formas de Pago / Banco:</p>
                                    <p className="text-gray-600 whitespace-pre-line">{config.paymentMethodInfo}</p>
                                </div>
                            )}
                            {config.notes && (
                                <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-100">
                                    <p className="font-bold text-gray-700 uppercase tracking-wider mb-0.5">Observaciones:</p>
                                    <p className="text-gray-600 whitespace-pre-line">{config.notes}</p>
                                </div>
                            )}
                        </div>

                        {/* Totals Summary */}
                        <div className={`w-64 space-y-1.5 text-xs ${config.theme === 'fiscal' ? 'border border-gray-800 p-3 rounded bg-white' : ''}`}>
                            {config.theme === 'fiscal' && (
                                <div className="border-b border-gray-800 pb-1 mb-1 font-bold text-[10px] uppercase text-gray-900 text-center">
                                    LIQUIDACIÓN DE IMPUESTOS
                                </div>
                            )}

                            <div className="flex justify-between text-gray-600">
                                <span>Base Imponible:</span>
                                <span className="font-semibold text-gray-900">
                                    Bs. {new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(subtotalUsd * (config.bcvRate || 1))}
                                </span>
                            </div>

                            {config.taxRatePercent > 0 ? (
                                <div className="flex justify-between text-gray-600">
                                    <span>IVA ({config.taxRatePercent}%):</span>
                                    <span className="font-semibold text-gray-900">
                                        Bs. {new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(taxUsd * (config.bcvRate || 1))}
                                    </span>
                                </div>
                            ) : (
                                <div className="flex justify-between text-emerald-600 font-semibold text-[11px]">
                                    <span>Exento (E):</span>
                                    <span>Bs. 0,00</span>
                                </div>
                            )}

                            {deliveryUsd > 0 && (
                                <div className="flex justify-between text-gray-600">
                                    <span>Delivery / Envío:</span>
                                    <span className="font-semibold text-gray-900">
                                        Bs. {new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(deliveryUsd * (config.bcvRate || 1))}
                                    </span>
                                </div>
                            )}

                            {/* TOTAL BADGE */}
                            <div 
                                className={`flex justify-between items-center p-2.5 rounded-lg shadow-sm font-bold mt-2 ${
                                    config.theme === 'fiscal'
                                        ? 'bg-gray-900 text-white'
                                        : config.theme === 'executive'
                                        ? 'bg-slate-900 text-white border-l-4'
                                        : 'text-white'
                                }`} 
                                style={
                                    config.theme === 'executive'
                                        ? { borderLeftColor: primaryColor }
                                        : config.theme !== 'fiscal'
                                        ? { backgroundColor: primaryColor }
                                        : {}
                                }
                            >
                                <span className="uppercase text-[10px] tracking-wider">TOTAL GENERAL:</span>
                                <span className="text-sm font-black">
                                    Bs. {new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(totalVes)}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Signatures */}
                    {config.showSignatures && (
                        <div className="grid grid-cols-2 gap-12 pt-10 text-center text-[10px] text-gray-500">
                            <div>
                                <div className="border-t border-gray-400 pt-1 font-semibold text-gray-700">Entregado Por / Emisor</div>
                            </div>
                            <div>
                                <div className="border-t border-gray-400 pt-1 font-semibold text-gray-700">Recibido Conforme / Cliente</div>
                            </div>
                        </div>
                    )}

                    <div className="mt-6 text-center text-[9px] text-gray-400 uppercase tracking-widest">
                        {config.terms || "Esta es una representación física / administrativa de la factura. Gracias por su preferencia."}
                    </div>
                </div>
            </div>
        </div>
    );
}
