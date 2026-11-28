"use client";

import { Printer, Download, X, FileText, Palette } from "lucide-react";
import { jsPDF } from "jspdf";
import autoTable from 'jspdf-autotable';
import Link from 'next/link';
import { useBusinessConfig } from "@/hooks/useBusinessConfig";

interface SaleInvoiceProps {
    sale: {
        id: number;
        items: any[];
        total_amount_usd: number;
        total_tax_usd?: number;
        delivery_amount_usd?: number;
        created_at: string;
        payments: any[];
        customer_name?: string;
        customer_cedula?: string;
        customer_phone?: string;
        customer_address?: string;
    };
    rates: any;
    onClose: () => void;
}

export function SaleInvoice({ sale, rates, onClose }: SaleInvoiceProps) {
    const { config } = useBusinessConfig();
    const biz = config.business_info;
    const effectiveRate = sale.payments?.find(p => p.currency === 'VES')?.exchange_rate || rates?.BCV || 0;

    const handleDownloadPDF = () => {
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.width;

        // --- Header ---
        doc.setFontSize(22);
        doc.setTextColor(63, 81, 181); // Indigo color
        const businessName = biz.name || process.env.NEXT_PUBLIC_BUSINESS_NAME || "VIVERES APP";
        doc.text(businessName.toUpperCase(), 20, 25);

        // Right side: Invoice Info (independent fixed positions)
        doc.setTextColor(0);
        doc.setFontSize(14);
        doc.setFont("helvetica", "bold");
        doc.text("FACTURA DE VENTA", pageWidth - 20, 25, { align: "right" });

        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.text(`N°: #${sale.id.toString().padStart(6, '0')}`, pageWidth - 20, 32, { align: "right" });
        doc.text(`Fecha: ${new Date(sale.created_at).toLocaleDateString('es-VE')}`, pageWidth - 20, 37, { align: "right" });
        doc.text(`Hora: ${new Date(sale.created_at).toLocaleTimeString('es-VE')}`, pageWidth - 20, 42, { align: "right" });

        // Left side: Business Info with dynamic Y and wrapping
        doc.setFontSize(10);
        doc.setTextColor(100);

        let leftY = 32;
        doc.text(`RIF: ${biz.rif || process.env.NEXT_PUBLIC_BUSINESS_RIF || "J-12345678-9"}`, 20, leftY);
        leftY += 5;
        doc.text(`Teléfono: ${biz.phone || process.env.NEXT_PUBLIC_BUSINESS_PHONE || "0412-1234567"}`, 20, leftY);
        leftY += 5;

        // Wrap address to width of 100mm to leave room for the right column
        const addressText = `Dirección: ${biz.address || process.env.NEXT_PUBLIC_BUSINESS_ADDRESS || "Venezuela"}`;
        const addressLines = doc.splitTextToSize(addressText, 100);
        doc.text(addressLines, 20, leftY);
        leftY += addressLines.length * 4.5; // shift down by lines count times line height

        const businessEmail = biz.email || process.env.NEXT_PUBLIC_BUSINESS_EMAIL;
        if (businessEmail) {
            doc.text(`Email: ${businessEmail}`, 20, leftY);
            leftY += 5;
        }

        // Draw line below the highest elements
        const dividerY = Math.max(leftY + 2, 48);
        doc.setLineWidth(0.5);
        doc.setDrawColor(200);
        doc.line(20, dividerY, pageWidth - 20, dividerY);

        const offset = dividerY - 48; // Shift all subsequent hardcoded Y values by this offset

        // --- Client Info ---
        doc.setFontSize(11);
        doc.setFont("helvetica", "bold");
        doc.text("DATOS DEL CLIENTE", 25, 58 + offset);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.text(`Nombre: ${sale.customer_name || "Cliente General"}`, 25, 65 + offset);
        doc.text(`CI/RIF: ${sale.customer_cedula || "N/A"}`, 25, 71 + offset);
        doc.text(`Teléfono: ${sale.customer_phone || "N/A"}`, 25, 77 + offset);

        // Wrap the client address to prevent overflow!
        const clientAddressText = `Dirección: ${sale.customer_address || "N/A"}`;
        const clientAddressLines = doc.splitTextToSize(clientAddressText, 160);
        doc.text(clientAddressLines, 25, 83 + offset);

        // Calculate tableStartY based on client address lines count
        const tableStartY = 95 + offset + (clientAddressLines.length - 1) * 5;

        const fmtBs = (valUsd: number) =>
            `Bs. ${new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(valUsd * effectiveRate)}`;

        // --- Items Table (Montos en Bolívares Bs. según normativa SENIAT) ---
        const tableData = sale.items.map(item => {
            const productCode = item.code || item.barcode;
            const desc = productCode
                ? `${item.name || `Producto #${item.product_id}`}\nCódigo: ${productCode}`
                : (item.name || `Producto #${item.product_id}`);
            return [
                desc,
                item.quantity.toString(),
                fmtBs(item.unit_price_usd),
                fmtBs(item.quantity * item.unit_price_usd),
            ];
        });

        autoTable(doc, {
            startY: tableStartY,
            head: [['Descripción', 'Cant.', 'P. Unit (Bs.)', 'Total (Bs.)']],
            body: tableData,
            theme: 'striped',
            headStyles: { fillColor: [63, 81, 181] },
            styles: { fontSize: 9 },
            columnStyles: {
                0: { cellWidth: 'auto' },
                1: { halign: 'center', cellWidth: 18 },
                2: { halign: 'right', cellWidth: 38 },
                3: { halign: 'right', cellWidth: 40 },
            },
            margin: { left: 20, right: 20 }
        });

        const finalY = (doc as any).lastAutoTable.finalY + 10;

        // --- Totals (en Bolívares Bs.) ---
        const subtotal = sale.total_amount_usd - (sale.total_tax_usd || 0) - (sale.delivery_amount_usd || 0);
        const rightCol = pageWidth - 20;

        doc.setFontSize(10);
        doc.text("Base Imponible:", rightCol - 45, finalY);
        doc.text(fmtBs(subtotal), rightCol, finalY, { align: "right" });

        let currentY = finalY + 6;

        if (sale.total_tax_usd && sale.total_tax_usd > 0) {
            doc.text("IVA (16%):", rightCol - 45, currentY);
            doc.text(fmtBs(sale.total_tax_usd), rightCol, currentY, { align: "right" });
            currentY += 6;
        } else {
            doc.text("Exento (E):", rightCol - 45, currentY);
            doc.text("Bs. 0,00", rightCol, currentY, { align: "right" });
            currentY += 6;
        }

        if (sale.delivery_amount_usd && sale.delivery_amount_usd > 0) {
            doc.text("Delivery:", rightCol - 45, currentY);
            doc.text(fmtBs(sale.delivery_amount_usd), rightCol, currentY, { align: "right" });
            currentY += 6;
        }

        doc.setFontSize(11);
        doc.setFont("helvetica", "bold");
        doc.rect(rightCol - 65, currentY - 4, 65, 10);
        doc.text("TOTAL:", rightCol - 60, currentY + 3);
        doc.text(fmtBs(sale.total_amount_usd), rightCol - 2, currentY + 3, { align: "right" });

        // --- Payments (en Bolívares Bs.) ---
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.text("MÉTODOS DE PAGO", 20, finalY);
        doc.setFont("helvetica", "normal");
        let payY = finalY + 6;
        sale.payments.forEach(p => {
            const amountStr = p.currency === 'VES'
                ? `Bs. ${new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(p.amount)}`
                : fmtBs(p.amount);
            doc.text(`• ${p.method.replace('_', ' ')}: ${amountStr}`, 20, payY);
            payY += 5;
        });

        // --- Footer ---
        // NOTA SENIAT (oculta al cliente): Requiere imprenta autorizada por el SENIAT para validez fiscal
        doc.setFontSize(8);
        doc.setTextColor(150);
        const footerText = "Gracias por su preferencia.";
        doc.text(footerText, pageWidth / 2, 280, { align: "center" });
        doc.setFontSize(7);
        doc.text("Powered by ViveresApp - La solución tecnológica para tu negocio", pageWidth / 2, 285, { align: "center" });

        doc.save(`Factura_${sale.id}.pdf`);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-4 backdrop-blur-md">
            <div className="relative w-full max-w-4xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[95vh]">
                {/* Header Modal */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 sm:p-6 border-b border-gray-100 bg-gray-50/50 shrink-0">
                    <div className="flex items-center justify-between sm:justify-start gap-3">
                        <div className="flex items-center gap-2.5 sm:gap-3">
                            <div className="p-2 bg-indigo-100 rounded-xl text-indigo-600 shrink-0">
                                <FileText className="w-5 h-5 sm:w-6 sm:h-6" />
                            </div>
                            <div>
                                <h3 className="text-base sm:text-xl font-bold text-gray-900 leading-tight">Vista Previa: Factura Formal</h3>
                                <p className="text-[10px] sm:text-xs text-gray-500 uppercase tracking-widest font-bold">Documento Administrativo</p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="sm:hidden rounded-xl bg-white border border-gray-200 p-2 text-gray-500 hover:bg-gray-50 transition-colors"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>
                    <div className="grid grid-cols-2 sm:flex gap-2">
                        <Link
                            href="/sales/facturero"
                            title="Dirigirse a Diseñador de Facturas"
                            className="cursor-pointer flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 sm:px-4 sm:py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-slate-900 transition-all shadow-sm"
                        >
                            <Palette className="h-4 w-4 shrink-0" />
                            <span className="truncate">Diseñador</span>
                        </Link>
                        <button
                            onClick={handleDownloadPDF}
                            title="Descargar en PDF"
                            className="cursor-pointer flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 sm:px-6 sm:py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-indigo-700 shadow-lg shadow-indigo-500/20 transition-all"
                        >
                            <Download className="h-4 w-4 shrink-0" />
                            <span>Descargar PDF</span>
                        </button>
                        <button
                            onClick={onClose}
                            className="hidden sm:flex rounded-xl bg-white border border-gray-200 p-2.5 text-gray-500 hover:bg-gray-50 transition-colors"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>
                </div>

                {/* Body - Formal Invoice Preview */}
                <div className="p-2.5 sm:p-6 md:p-8 flex-1 overflow-y-auto bg-gray-100/50 custom-scrollbar">
                    <div className="bg-white p-4 sm:p-8 md:p-12 shadow-sm border border-gray-200 mx-auto max-w-[21cm] flex flex-col gap-6 sm:gap-10 text-gray-800 font-sans rounded-xl sm:rounded-none">
                        {/* Header Section */}
                        <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                            <div className="min-w-0 w-full sm:w-auto">
                                <h1 className="text-xl sm:text-3xl md:text-4xl font-black text-indigo-600 mb-2 tracking-tight uppercase break-words leading-tight">
                                    {biz.name || process.env.NEXT_PUBLIC_BUSINESS_NAME || "VIVERES APP"}
                                </h1>
                                <div className="text-xs sm:text-sm text-gray-500 font-medium space-y-1">
                                    <p>RIF: {biz.rif || process.env.NEXT_PUBLIC_BUSINESS_RIF || "J-12345678-9"}</p>
                                    <p className="break-words">{biz.address || process.env.NEXT_PUBLIC_BUSINESS_ADDRESS || "Venezuela"}</p>
                                    <p>{biz.phone || process.env.NEXT_PUBLIC_BUSINESS_PHONE || "0412-1234567"}</p>
                                    {(biz.email || process.env.NEXT_PUBLIC_BUSINESS_EMAIL) && (
                                        <p className="break-all">{biz.email || process.env.NEXT_PUBLIC_BUSINESS_EMAIL}</p>
                                    )}
                                </div>
                            </div>
                            <div className="text-left sm:text-right w-full sm:w-auto shrink-0 border-t sm:border-t-0 pt-3 sm:pt-0 border-gray-100">
                                <h2 className="text-lg sm:text-2xl font-black text-gray-900 mb-1.5 sm:mb-4">FACTURA</h2>
                                <div className="space-y-0.5 sm:space-y-1 text-xs sm:text-sm">
                                    <p className="font-bold">N° de Control: <span className="text-indigo-600">#{sale.id.toString().padStart(6, '0')}</span></p>
                                    <p>Fecha: {new Date(sale.created_at).toLocaleDateString('es-VE')}</p>
                                    <p>Hora: {new Date(sale.created_at).toLocaleTimeString('es-VE')}</p>
                                </div>
                            </div>
                        </div>

                        {/* Client Info */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-8 border-t border-b border-gray-100 py-4 sm:py-8">
                            <div>
                                <h3 className="text-[11px] sm:text-xs font-black text-gray-400 uppercase tracking-widest mb-2 sm:mb-4">FACTURAR A:</h3>
                                <div className="space-y-1 sm:space-y-2 text-xs sm:text-sm">
                                    <p className="text-base sm:text-lg font-bold text-gray-900 break-words">{sale.customer_name || "Cliente General"}</p>
                                    {sale.customer_cedula && <p className="font-medium">CI/RIF: {sale.customer_cedula}</p>}
                                    {sale.customer_phone && <p className="text-gray-600">{sale.customer_phone}</p>}
                                    {sale.customer_address && <p className="text-gray-500 break-words">{sale.customer_address}</p>}
                                </div>
                            </div>
                            <div className="bg-gray-50 rounded-xl sm:rounded-2xl p-4 sm:p-6">
                                <h3 className="text-[11px] sm:text-xs font-black text-gray-400 uppercase tracking-widest mb-2 sm:mb-4">MÉTODOS DE PAGO:</h3>
                                <div className="space-y-2">
                                    {sale.payments?.map((p, idx) => (
                                        <div key={idx} className="flex justify-between items-center gap-2 text-xs sm:text-sm font-medium">
                                            <span className="text-gray-600 uppercase truncate">{p.method.replace('_', ' ')}</span>
                                            <span className="font-bold text-gray-900 shrink-0">
                                                {p.currency === 'VES' ?
                                                    `Bs. ${new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(p.amount)}` :
                                                    `Bs. ${new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(p.amount * effectiveRate)}`
                                                }
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Table (en Bolívares Bs.) */}
                        <div className="flex-1 overflow-x-auto -mx-2 px-2 sm:mx-0 sm:px-0">
                            <table className="w-full min-w-[420px] sm:min-w-0 text-left">
                                <thead className="border-b-2 border-indigo-600">
                                    <tr>
                                        <th className="py-2.5 sm:py-4 font-black uppercase text-[10px] sm:text-xs tracking-wider text-indigo-600">Descripción</th>
                                        <th className="py-2.5 sm:py-4 font-black uppercase text-[10px] sm:text-xs tracking-wider text-indigo-600 text-center">Cant.</th>
                                        <th className="py-2.5 sm:py-4 font-black uppercase text-[10px] sm:text-xs tracking-wider text-indigo-600 text-right">P. Unit (Bs.)</th>
                                        <th className="py-2.5 sm:py-4 font-black uppercase text-[10px] sm:text-xs tracking-wider text-indigo-600 text-right">Total (Bs.)</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {sale.items.map((item, idx) => (
                                        <tr key={idx}>
                                            <td className="py-2.5 sm:py-4 pr-2 text-xs sm:text-sm font-bold text-gray-900">
                                                <div className="flex flex-col items-start">
                                                    <span>{item.name || `Producto #${item.product_id}`}</span>
                                                    {(item.code || item.barcode) && (
                                                        <span className="text-[10px] text-gray-400 font-mono mt-1 bg-gray-50 rounded px-1.5 py-0.5 border border-gray-100">
                                                            Código: {item.code || item.barcode}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="py-2.5 sm:py-4 text-xs sm:text-sm text-gray-600 text-center">{item.quantity}</td>
                                            <td className="py-2.5 sm:py-4 text-xs sm:text-sm text-gray-600 text-right whitespace-nowrap">
                                                Bs. {new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(item.unit_price_usd * effectiveRate)}
                                            </td>
                                            <td className="py-2.5 sm:py-4 text-xs sm:text-sm font-bold text-gray-900 text-right whitespace-nowrap">
                                                Bs. {new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(item.quantity * item.unit_price_usd * effectiveRate)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Footer Totals (en Bolívares Bs.) */}
                        <div className="flex justify-end pt-4 sm:pt-8">
                            <div className="w-full sm:w-72 space-y-2.5 sm:space-y-3">
                                <div className="flex justify-between text-xs sm:text-sm">
                                    <span className="text-gray-500 font-bold uppercase tracking-widest text-[10px]">Base Imponible:</span>
                                    <span className="font-bold">
                                        Bs. {new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format((sale.total_amount_usd - (sale.total_tax_usd || 0) - (sale.delivery_amount_usd || 0)) * effectiveRate)}
                                    </span>
                                </div>
                                {sale.total_tax_usd && sale.total_tax_usd > 0 ? (
                                    <div className="flex justify-between text-xs sm:text-sm">
                                        <span className="text-gray-500 font-bold uppercase tracking-widest text-[10px]">IVA (16%):</span>
                                        <span className="font-bold">
                                            Bs. {new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(sale.total_tax_usd * effectiveRate)}
                                        </span>
                                    </div>
                                ) : (
                                    <div className="flex justify-between text-xs sm:text-sm">
                                        <span className="text-gray-500 font-bold uppercase tracking-widest text-[10px]">Exento (E):</span>
                                        <span className="font-bold">Bs. 0,00</span>
                                    </div>
                                )}
                                {sale.delivery_amount_usd && sale.delivery_amount_usd > 0 ? (
                                    <div className="flex justify-between text-xs sm:text-sm">
                                        <span className="text-gray-500 font-bold uppercase tracking-widest text-[10px]">Delivery:</span>
                                        <span className="font-bold">
                                            Bs. {new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(sale.delivery_amount_usd * effectiveRate)}
                                        </span>
                                    </div>
                                ) : null}
                                <div className="flex justify-between items-center bg-indigo-600 text-white p-3.5 sm:p-4 rounded-xl shadow-lg ring-4 ring-indigo-100">
                                    <span className="font-black uppercase text-xs tracking-widest">TOTAL:</span>
                                    <span className="text-lg sm:text-xl font-black">
                                        Bs. {new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(sale.total_amount_usd * effectiveRate)}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* NOTA SENIAT (oculta al cliente): Requiere imprenta autorizada por el SENIAT para validez fiscal */}
                        <div className="mt-auto pt-8 sm:pt-16 border-t border-gray-100 text-center">
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">Gracias por su preferencia</p>
                            <p className="text-[8px] text-gray-300 font-medium mt-2 uppercase tracking-widest">Powered by ViveresApp 2026</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
