"use client";

import React, { useState } from "react";
import { Download, X, Mail, Eye, MessageCircle } from "lucide-react";
import Barcode from "react-barcode";
import { QRCodeCanvas } from "qrcode.react";
import { jsPDF } from "jspdf";
import axios from "axios";
import api from "@/lib/api";
import { toast } from "sonner";

interface SaleTicketProps {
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
        customer_email?: string;
    };
    rates: any;
    onClose: () => void;
}

export function SaleTicket({ sale, rates, onClose }: SaleTicketProps) {
    const effectiveRate = sale.payments?.find(p => p.currency === 'VES')?.exchange_rate || rates?.BCV || 0;

    const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
    const [emailAddress, setEmailAddress] = useState(sale.customer_email || "");
    const [isSendingEmail, setIsSendingEmail] = useState(false);

    const handleSendEmailClick = () => {
        setEmailAddress(sale.customer_email || "");
        setIsEmailDialogOpen(true);
    };

    const confirmAndSendEmail = async () => {
        if (!emailAddress) {
            toast.error("Por favor, ingresa una dirección de correo válida.");
            return;
        }

        setIsSendingEmail(true);
        const toastId = toast.loading("Preparando y enviando correo...");

        try {
            // 1. Render HTML on Next.js frontend local api
            const renderResponse = await axios.post("/api/render-ticket", {
                sale,
                rates
            });

            const htmlContent = renderResponse.data.html;

            // 2. Call FastAPI backend to send email
            await api.post(`/sales/${sale.id}/email`, {
                email: emailAddress,
                html_content: htmlContent
            });

            toast.success("Recibo enviado exitosamente por correo electrónico.", { id: toastId });
            setIsEmailDialogOpen(false);
        } catch (error: any) {
            console.error("Error sending email:", error);
            const detail = error.response?.data?.detail || error.message || "Error desconocido";
            toast.error(`Error al enviar correo: ${detail}`, { id: toastId });
        } finally {
            setIsSendingEmail(false);
        }
    };

    const buildPDFDoc = (targetHeight?: number): { doc: jsPDF; finalY: number } => {
        const savedPaperWidth = (typeof window !== "undefined" ? localStorage.getItem("printer_paper_width") : "80mm") || "80mm";
        const is58mm = savedPaperWidth === "58mm";
        const pageWidth = is58mm ? 58 : 70; // 70mm para 80mm, 58mm para impresoras mini
        const pageHeight = targetHeight || 1000;
        const doc = new jsPDF({
            orientation: "portrait",
            unit: "mm",
            format: [pageWidth, pageHeight]
        });

        let y = 3; // Margen superior ultra compacto (3mm)

        // --- Helpers ---
        const MARGIN = 1;         // margen lateral de 1mm
        const USABLE_W = pageWidth - MARGIN * 2; // 68mm (en 80mm) o 56mm (en 58mm)
        const LINE_HEIGHT_RATIO = 1.18;

        // Centrar texto con wrap automático
        const centerText = (text: string, yPos: number, size = 8, bold = false): number => {
            doc.setFont("courier", bold ? "bold" : "normal");
            doc.setFontSize(size);
            const lines: string[] = doc.splitTextToSize(text, USABLE_W);
            const lineH = size * 0.352778 * LINE_HEIGHT_RATIO;
            lines.forEach((line: string, i: number) => {
                const lw = doc.getStringUnitWidth(line) * size / doc.internal.scaleFactor;
                const x = (pageWidth - lw) / 2;
                doc.text(line, x, yPos + i * lineH);
            });
            return lines.length * lineH;
        };

        // Texto izquierdo con wrap
        const leftText = (text: string, yPos: number, size = 7.5, bold = false): number => {
            doc.setFont("courier", bold ? "bold" : "normal");
            doc.setFontSize(size);
            const lines: string[] = doc.splitTextToSize(text, USABLE_W);
            const lineH = size * 0.352778 * LINE_HEIGHT_RATIO;
            lines.forEach((line: string, i: number) => {
                doc.text(line, MARGIN, yPos + i * lineH);
            });
            return lines.length * lineH;
        };

        // Texto derecho alineado
        const rightText = (text: string, yPos: number, size = 7.5, bold = false) => {
            doc.setFont("courier", bold ? "bold" : "normal");
            doc.setFontSize(size);
            const textWidth = doc.getStringUnitWidth(text) * size / doc.internal.scaleFactor;
            doc.text(text, pageWidth - MARGIN - textWidth, yPos);
        };

        // Fila justificada izq-der con wrap en columna izquierda
        const rowText = (left: string, right: string, yPos: number, size = 7.5, bold = false): number => {
            doc.setFont("courier", bold ? "bold" : "normal");
            doc.setFontSize(size);
            const rightWidth = doc.getStringUnitWidth(right) * size / doc.internal.scaleFactor;
            const rightX = pageWidth - MARGIN - rightWidth;
            const leftMaxW = Math.max(rightX - MARGIN - 1.5, 18);
            const lines: string[] = doc.splitTextToSize(left, leftMaxW);
            const lineH = size * 0.352778 * LINE_HEIGHT_RATIO;
            lines.forEach((line: string, i: number) => {
                doc.text(line, MARGIN, yPos + i * lineH);
            });
            doc.text(right, rightX, yPos);
            return lines.length * lineH;
        };

        // Centrar imagen (QR/Barcode)
        const centerImage = (imgData: string, yPos: number, width: number, height: number) => {
            const x = (pageWidth - width) / 2;
            doc.addImage(imgData, 'PNG', x, yPos, width, height);
        };

        const drawDashedDivider = (yPos: number) => {
            (doc as any).setLineDash([0.8, 0.8], 0);
            doc.setLineWidth(0.2);
            doc.line(MARGIN, yPos, pageWidth - MARGIN, yPos);
        };

        // --- CONTENIDO DEL PDF ---

        // 1. Header
        const businessName = process.env.NEXT_PUBLIC_BUSINESS_NAME || "VIVERES APP";
        const hTitle = centerText(businessName.toUpperCase(), y, is58mm ? 7.5 : 8, true);
        y += hTitle + 1;
        const hDesc = centerText(process.env.NEXT_PUBLIC_BUSINESS_DESCRIPTION || "\"Calidad y servicio a tu puerta\"", y, is58mm ? 5 : 5.5);
        y += hDesc + 1.1;

        drawDashedDivider(y);
        y += 2.5;

        centerText(`RIF: ${process.env.NEXT_PUBLIC_BUSINESS_RIF || "J-12345678-9"}`, y, is58mm ? 7 : 7.5, true); y += 3.2;
        centerText(`REF: ${process.env.NEXT_PUBLIC_BUSINESS_PHONE || "0412-1234567"}`, y, is58mm ? 7 : 7.5, true); y += 3.5;
        drawDashedDivider(y);
        y += 3;

        // 2. Info Venta
        const dateFormatted = `${new Date(sale.created_at).toLocaleDateString('es-VE')} ${new Date(sale.created_at).toLocaleTimeString('es-VE')}`;
        rowText(`FACTURA: #${sale.id.toString().padStart(6, '0')}`, dateFormatted, y, is58mm ? 7 : 7.5, true);
        y += 3.8;

        // Datos Cliente si existen
        if (sale.customer_name || sale.customer_cedula) {
            leftText("CLIENTE:", y, 7, true); y += 3;
            if (sale.customer_name) { leftText(sale.customer_name.substring(0, is58mm ? 26 : 35), y, 7); y += 3; }
            if (sale.customer_cedula) { leftText(`CI: ${sale.customer_cedula}`, y, 7); y += 3; }
            drawDashedDivider(y);
            y += 3;
        }

        // 3. Tabla de Productos
        doc.setFont("courier", "bold");
        doc.setFontSize(7);
        doc.text("DESCRIPCION", MARGIN, y);
        doc.text("CNT", is58mm ? 33 : 42, y);
        const totalHead = "TOTAL";
        const totalHeadW = doc.getStringUnitWidth(totalHead) * 7 / doc.internal.scaleFactor;
        doc.text(totalHead, pageWidth - MARGIN - totalHeadW, y);
        y += 1.5;
        drawDashedDivider(y);
        y += 3;

        sale.items.forEach((item) => {
            const itemTotal = item.quantity * item.unit_price_usd;
            const itemTotalBs = itemTotal * effectiveRate;

            doc.setFont("courier", "normal");
            doc.setFontSize(7.5);

            // Ancho para el nombre: 38mm (80mm) o 29mm (58mm)
            const splitName = doc.splitTextToSize(item.name || `Item #${item.product_id}`, is58mm ? 29 : 38);
            doc.text(splitName, MARGIN, y);
            doc.text(item.quantity.toString(), is58mm ? 35 : 44, y);

            const priceStr = `$${itemTotal.toFixed(2)}`;
            const priceWidth = doc.getStringUnitWidth(priceStr) * 7.5 / doc.internal.scaleFactor;
            doc.text(priceStr, pageWidth - MARGIN - priceWidth, y);

            let lineHeight = splitName.length * (7.5 * 0.352778 * 1.15);
            if (lineHeight < 3.2) lineHeight = 3.2;

            const productCode = item.code || item.barcode;
            if (productCode) {
                doc.setFontSize(6);
                doc.setFont("courier", "italic");
                doc.text(`Código: ${productCode}`, MARGIN, y + lineHeight);
                doc.setFont("courier", "normal");
                lineHeight += 2.5;
            }

            doc.setFontSize(6.5);
            const bsStr = `Bs. ${new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(itemTotalBs)}`;
            const bsWidth = doc.getStringUnitWidth(bsStr) * 6.5 / doc.internal.scaleFactor;
            doc.text(bsStr, pageWidth - MARGIN - bsWidth, y + (productCode ? lineHeight - 2.5 : lineHeight));

            y += lineHeight + 2.5;
        });

        drawDashedDivider(y);
        y += 3;

        // 4. Totales
        const subtotal = sale.total_amount_usd - (sale.total_tax_usd || 0) - (sale.delivery_amount_usd || 0);
        const subtotalBs = subtotal * effectiveRate;

        rowText("SUBTOTAL:", `$${subtotal.toFixed(2)}`, y, 7.5, true); y += 2.8;
        const subBsStr = `Bs. ${new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(subtotalBs)}`;
        rightText(subBsStr, y, 6.5); y += 3.2;

        if (sale.total_tax_usd && sale.total_tax_usd > 0) {
            rowText("IVA:", `$${sale.total_tax_usd.toFixed(2)}`, y, 7.5, true); y += 2.8;
            const taxBsStr = `Bs. ${new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(sale.total_tax_usd * effectiveRate)}`;
            rightText(taxBsStr, y, 6.5); y += 3.2;
        }

        if (sale.delivery_amount_usd && sale.delivery_amount_usd > 0) {
            rowText("DELIVERY:", `$${sale.delivery_amount_usd.toFixed(2)}`, y, 7.5, true); y += 2.8;
            const delBsStr = `Bs. ${new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(sale.delivery_amount_usd * effectiveRate)}`;
            rightText(delBsStr, y, 6.5); y += 3.2;
        }

        drawDashedDivider(y);
        y += 3;

        rowText("TOTAL:", `$${sale.total_amount_usd.toFixed(2)}`, y, 9, true); y += 3.8;
        const totalBsStr = `Bs. ${new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(sale.total_amount_usd * effectiveRate)}`;
        rightText(totalBsStr, y, 7.5, true); y += 4.5;

        // 5. Pagos
        drawDashedDivider(y);
        y += 2.5;
        leftText("METODOS DE PAGO:", y, 7, true); y += 3;
        sale.payments.forEach(p => {
            const amountStr = p.currency === 'VES' ?
                `Bs. ${new Intl.NumberFormat('es-VE').format(p.amount)}` :
                `$${p.amount.toFixed(2)}`;
            rowText(p.method.replace('_', ' '), amountStr, y, 7); y += 3;
        });

        // 6. Códigos (Medidas compactas para no alargar el papel)
        try {
            const barcodeCanvas = document.querySelector('#ticket-barcode canvas') as HTMLCanvasElement;
            if (barcodeCanvas) {
                const barcodeImg = barcodeCanvas.toDataURL('image/png');
                const bWidth = is58mm ? 26 : 32;
                const bHeight = is58mm ? 7 : 8;
                centerImage(barcodeImg, y, bWidth, bHeight);
                y += bHeight - 1.5;
            }

            const qrCanvas = document.querySelector('#ticket-qr canvas') as HTMLCanvasElement;
            if (qrCanvas) {
                const qrImg = qrCanvas.toDataURL('image/png');
                y += 1;
                const qrSize = is58mm ? 14 : 16;
                centerImage(qrImg, y, qrSize, qrSize);
                y += qrSize + 2.5;
                centerText("Escanea para verificar", y, 6); y += 3;
            }
        } catch (e) {
            console.error("Error capturing canvas for PDF:", e);
        }

        // 7. Footer final
        drawDashedDivider(y);
        y += 2.8;
        centerText("¡GRACIAS POR SU COMPRA!", y, 7.5, true); y += 3.5;
        centerText("No se aceptan devoluciones despues de 24h", y, is58mm ? 5.5 : 6); y += 3;
        doc.setFont("courier", "italic");
        centerText("Powered by ViveresApp", y, is58mm ? 5.5 : 6.5); y += 2.5;

        return { doc, finalY: y };
    };

    const getExactPDFDoc = (): jsPDF => {
        const { finalY } = buildPDFDoc(1000);
        const exactHeight = Math.ceil(finalY + 6);
        const { doc } = buildPDFDoc(exactHeight);
        return doc;
    };

    const handleDownloadPDF = () => {
        const doc = getExactPDFDoc();
        const pdfBlob = doc.output("blob");
        const url = URL.createObjectURL(pdfBlob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `Ticket_Venta_${sale.id}.pdf`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
    };

    const handlePreviewPDF = () => {
        const doc = getExactPDFDoc();
        const blob = doc.output("blob");
        const url = URL.createObjectURL(blob);
        window.open(url, "_blank");
        setTimeout(() => URL.revokeObjectURL(url), 60000);
    };

    const handleSendWhatsApp = () => {
        const phone = sale.customer_phone?.replace(/\D/g, "");
        const businessName = process.env.NEXT_PUBLIC_BUSINESS_NAME || "ViveresApp";
        const date = new Date(sale.created_at).toLocaleDateString("es-VE");
        const itemsList = sale.items
            .map((item) => `• ${item.name} x${item.quantity}: $${(item.quantity * item.unit_price_usd).toFixed(2)}`)
            .join("\n");
        const message = [
            `🧾 *Recibo de Venta - ${businessName}*`,
            `Factura: #${sale.id.toString().padStart(6, "0")}`,
            `Fecha: ${date}`,
            ``,
            `*Productos:*`,
            itemsList,
            ``,
            `*TOTAL: $${sale.total_amount_usd.toFixed(2)}*`,
            ``,
            `¡Gracias por su compra!`,
        ].join("\n");
        const encoded = encodeURIComponent(message);
        const waUrl = phone
            ? `https://wa.me/58${phone.replace(/^0/, "")}?text=${encoded}`
            : `https://wa.me/?text=${encoded}`;
        window.open(waUrl, "_blank");
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="relative w-full max-w-xs rounded-2xl bg-white shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">

                {/* Barra de acciones superior */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 bg-gray-50 border-b border-gray-100 px-3 py-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <button
                            onClick={handleSendEmailClick}
                            disabled={isSendingEmail}
                            className="flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 shadow transition-colors disabled:opacity-50"
                            title="Enviar recibo por correo electrónico"
                        >
                            <Mail className="h-3 w-3" />
                            Correo
                        </button>
                        <button
                            onClick={handleSendWhatsApp}
                            className="flex items-center gap-1 rounded-full bg-green-500 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-green-600 shadow transition-colors"
                            title="Enviar por WhatsApp al cliente"
                        >
                            <MessageCircle className="h-3 w-3" />
                            WhatsApp
                        </button>
                        <button
                            onClick={handlePreviewPDF}
                            className="flex items-center gap-1 rounded-full bg-violet-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-violet-700 shadow transition-colors"
                            title="Previsualizar PDF en nueva pestaña para imprimir"
                        >
                            <Eye className="h-3 w-3" />
                            Imprimir / Ver
                        </button>
                        <button
                            onClick={handleDownloadPDF}
                            className="flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-700 shadow transition-colors"
                            title="Descargar PDF"
                        >
                            <Download className="h-3 w-3" />
                            PDF
                        </button>
                    </div>
                    <button
                        onClick={onClose}
                        className="ml-auto rounded-full bg-gray-200 p-1 text-gray-700 hover:bg-gray-300 transition-colors"
                        title="Cerrar"
                    >
                        <X className="h-3.5 w-3.5" />
                    </button>
                </div>

                {/* VISTA PREVIA EN PANTALLA (HTML - Formato 70mm Compacto) */}
                <div className="overflow-y-auto flex-1 min-h-0 custom-scrollbar px-4 py-3 bg-neutral-50/50">
                    <div className="ticket-body mx-auto max-w-65 flex flex-col items-center text-center font-mono text-[10px] text-black leading-tight bg-white p-3 border border-gray-200 rounded shadow-sm">
                        <div className="mb-1.5 w-full">
                            <h2 className="text-sm font-bold uppercase tracking-wider mb-0.5">{process.env.NEXT_PUBLIC_BUSINESS_NAME || "Víveres App"}</h2>
                            <p className="text-[9px] text-gray-500 italic mb-1.5">{process.env.NEXT_PUBLIC_BUSINESS_DESCRIPTION || "\"Calidad y servicio a tu puerta\""}</p>
                            <div className="border-y border-dashed border-gray-400 py-0.5 uppercase font-bold text-[8.5px]">
                                RIF: {process.env.NEXT_PUBLIC_BUSINESS_RIF || "J-12345678-9"} <br /> REF: {process.env.NEXT_PUBLIC_BUSINESS_PHONE || "0412-1234567"}
                            </div>
                        </div>

                        <div className="flex w-full justify-between items-center my-1.5 text-[9px]">
                            <span className="font-bold">FACTURA: #{sale.id.toString().padStart(6, '0')}</span>
                            <span className="text-gray-600">{new Date(sale.created_at).toLocaleString('es-VE', { dateStyle: 'short', timeStyle: 'short' })}</span>
                        </div>

                        {(sale.customer_name || sale.customer_cedula || sale.customer_email) && (
                            <div className="w-full border border-dashed border-gray-400 rounded p-1 mb-1.5 text-left bg-gray-50">
                                <div className="text-[8px] font-bold border-b border-gray-200 mb-0.5 pb-0.5">DATOS DEL CLIENTE</div>
                                {sale.customer_name && <div className="text-[9px] font-medium leading-tight">{sale.customer_name}</div>}
                                <div className="flex flex-col gap-0.5 text-[8.5px] text-gray-600">
                                    {sale.customer_cedula && <span>CI: {sale.customer_cedula}</span>}
                                    {sale.customer_email && <span className="truncate">Email: {sale.customer_email}</span>}
                                </div>
                            </div>
                        )}

                        <div className="w-full border-b border-dashed border-gray-400 pb-1 mb-1">
                            <div className="flex w-full text-[8.5px] font-bold border-b border-gray-300 mb-1 pb-0.5">
                                <span className="w-[50%] text-left">DESCRIPCION</span>
                                <span className="w-[15%] text-center">CNT</span>
                                <span className="w-[35%] text-right">TOTAL</span>
                            </div>
                            {sale.items.map((item, idx) => {
                                const itemTotal = item.quantity * item.unit_price_usd;
                                const itemTotalBs = itemTotal * effectiveRate;
                                return (
                                    <div key={idx} className="flex flex-col w-full py-0.5 text-[9px] border-b border-dotted border-gray-200 last:border-0">
                                        <div className="flex w-full justify-between items-start">
                                            <span className="w-[50%] text-left wrap-break-word pr-1 font-medium leading-tight">{item.name || `Item #${item.product_id}`}</span>
                                            <span className="w-[15%] text-center">{item.quantity}</span>
                                            <span className="w-[35%] text-right font-bold">${itemTotal.toFixed(2)}</span>
                                        </div>
                                        {(item.code || item.barcode) && (
                                            <div className="flex w-full justify-between">
                                                <span className="text-left text-[7.5px] italic text-gray-500">Cód: {item.code || item.barcode}</span>
                                            </div>
                                        )}
                                        <div className="flex w-full justify-end">
                                            <span className="text-[7.5px] text-gray-500 italic">Bs. {new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(itemTotalBs)}</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="w-full flex flex-col gap-0.5 mt-0.5 border-b border-dashed border-gray-400 pb-1">
                            <div className="flex justify-between text-[9px]">
                                <span className="font-bold text-gray-600">SUBTOTAL:</span>
                                <div className="text-right">
                                    <span className="block font-bold">${(sale.total_amount_usd - (sale.total_tax_usd || 0) - (sale.delivery_amount_usd || 0)).toFixed(2)}</span>
                                    <span className="block text-[7.5px] text-gray-500">Bs. {new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format((sale.total_amount_usd - (sale.total_tax_usd || 0) - (sale.delivery_amount_usd || 0)) * effectiveRate)}</span>
                                </div>
                            </div>

                            {(sale.total_tax_usd && sale.total_tax_usd > 0) ? (
                                <div className="flex justify-between text-[9px]">
                                    <span className="font-bold text-gray-600">IVA:</span>
                                    <div className="text-right">
                                        <span className="block font-bold">${(sale.total_tax_usd).toFixed(2)}</span>
                                        <span className="block text-[7.5px] text-gray-500">Bs. {new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format((sale.total_tax_usd) * effectiveRate)}</span>
                                    </div>
                                </div>
                            ) : null}

                            {(sale.delivery_amount_usd && sale.delivery_amount_usd > 0) ? (
                                <div className="flex justify-between text-[9px]">
                                    <span className="font-bold text-gray-600">DELIVERY:</span>
                                    <div className="text-right">
                                        <span className="block font-bold">${sale.delivery_amount_usd.toFixed(2)}</span>
                                        <span className="block text-[7.5px] text-gray-500">Bs. {new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(sale.delivery_amount_usd * effectiveRate)}</span>
                                    </div>
                                </div>
                            ) : null}
                        </div>

                        <div className="w-full flex justify-between items-center mt-1 border-b border-dashed border-gray-400 pb-1.5">
                            <span className="text-[10px] font-black uppercase">TOTAL:</span>
                            <div className="text-right">
                                <span className="block text-[12px] font-black text-black">${sale.total_amount_usd.toFixed(2)}</span>
                                <span className="block text-[8.5px] font-bold text-gray-700">Bs. {new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(sale.total_amount_usd * effectiveRate)}</span>
                            </div>
                        </div>

                        <div className="w-full mt-1">
                            <div className="text-[8.5px] font-bold mb-0.5 text-left uppercase border-b border-gray-200">Métodos de Pago</div>
                            {sale.payments?.map((p, idx) => (
                                <div key={idx} className="flex justify-between text-[8.5px] mb-0.5">
                                    <span className="uppercase text-gray-600">{p.method.replace('_', ' ')}</span>
                                    <span className="font-medium">
                                        {p.currency === 'VES' ?
                                            `Bs. ${new Intl.NumberFormat('es-VE').format(p.amount)}` :
                                            `$${p.amount.toFixed(2)}`
                                        }
                                    </span>
                                </div>
                            ))}
                        </div>

                        <div className="w-full mt-2 flex flex-col items-center gap-1 pt-1.5 border-t border-dashed border-gray-400">
                            {/* Barcode Canvas */}
                            <div id="ticket-barcode" className="scale-75 origin-center -my-2">
                                <Barcode
                                    value={sale.id.toString().padStart(10, '0')}
                                    width={1.0}
                                    height={24}
                                    fontSize={9}
                                    displayValue={false}
                                    renderer="canvas"
                                />
                            </div>

                            <div id="ticket-qr" className="mt-1 flex flex-col items-center">
                                <QRCodeCanvas
                                    value={JSON.stringify({
                                        empresa: process.env.NEXT_PUBLIC_BUSINESS_NAME || "ViveresApp",
                                        rif: process.env.NEXT_PUBLIC_BUSINESS_RIF || "",
                                        factura: `#${sale.id.toString().padStart(6, "0")}`,
                                        fecha: new Date(sale.created_at).toLocaleDateString("es-VE"),
                                        hora: new Date(sale.created_at).toLocaleTimeString("es-VE", { hour: "2-digit", minute: "2-digit" }),
                                        ...(sale.customer_name ? { cliente: sale.customer_name } : {}),
                                        ...(sale.customer_cedula ? { ci: sale.customer_cedula } : {}),
                                        ...(sale.customer_phone ? { tel: sale.customer_phone } : {}),
                                        articulos: sale.items.length,
                                        subtotal: `$${(sale.total_amount_usd - (sale.total_tax_usd || 0) - (sale.delivery_amount_usd || 0)).toFixed(2)}`,
                                        ...(sale.total_tax_usd && sale.total_tax_usd > 0 ? { iva: `$${sale.total_tax_usd.toFixed(2)}` } : {}),
                                        ...(sale.delivery_amount_usd && sale.delivery_amount_usd > 0 ? { delivery: `$${sale.delivery_amount_usd.toFixed(2)}` } : {}),
                                        total: `$${sale.total_amount_usd.toFixed(2)}`,
                                        pago: sale.payments?.map((p: any) => p.method.replace("_", " ")).join(", ") || "",
                                    })}
                                    size={70}
                                    level="M"
                                />
                                <p className="text-[7.5px] text-gray-400 mt-0.5">Escanea para verificar</p>
                                <p className="text-[6.5px] text-gray-400 mt-1 font-bold uppercase tracking-wider">¡Gracias por su compra!</p>
                                <p className="text-[6px] text-gray-400">No se aceptan devoluciones después de 24h</p>
                                <p className="text-[6px] text-gray-300 mt-1 font-semibold uppercase tracking-widest">Powered by ViveresApp</p>
                            </div>
                        </div>

                    </div>
                </div>
            </div>

            {/* Modal de envío de correo */}
            {isEmailDialogOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-xs rounded-2xl bg-white p-5 shadow-2xl border border-gray-100 dark:bg-gray-900 dark:border-gray-800">
                        <h4 className="text-sm font-bold mb-2.5 flex items-center gap-1.5 text-gray-900 dark:text-white">
                            <Mail className="h-4 w-4 text-emerald-500" />
                            Enviar por Correo
                        </h4>
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 mb-4 leading-normal">
                            Confirma o ingresa el correo electrónico para enviar el recibo de venta digital.
                        </p>
                        <input
                            type="email"
                            value={emailAddress}
                            onChange={(e) => setEmailAddress(e.target.value)}
                            placeholder="cliente@correo.com"
                            className="w-full rounded-lg border border-gray-200 bg-gray-50 p-2.5 text-xs outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white mb-4"
                        />
                        <div className="flex gap-2">
                            <button
                                onClick={() => setIsEmailDialogOpen(false)}
                                className="flex-1 rounded-xl bg-gray-100 py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={confirmAndSendEmail}
                                disabled={isSendingEmail || !emailAddress}
                                className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                            >
                                {isSendingEmail ? "Enviando..." : "Enviar"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Ocultamos estilos de impresión nativos ya que usamos PDF directo */}
            <style jsx global>{`
                /* Ningún estilo print necesario ahora */
            `}</style>
        </div>
    );
}
