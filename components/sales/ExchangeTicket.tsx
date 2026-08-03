"use client";

import React, { useState } from "react";
import { Download, X, Mail, Eye } from "lucide-react";
import Barcode from "react-barcode";
import { QRCodeCanvas } from "qrcode.react";
import { jsPDF } from "jspdf";
import axios from "axios";
import api from "@/lib/api";
import { toast } from "sonner";
import type { Exchange } from "@/types";

interface ExchangeTicketProps {
    exchangeData: Exchange;
    rates: any;
    onClose: () => void;
    customerEmail?: string;
}

export function ExchangeTicket({ exchangeData, rates, onClose, customerEmail }: ExchangeTicketProps) {
    const effectiveRate = rates?.BCV || 0;

    const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
    const [emailAddress, setEmailAddress] = useState(customerEmail || "");
    const [isSendingEmail, setIsSendingEmail] = useState(false);

    const handleSendEmailClick = () => {
        setEmailAddress(customerEmail || "");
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
            const renderResponse = await axios.post("/api/render-ticket", {
                type: "exchange",
                exchangeData,
                rates
            });
            const htmlContent = renderResponse.data.html;
            await api.post("/emails/send-custom", {
                email: emailAddress,
                subject: `Cambio #CAM-${exchangeData.id.toString().padStart(6, "0")}`,
                html_content: htmlContent
            });
            toast.success("Recibo de cambio enviado exitosamente por correo.", { id: toastId });
            setIsEmailDialogOpen(false);
        } catch (error: any) {
            const detail = error.response?.data?.detail || error.message || "Error desconocido";
            toast.error(`Error al enviar correo: ${detail}`, { id: toastId });
        } finally {
            setIsSendingEmail(false);
        }
    };

    const buildPDFDoc = (targetHeight?: number): { doc: jsPDF; finalY: number } => {
        const pageWidth = 80;
        const pageHeight = targetHeight || 1000;
        const doc = new jsPDF({
            orientation: "portrait",
            unit: "mm",
            format: [pageWidth, pageHeight]
        });

        let y = 8;
        const MARGIN = 4;
        const USABLE_W = pageWidth - MARGIN * 2;

        const centerText = (text: string, yPos: number, size = 10, bold = false): number => {
            doc.setFont("courier", bold ? "bold" : "normal");
            doc.setFontSize(size);
            const lines: string[] = doc.splitTextToSize(text, USABLE_W);
            const lineH = size * 0.352778 * 1.3;
            lines.forEach((line: string, i: number) => {
                const lw = doc.getStringUnitWidth(line) * size / doc.internal.scaleFactor;
                const x = (pageWidth - lw) / 2;
                doc.text(line, x, yPos + i * lineH);
            });
            return lines.length * lineH;
        };

        const leftText = (text: string, yPos: number, size = 9, bold = false): number => {
            doc.setFont("courier", bold ? "bold" : "normal");
            doc.setFontSize(size);
            const lines: string[] = doc.splitTextToSize(text, USABLE_W);
            const lineH = size * 0.352778 * 1.3;
            lines.forEach((line: string, i: number) => {
                doc.text(line, MARGIN, yPos + i * lineH);
            });
            return lines.length * lineH;
        };

        const rightText = (text: string, yPos: number, size = 9, bold = false) => {
            doc.setFont("courier", bold ? "bold" : "normal");
            doc.setFontSize(size);
            const textWidth = doc.getStringUnitWidth(text) * size / doc.internal.scaleFactor;
            doc.text(text, pageWidth - MARGIN - textWidth, yPos);
        };

        const rowText = (left: string, right: string, yPos: number, size = 9, bold = false): number => {
            doc.setFont("courier", bold ? "bold" : "normal");
            doc.setFontSize(size);
            const rightWidth = doc.getStringUnitWidth(right) * size / doc.internal.scaleFactor;
            const rightX = pageWidth - MARGIN - rightWidth;
            const leftMaxW = rightX - MARGIN - 2;
            const lines: string[] = doc.splitTextToSize(left, leftMaxW);
            const lineH = size * 0.352778 * 1.3;
            lines.forEach((line: string, i: number) => {
                doc.text(line, MARGIN, yPos + i * lineH);
            });
            doc.text(right, rightX, yPos);
            return lines.length * lineH;
        };

        const centerImage = (imgData: string, yPos: number, width: number, height: number) => {
            const x = (pageWidth - width) / 2;
            doc.addImage(imgData, 'PNG', x, yPos, width, height);
        };

        const businessName = process.env.NEXT_PUBLIC_BUSINESS_NAME || "VIVERES APP";
        centerText(businessName.toUpperCase(), y, 14, true); y += 6;
        centerText("CAMBIO", y, 12, true); y += 6;
        centerText(process.env.NEXT_PUBLIC_BUSINESS_DESCRIPTION || "\"Calidad y servicio a tu puerta\"", y, 8); y += 5;

        (doc as any).setLineDash([1, 1], 0);
        doc.line(4, y, 76, y); y += 4;

        centerText(`RIF: ${process.env.NEXT_PUBLIC_BUSINESS_RIF || "J-12345678-9"}`, y, 9, true); y += 4;
        centerText(`REF: ${process.env.NEXT_PUBLIC_BUSINESS_PHONE || "0412-1234567"}`, y, 9, true); y += 5;
        doc.line(4, y, 76, y); y += 5;

        leftText(`CAMBIO: #${exchangeData.id.toString().padStart(6, '0')}`, y, 9, true); y += 5;
        leftText(`VENTA ORIGINAL: #${exchangeData.sale_id.toString().padStart(6, '0')}`, y, 8, true); y += 4;
        leftText(`FECHA: ${new Date(exchangeData.created_at).toLocaleString('es-VE')}`, y, 8); y += 6;

        if (exchangeData.reason) {
            leftText(`MOTIVO: ${exchangeData.reason}`, y, 8); y += 5;
        }

        doc.line(4, y, 76, y); y += 5;

        // Items Out
        centerText("DEVUELTOS POR CLIENTE", y, 8, true); y += 5;
        doc.setFont("courier", "bold");
        doc.setFontSize(8);
        doc.text("PRODUCTO", 4, y);
        doc.text("CNT", 46, y);
        doc.text("SUBTOTAL", 62, y);
        y += 2;
        doc.line(4, y, 76, y); y += 4;

        exchangeData.items_out.forEach((item) => {
            doc.setFont("courier", "normal");
            doc.setFontSize(9);
            const splitName = doc.splitTextToSize(item.product_name || `Item #${item.product_id}`, 38);
            doc.text(splitName, 4, y);
            doc.text(item.quantity.toString(), 48, y);
            const priceStr = `$${item.subtotal_usd.toFixed(2)}`;
            const priceWidth = doc.getStringUnitWidth(priceStr) * 9 / doc.internal.scaleFactor;
            doc.text(priceStr, 76 - priceWidth, y);
            let lineHeight = splitName.length * 3.5;
            if (lineHeight < 4) lineHeight = 4;
            const bsStr = `Bs. ${new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(item.subtotal_usd * effectiveRate)}`;
            const bsWidth = doc.getStringUnitWidth(bsStr) * 7 / doc.internal.scaleFactor;
            doc.setFontSize(7);
            doc.text(bsStr, 76 - bsWidth, y + 3);
            y += lineHeight + 3;
        });

        y += 3;
        doc.line(4, y, 76, y); y += 5;

        // Items In
        centerText("ENTREGADOS AL CLIENTE", y, 8, true); y += 5;
        doc.setFont("courier", "bold");
        doc.setFontSize(8);
        doc.text("PRODUCTO", 4, y);
        doc.text("CNT", 46, y);
        doc.text("SUBTOTAL", 62, y);
        y += 2;
        doc.line(4, y, 76, y); y += 4;

        exchangeData.items_in.forEach((item) => {
            doc.setFont("courier", "normal");
            doc.setFontSize(9);
            const splitName = doc.splitTextToSize(item.product_name || `Item #${item.product_id}`, 38);
            doc.text(splitName, 4, y);
            doc.text(item.quantity.toString(), 48, y);
            const priceStr = `$${item.subtotal_usd.toFixed(2)}`;
            const priceWidth = doc.getStringUnitWidth(priceStr) * 9 / doc.internal.scaleFactor;
            doc.text(priceStr, 76 - priceWidth, y);
            let lineHeight = splitName.length * 3.5;
            if (lineHeight < 4) lineHeight = 4;
            const bsStr = `Bs. ${new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(item.subtotal_usd * effectiveRate)}`;
            const bsWidth = doc.getStringUnitWidth(bsStr) * 7 / doc.internal.scaleFactor;
            doc.setFontSize(7);
            doc.text(bsStr, 76 - bsWidth, y + 3);
            y += lineHeight + 3;
        });

        y += 1;
        doc.line(4, y, 76, y); y += 5;

        doc.setFontSize(12);
        const diffLabel = exchangeData.total_difference_usd >= 0 ? "DIFERENCIA A FAVOR:" : "DIFERENCIA A PAGAR:";
        rowText(diffLabel, `$${Math.abs(exchangeData.total_difference_usd).toFixed(2)}`, y, 11, true); y += 5;

        const diffBsStr = `Bs. ${new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(Math.abs(exchangeData.total_difference_usd) * effectiveRate)}`;
        rightText(diffBsStr, y, 9, true); y += 6;

        if (exchangeData.payment_method && exchangeData.total_difference_usd > 0) {
            leftText("PAGADO CON:", y, 8, true); y += 4;
            leftText(exchangeData.payment_method.replace('_', ' ').toUpperCase(), y, 8); y += 5;
        }

        y += 2;

        try {
            const barcodeCanvas = document.querySelector('#exchange-ticket-barcode canvas') as HTMLCanvasElement;
            if (barcodeCanvas) {
                const barcodeImg = barcodeCanvas.toDataURL('image/png');
                y += 2;
                centerImage(barcodeImg, y, 40, 15);
                y += 18;
            }

            const qrCanvas = document.querySelector('#exchange-ticket-qr canvas') as HTMLCanvasElement;
            if (qrCanvas) {
                const qrImg = qrCanvas.toDataURL('image/png');
                y += 2;
                centerImage(qrImg, y, 40, 40);
                y += 42;
                centerText("Escanea para verificar", y, 7); y += 5;
            }
        } catch (e) {
            console.error("Error capturing canvas for PDF:", e);
        }

        y += 2;
        centerText("¡GRACIAS POR SU PREFERENCIA!", y, 9, true); y += 5;
        doc.setFont("courier", "italic");
        centerText("Powered by ViveresApp", y, 6); y += 4;

        return { doc, finalY: y };
    };

    const getExactPDFDoc = (): jsPDF => {
        const { finalY } = buildPDFDoc(1000);
        const exactHeight = Math.ceil(finalY + 12);
        const { doc } = buildPDFDoc(exactHeight);
        return doc;
    };

    const handleDownloadPDF = () => {
        const doc = getExactPDFDoc();
        doc.save(`Cambio_${exchangeData.id}.pdf`);
    };

    const handlePreviewPDF = () => {
        const doc = getExactPDFDoc();
        const blob = doc.output("blob");
        const url = URL.createObjectURL(blob);
        window.open(url, "_blank");
        setTimeout(() => URL.revokeObjectURL(url), 60000);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl max-h-[90vh] flex flex-col">
                <div className="absolute -top-12 right-0 flex gap-2">
                    <button
                        onClick={handleSendEmailClick}
                        disabled={isSendingEmail}
                        className="flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 shadow-lg transition-colors disabled:opacity-50"
                        title="Enviar recibo de cambio por correo"
                    >
                        <Mail className="h-4 w-4" />
                        Enviar Correo
                    </button>
                    <button
                        onClick={handlePreviewPDF}
                        className="flex items-center gap-2 rounded-full bg-violet-600 px-4 py-2 text-sm font-bold text-white hover:bg-violet-700 shadow-lg transition-colors"
                        title="Previsualizar PDF en nueva pestaña"
                    >
                        <Eye className="h-4 w-4" />
                        Vista Previa
                    </button>
                    <button
                        onClick={handleDownloadPDF}
                        className="flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700 shadow-lg transition-colors"
                    >
                        <Download className="h-4 w-4" />
                        Descargar PDF
                    </button>
                    <button
                        onClick={onClose}
                        className="rounded-full bg-gray-800 p-2 text-white hover:bg-gray-700 shadow-lg transition-colors"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="overflow-y-auto pr-1 flex-1 min-h-0 custom-scrollbar">
                    <div className="ticket-body flex flex-col items-center text-center font-mono text-[11px] text-black leading-tight">
                        <div className="mb-2 w-full">
                            <h2 className="text-xl font-bold uppercase tracking-widest mb-1">{process.env.NEXT_PUBLIC_BUSINESS_NAME || "Víveres App"}</h2>
                            <h3 className="text-lg font-bold uppercase text-amber-600 mb-1">CAMBIO</h3>
                            <p className="text-[10px] text-gray-500 italic mb-2">{process.env.NEXT_PUBLIC_BUSINESS_DESCRIPTION || "\"Calidad y servicio a tu puerta\""}</p>
                            <div className="border-y border-dashed border-gray-400 py-1 uppercase font-bold text-[9px]">
                                RIF: {process.env.NEXT_PUBLIC_BUSINESS_RIF || "J-12345678-9"} <br /> REF: {process.env.NEXT_PUBLIC_BUSINESS_PHONE || "0412-1234567"}
                            </div>
                        </div>

                        <div className="flex w-full justify-between items-center my-2 text-[10px]">
                            <span className="font-bold text-amber-600">#CAM-{exchangeData.id.toString().padStart(6, '0')}</span>
                            <span>{new Date(exchangeData.created_at).toLocaleString('es-VE', { dateStyle: 'short', timeStyle: 'short' })}</span>
                        </div>

                        <div className="w-full bg-amber-50 border border-amber-200 rounded p-1.5 mb-2 text-left">
                            <div className="text-[9px] font-bold">VENTA ORIGINAL: #{exchangeData.sale_id.toString().padStart(6, '0')}</div>
                        </div>

                        {exchangeData.reason && (
                            <div className="w-full text-[9px] mb-1 text-left">
                                <span className="font-bold">MOTIVO: </span>
                                <span>{exchangeData.reason}</span>
                            </div>
                        )}

                        <div className="w-full border-b border-dashed border-gray-400 pb-1 mb-1">
                            <div className="text-[9px] font-bold text-red-600 mb-1 text-left">DEVUELTOS POR CLIENTE</div>
                            <div className="flex w-full text-[9px] font-bold border-b border-gray-300 mb-1 pb-1">
                                <span className="w-[45%] text-left">PRODUCTO</span>
                                <span className="w-[10%] text-center">CNT</span>
                                <span className="w-[45%] text-right">SUBTOTAL</span>
                            </div>
                            {exchangeData.items_out.map((item, idx) => (
                                <div key={idx} className="flex flex-col w-full py-0.5 text-[10px] border-b border-dotted border-gray-200 last:border-0">
                                    <div className="flex w-full justify-between">
                                        <span className="w-[45%] text-left wrap-break-word pr-1 font-medium">{item.product_name || `Item #${item.product_id}`}</span>
                                        <span className="w-[10%] text-center">{item.quantity}</span>
                                        <span className="w-[45%] text-right font-bold">${item.subtotal_usd.toFixed(2)}</span>
                                    </div>
                                    {item.barcode && (
                                        <div className="flex w-full justify-between">
                                            <span className="w-[45%] text-left text-[8px] italic text-gray-500">Código: {item.barcode}</span>
                                        </div>
                                    )}
                                    <div className="flex w-full justify-end">
                                        <span className="text-[8px] text-gray-500 italic">Bs. {new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(item.subtotal_usd * effectiveRate)}</span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="w-full border-b border-dashed border-gray-400 pb-1 mb-1">
                            <div className="text-[9px] font-bold text-green-600 mb-1 text-left">ENTREGADOS AL CLIENTE</div>
                            <div className="flex w-full text-[9px] font-bold border-b border-gray-300 mb-1 pb-1">
                                <span className="w-[45%] text-left">PRODUCTO</span>
                                <span className="w-[10%] text-center">CNT</span>
                                <span className="w-[45%] text-right">SUBTOTAL</span>
                            </div>
                            {exchangeData.items_in.map((item, idx) => (
                                <div key={idx} className="flex flex-col w-full py-0.5 text-[10px] border-b border-dotted border-gray-200 last:border-0">
                                    <div className="flex w-full justify-between">
                                        <span className="w-[45%] text-left wrap-break-word pr-1 font-medium">{item.product_name || `Item #${item.product_id}`}</span>
                                        <span className="w-[10%] text-center">{item.quantity}</span>
                                        <span className="w-[45%] text-right font-bold">${item.subtotal_usd.toFixed(2)}</span>
                                    </div>
                                    {item.barcode && (
                                        <div className="flex w-full justify-between">
                                            <span className="w-[45%] text-left text-[8px] italic text-gray-500">Código: {item.barcode}</span>
                                        </div>
                                    )}
                                    <div className="flex w-full justify-end">
                                        <span className="text-[8px] text-gray-500 italic">Bs. {new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(item.subtotal_usd * effectiveRate)}</span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="w-full flex justify-between items-center mt-2 border-t-2 border-amber-400 pt-2">
                            <span className={`text-[12px] font-black ${exchangeData.total_difference_usd >= 0 ? 'text-green-600' : 'text-red-600'} uppercase`}>
                                {exchangeData.total_difference_usd >= 0 ? 'DIFERENCIA A FAVOR:' : 'DIFERENCIA A PAGAR:'}
                            </span>
                            <div className="text-right">
                                <span className={`block text-[14px] font-black ${exchangeData.total_difference_usd >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                    ${Math.abs(exchangeData.total_difference_usd).toFixed(2)}
                                </span>
                                <span className="block text-[10px] font-bold text-gray-700">
                                    Bs. {new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(Math.abs(exchangeData.total_difference_usd) * effectiveRate)}
                                </span>
                            </div>
                        </div>

                        {exchangeData.payment_method && exchangeData.total_difference_usd > 0 && (
                            <div className="w-full mt-1 text-[9px] text-left">
                                <span className="font-bold">PAGADO CON: </span>
                                <span>{exchangeData.payment_method.replace('_', ' ').toUpperCase()}</span>
                            </div>
                        )}

                        <div className="w-full mt-4 flex flex-col items-center gap-2 pt-2 border-t border-dashed border-gray-400">
                            <div id="exchange-ticket-barcode" className="scale-90 origin-center">
                                <Barcode
                                    value={`CAM-${exchangeData.id.toString().padStart(10, '0')}`}
                                    width={1.2}
                                    height={30}
                                    fontSize={10}
                                    displayValue={false}
                                    renderer="canvas"
                                />
                            </div>
                            <div id="exchange-ticket-qr" className="mt-1 flex flex-col items-center">
                                <QRCodeCanvas
                                    value={JSON.stringify({
                                        id: exchangeData.id,
                                        type: 'exchange',
                                        sale_id: exchangeData.sale_id,
                                        difference: exchangeData.total_difference_usd,
                                        date: exchangeData.created_at
                                    })}
                                    size={100}
                                    level="M"
                                />
                                <p className="text-[8px] text-gray-400 mt-1">Escanea para verificar</p>
                                <p className="text-[7px] text-gray-300 mt-2 font-bold uppercase tracking-widest">Powered by ViveresApp</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal de envío de correo */}
            {isEmailDialogOpen && (
                <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-xs rounded-2xl bg-white p-5 shadow-2xl border border-gray-100 dark:bg-gray-900 dark:border-gray-800">
                        <h4 className="text-sm font-bold mb-2.5 flex items-center gap-1.5 text-gray-900 dark:text-white">
                            <Mail className="h-4 w-4 text-amber-500" />
                            Enviar Cambio por Correo
                        </h4>
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 mb-4 leading-normal">
                            Confirma o ingresa el correo electrónico para enviar el recibo del cambio de producto.
                        </p>
                        <input
                            type="email"
                            value={emailAddress}
                            onChange={(e) => setEmailAddress(e.target.value)}
                            placeholder="cliente@correo.com"
                            className="w-full rounded-lg border border-gray-200 bg-gray-50 p-2.5 text-xs outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 dark:border-gray-700 dark:bg-gray-800 dark:text-white mb-4"
                        />
                        <div className="flex gap-2">
                            <button
                                onClick={() => setIsEmailDialogOpen(false)}
                                className="flex-1 rounded-xl bg-gray-100 py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={confirmAndSendEmail}
                                disabled={isSendingEmail || !emailAddress}
                                className="flex-1 rounded-xl bg-amber-600 py-2.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50 transition-colors"
                            >
                                {isSendingEmail ? "Enviando..." : "Enviar"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
