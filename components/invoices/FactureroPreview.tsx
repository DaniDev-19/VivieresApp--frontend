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
    const aspectRatioClass = isA4 ? "aspect-[210/297]" : "aspect-[215.9/279.4]";

    // Totals calculations
    const subtotalUsd = config.items.reduce((acc, item) => acc + (item.quantity * item.unitPriceUsd), 0);
    const taxUsd = subtotalUsd * ((config.taxRatePercent || 0) / 100);
    const deliveryUsd = config.deliveryFeeUsd || 0;
    const totalUsd = subtotalUsd + taxUsd + deliveryUsd;
    const totalVes = totalUsd * (config.bcvRate || 1);

    const primaryColor = config.primaryColor || '#4f46e5';

    return (
        <div className="w-full flex justify-center py-4 px-2 select-none">
            {/* Paper Sheet Container */}
            <div
                className={`relative w-full max-w-[21.5cm] ${aspectRatioClass} bg-white text-gray-900 shadow-2xl rounded-sm border border-gray-200 p-8 flex flex-col justify-between overflow-hidden transition-all duration-300`}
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

                    {config.theme === 'creative' && (
                        <div className="mb-6 flex justify-between items-start border-b border-gray-100 pb-4">
                            <div className="flex items-center gap-3">
                                {config.business.logoUrl && (
                                    <img src={config.business.logoUrl} alt="Logo" className="h-14 w-auto object-contain" />
                                )}
                                <div>
                                    <h1 className="text-2xl font-black uppercase" style={{ color: primaryColor }}>
                                        {config.business.name || "NOMBRE DE TU EMPRESA"}
                                    </h1>
                                    <p className="text-xs font-bold text-gray-400">RIF: {config.business.rif}</p>
                                </div>
                            </div>
                            <div className="text-right">
                                <h2 className="text-lg font-bold text-gray-800">FACTURA DE VENTA</h2>
                                <p className="text-sm font-black" style={{ color: primaryColor }}>#{config.invoiceNumber || "000001"}</p>
                            </div>
                        </div>
                    )}

                    {/* Business Sub-details */}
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

                    {/* Customer Box */}
                    <div className="mb-6 bg-slate-50/80 border border-slate-200/80 rounded-xl p-4">
                        <div className="flex items-center justify-between border-b border-slate-200/60 pb-2 mb-2">
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
                                <User className="w-3 h-3" /> Datos del Cliente / Facturar A
                            </span>
                        </div>
                        <div className="grid grid-cols-2 text-xs gap-x-4 gap-y-1">
                            <div>
                                <p className="font-bold text-slate-800">{config.customer.name || "Cliente General"}</p>
                                <p className="text-slate-500 text-[11px]">CI / RIF: {config.customer.cedula || "N/A"}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-slate-600 text-[11px]">Teléfono: {config.customer.phone || "N/A"}</p>
                                <p className="text-slate-500 text-[11px] truncate">{config.customer.address || "N/A"}</p>
                            </div>
                        </div>
                    </div>

                    {/* Items Table */}
                    <div className="mb-6">
                        <table className="w-full text-left text-xs border-collapse">
                            <thead>
                                <tr className="text-white uppercase font-bold text-[10px] tracking-wider" style={{ backgroundColor: primaryColor }}>
                                    <th className="p-2.5 rounded-tl-lg">Descripción</th>
                                    <th className="p-2.5 text-center">Cant.</th>
                                    <th className="p-2.5 text-right">P. Unit ($)</th>
                                    <th className="p-2.5 text-right">Total ($)</th>
                                    <th className="p-2.5 text-right rounded-tr-lg">Total (Bs)</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 border-b border-gray-200 text-gray-700">
                                {config.items.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="py-8 text-center text-gray-400 italic text-xs">
                                            No hay productos agregados a la factura
                                        </td>
                                    </tr>
                                ) : (
                                    config.items.map((item, idx) => {
                                        const lineUsd = item.quantity * item.unitPriceUsd;
                                        const lineVes = lineUsd * (config.bcvRate || 1);
                                        return (
                                            <tr key={item.id || idx} className="hover:bg-gray-50/50">
                                                <td className="p-2.5 font-medium">
                                                    <div>{item.description}</div>
                                                    {item.code && <span className="text-[9px] text-gray-400 font-mono">Cód: {item.code}</span>}
                                                </td>
                                                <td className="p-2.5 text-center font-semibold">{item.quantity}</td>
                                                <td className="p-2.5 text-right">${item.unitPriceUsd.toFixed(2)}</td>
                                                <td className="p-2.5 text-right font-semibold text-gray-900">${lineUsd.toFixed(2)}</td>
                                                <td className="p-2.5 text-right font-medium text-gray-500">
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
                        <div className="w-56 space-y-1.5 text-xs">
                            <div className="flex justify-between text-gray-500">
                                <span>Subtotal:</span>
                                <span className="font-semibold text-gray-800">${subtotalUsd.toFixed(2)}</span>
                            </div>
                            {config.taxRatePercent > 0 && (
                                <div className="flex justify-between text-gray-500">
                                    <span>IVA ({config.taxRatePercent}%):</span>
                                    <span className="font-semibold text-gray-800">${taxUsd.toFixed(2)}</span>
                                </div>
                            )}
                            {deliveryUsd > 0 && (
                                <div className="flex justify-between text-gray-500">
                                    <span>Delivery:</span>
                                    <span className="font-semibold text-gray-800">${deliveryUsd.toFixed(2)}</span>
                                </div>
                            )}

                            {/* TOTAL BADGE */}
                            <div className="flex justify-between items-center text-white p-2.5 rounded-lg shadow-sm font-bold mt-2" style={{ backgroundColor: primaryColor }}>
                                <span className="uppercase text-[10px] tracking-wider">TOTAL USD:</span>
                                <span className="text-base font-black">${totalUsd.toFixed(2)}</span>
                            </div>

                            <div className="text-right pt-1">
                                <p className="text-[11px] font-bold text-gray-700">
                                    Bs. {new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(totalVes)}
                                </p>
                                <p className="text-[9px] text-gray-400">Tasa BCV: {config.bcvRate.toFixed(2)} VES/USD</p>
                            </div>
                        </div>
                    </div>

                    {/* Signatures */}
                    {config.showSignatures && (
                        <div className="grid grid-cols-2 gap-12 pt-10 text-center text-[10px] text-gray-500">
                            <div>
                                <div className="border-t border-gray-300 pt-1 font-semibold">Entregado Por / Emisor</div>
                            </div>
                            <div>
                                <div className="border-t border-gray-300 pt-1 font-semibold">Recibido Conforme / Cliente</div>
                            </div>
                        </div>
                    )}

                    <div className="mt-6 text-center text-[9px] text-gray-400 uppercase tracking-widest">
                        {config.terms || "Gracias por su preferencia • Facturero ViveresApp"}
                    </div>
                </div>
            </div>
        </div>
    );
}
