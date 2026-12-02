"use client";

import React, { useState } from "react";
import { Download, X, Mail, Eye, Printer } from "lucide-react";
import Barcode from "react-barcode";
import { QRCodeCanvas } from "qrcode.react";
import { jsPDF } from "jspdf";
import axios from "axios";
import api from "@/lib/api";
import { toast } from "sonner";
import type { Return } from "@/types";
import { formatBs } from "@/lib/ticketFormat";
import { useBusinessConfig } from "@/hooks/useBusinessConfig";
import { printPdfOnServer } from "@/lib/serverPrint";

interface ReturnTicketProps {
    returnData: Return;
    rates: any;
    onClose: () => void;
    customerEmail?: string;
}

export function ReturnTicket({ returnData, rates, onClose, customerEmail }: ReturnTicketProps) {
    const { config } = useBusinessConfig();
    const biz = config.business_info;
    const effectiveRate = rates?.BCV || 0;

    const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
    const [emailAddress, setEmailAddress] = useState(customerEmail || "");
    const [isSendingEmail, setIsSendingEmail] = useState(false);
    const [isServerPrinting, setIsServerPrinting] = useState(false);

    const handleServerPrint = async () => {
        setIsServerPrinting(true);
        try {
            const doc = getExactPDFDoc();
            await printPdfOnServer(doc.output("blob"), `Devolucion_${returnData.id}.pdf`);
        } finally {
            setIsServerPrinting(false);
        }
    };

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
                type: "return",
                returnData,
                rates,
                businessConfig: biz,
            });
            const htmlContent = renderResponse.data.html;
            await api.post("/emails/send-custom", {
                email: emailAddress,
                subject: `Devolución #DEV-${returnData.id.toString().padStart(6, "0")}`,
                html_content: htmlContent
            });
            toast.success("Recibo de devolución enviado exitosamente por correo.", { id: toastId });
            setIsEmailDialogOpen(false);
        } catch (error: any) {
            const detail = error.response?.data?.detail || error.message || "Error desconocido";
            toast.error(`Error al enviar correo: ${detail}`, { id: toastId });
        } finally {
            setIsSendingEmail(false);
        }
    };

    const buildPDFDoc = (targetHeight?: number): { doc: jsPDF; finalY: number } => {
        const savedPaperWidth = (typeof window !== "undefined" ? localStorage.getItem("printer_paper_width") : "80mm") || "80mm";
        const is58mm = savedPaperWidth === "58mm";
        const pageWidth = is58mm ? 58 : 70;
        const pageHeight = targetHeight || 1000;
        const doc = new jsPDF({
            orientation: "portrait",
            unit: "mm",
            format: [pageWidth, pageHeight]
        });

        let y = 3;
        const MARGIN = 1;
        const USABLE_W = pageWidth - MARGIN * 2;
        const LINE_HEIGHT_RATIO = 1.18;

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

        const rightText = (text: string, yPos: number, size = 7.5, bold = false) => {
            doc.setFont("courier", bold ? "bold" : "normal");
            doc.setFontSize(size);
            const textWidth = doc.getStringUnitWidth(text) * size / doc.internal.scaleFactor;
            doc.text(text, pageWidth - MARGIN - textWidth, yPos);
        };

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

        const centerImage = (imgData: string, yPos: number, width: number, height: number) => {
            const x = (pageWidth - width) / 2;
            doc.addImage(imgData, 'PNG', x, yPos, width, height);
        };

        const drawDashedDivider = (yPos: number) => {
            (doc as any).setLineDash([0.8, 0.8], 0);
            doc.setLineWidth(0.2);
            doc.line(MARGIN, yPos, pageWidth - MARGIN, yPos);
        };

        const businessName = biz.name || "VIVERES APP";
        const businessAddress = biz.address || "Venezuela";
        const hTitle = centerText(businessName.toUpperCase(), y, is58mm ? 7.5 : 8, true);
        y += hTitle + 1;
        // NOTA SENIAT: Comprobante de devolución interno (no fiscal) hasta conectar imprenta digital autorizada.
        centerText("COMPROBANTE DE DEVOLUCIÓN", y, is58mm ? 6.8 : 7.5, true); y += 3.5;
        const hDesc = centerText(biz.description || "\"Calidad y servicio a tu puerta\"", y, is58mm ? 5 : 5.5);
        y += hDesc + 1.1;

        drawDashedDivider(y);
        y += 2.5;

        centerText(`RIF: ${biz.rif || "J-12345678-9"}`, y, is58mm ? 7 : 7.5, true); y += 3.2;
        const hAddr = centerText(`DIR: ${businessAddress}`, y, is58mm ? 5.5 : 6);
        y += hAddr + 0.8;
        centerText(`TEL: ${biz.phone || "0412-1234567"}`, y, is58mm ? 6.5 : 7, true); y += 3.5;
        drawDashedDivider(y);
        y += 3;

        const dateFormatted = `${new Date(returnData.created_at).toLocaleDateString('es-VE')} ${new Date(returnData.created_at).toLocaleTimeString('es-VE')}`;
        rowText(`DEVOLUCIÓN: #DEV-${returnData.id.toString().padStart(6, '0')}`, dateFormatted, y, is58mm ? 6.8 : 7.2, true); y += 3.5;
        leftText(`COMPROBANTE AFECTADO: #${returnData.sale_id.toString().padStart(6, '0')}`, y, 7, true); y += 3;

        if (returnData.credit_note_code) {
            leftText(`NOTA DE CRÉDITO: ${returnData.credit_note_code}`, y, 7, true); y += 3;
        }
        leftText(`MÉTODO: ${returnData.refund_method === 'cash' ? 'EFECTIVO' : returnData.refund_method === 'credit_note' ? 'NOTA DE CRÉDITO' : 'MÉTODO ORIGINAL'}`, y, 7); y += 3;

        if (returnData.reason) {
            const hReason = leftText(`MOTIVO: ${returnData.reason}`, y, 7);
            y += hReason + 1;
        }

        drawDashedDivider(y);
        y += 3;

        doc.setFont("courier", "bold");
        doc.setFontSize(7);
        doc.text("PRODUCTO", MARGIN, y);
        doc.text("CNT", is58mm ? 30 : 38, y);
        const subH = "TOTAL (Bs.)";
        const subHW = doc.getStringUnitWidth(subH) * 7 / doc.internal.scaleFactor;
        doc.text(subH, pageWidth - MARGIN - subHW, y);
        y += 1.5;
        drawDashedDivider(y);
        y += 3;

        returnData.items.forEach((item) => {
            const unitPriceBs = item.unit_price_usd * effectiveRate;
            const itemTotalBs = item.subtotal_usd * effectiveRate;

            doc.setFont("courier", "normal");
            doc.setFontSize(7.2);

            const splitName = doc.splitTextToSize(item.product_name || `Item #${item.product_id}`, is58mm ? 27 : 35);
            doc.text(splitName, MARGIN, y);
            doc.text(item.quantity.toString(), is58mm ? 31.5 : 39.5, y);

            const bsStr = formatBs(itemTotalBs);
            const bsWidth = doc.getStringUnitWidth(bsStr) * 7.2 / doc.internal.scaleFactor;
            doc.text(bsStr, pageWidth - MARGIN - bsWidth, y);

            let lineHeight = splitName.length * (7.2 * 0.352778 * 1.15);
            if (lineHeight < 3.2) lineHeight = 3.2;

            doc.setFontSize(6);
            doc.setFont("courier", "italic");
            const subLine = item.barcode
                ? `P.U: ${formatBs(unitPriceBs)} | Cód: ${item.barcode}`
                : `P.U: ${formatBs(unitPriceBs)}`;
            doc.text(subLine, MARGIN, y + lineHeight);
            doc.setFont("courier", "normal");
            lineHeight += 2.6;

            y += lineHeight + 1.8;
        });

        drawDashedDivider(y);
        y += 3;

        const hTot = rowText("TOTAL NOTA DE CRÉDITO:", formatBs(returnData.total_refund_usd * effectiveRate), y, 7.8, true);
        y += hTot + 2.5;

        try {
            const barcodeCanvas = document.querySelector('#return-ticket-barcode canvas') as HTMLCanvasElement;
            if (barcodeCanvas) {
                const barcodeImg = barcodeCanvas.toDataURL('image/png');
                const bWidth = is58mm ? 26 : 32;
                const bHeight = is58mm ? 7 : 8;
                centerImage(barcodeImg, y, bWidth, bHeight);
                y += bHeight - 1.5;
            }

            const qrCanvas = document.querySelector('#return-ticket-qr canvas') as HTMLCanvasElement;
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

        drawDashedDivider(y);
        y += 2.5;
        centerText("¡COMPROBANTE DE DEVOLUCIÓN!", y, 7.5, true); y += 3.5;
        // NOTA SENIAT: Documento no fiscal - Control interno.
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
        doc.save(`Devolucion_${returnData.id}.pdf`);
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
            <div className="relative w-full max-w-xs rounded-2xl bg-white shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-1.5 bg-gray-50 border-b border-gray-100 px-3 py-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <button
                            onClick={handleSendEmailClick}
                            disabled={isSendingEmail}
                            className="flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 shadow transition-colors disabled:opacity-50"
                            title="Enviar recibo de devolución por correo"
                        >
                            <Mail className="h-3 w-3" />
                            Correo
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
                            onClick={handleServerPrint}
                            disabled={isServerPrinting}
                            className="flex items-center gap-1 rounded-full bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-700 shadow transition-colors disabled:opacity-50 cursor-pointer"
                            title="Imprimir directamente en la impresora conectada al PC servidor"
                        >
                            <Printer className="h-3 w-3" />
                            {isServerPrinting ? "Enviando..." : "Imp. Servidor"}
                        </button>
                        <button
                            onClick={handleDownloadPDF}
                            className="flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-700 shadow transition-colors"
                        >
                            <Download className="h-3 w-3" />
                            PDF
                        </button>
                    </div>
                    <button
                        onClick={onClose}
                        className="ml-auto rounded-full bg-gray-200 p-1 text-gray-700 hover:bg-gray-300 transition-colors"
                    >
                        <X className="h-3.5 w-3.5" />
                    </button>
                </div>

                <div className="overflow-y-auto flex-1 min-h-0 custom-scrollbar px-4 py-3 bg-neutral-50/50">
                    <div className="ticket-body mx-auto max-w-65 flex flex-col items-center text-center font-mono text-[10px] text-black leading-tight bg-white p-3 border border-gray-200 rounded shadow-sm">
                        <div className="mb-1.5 w-full">
                            <h2 className="text-sm font-bold uppercase tracking-wider mb-0.5">{biz.name || "Víveres App"}</h2>
                            <h3 className="text-xs font-bold uppercase text-red-600 mb-0.5">COMPROBANTE DE DEVOLUCIÓN</h3>
                            <p className="text-[9px] text-gray-500 italic mb-1.5">{biz.description || "\"Calidad y servicio a tu puerta\""}</p>
                            <div className="border-y border-dashed border-gray-400 py-1 uppercase text-[8px] space-y-0.5">
                                <div className="font-bold">RIF: {biz.rif || "J-12345678-9"}</div>
                                <div className="text-[7.5px] font-normal text-gray-700 leading-tight">DIR: {biz.address || "Venezuela"}</div>
                                <div className="font-bold">TEL: {biz.phone || "0412-1234567"}</div>
                            </div>
                        </div>

                        <div className="flex w-full justify-between items-center my-1.5 text-[9px]">
                            <span className="font-bold text-red-600">#DEV-{returnData.id.toString().padStart(6, '0')}</span>
                            <span className="text-gray-600">{new Date(returnData.created_at).toLocaleString('es-VE', { dateStyle: 'short', timeStyle: 'short' })}</span>
                        </div>

                        <div className="w-full bg-red-50 border border-red-200 rounded p-1 mb-1.5 text-left">
                            <div className="text-[8.5px] font-bold">COMPROBANTE AFECTADO: #{returnData.sale_id.toString().padStart(6, '0')}</div>
                        </div>

                        {returnData.credit_note_code && (
                            <div className="w-full bg-blue-50 border border-blue-200 rounded p-1 mb-1.5 text-left">
                                <div className="text-[8.5px] font-bold text-blue-700">NOTA DE CRÉDITO: {returnData.credit_note_code}</div>
                            </div>
                        )}

                        <div className="w-full text-[8.5px] mb-1 text-left">
                            <span className="font-bold">MÉTODO: </span>
                            <span>{returnData.refund_method === 'cash' ? 'EFECTIVO' : returnData.refund_method === 'credit_note' ? 'NOTA DE CRÉDITO' : 'MÉTODO ORIGINAL'}</span>
                        </div>

                        {returnData.reason && (
                            <div className="w-full text-[8.5px] mb-1 text-left">
                                <span className="font-bold">MOTIVO: </span>
                                <span>{returnData.reason}</span>
                            </div>
                        )}

                        <div className="w-full border-b border-dashed border-gray-400 pb-1 mb-1">
                            <div className="flex w-full text-[8.5px] font-bold border-b border-gray-300 mb-1 pb-0.5">
                                <span className="w-[50%] text-left">PRODUCTO</span>
                                <span className="w-[15%] text-center">CNT</span>
                                <span className="w-[35%] text-right">TOTAL (Bs.)</span>
                            </div>
                            {returnData.items.map((item, idx) => {
                                const unitPriceBs = item.unit_price_usd * effectiveRate;
                                const itemTotalBs = item.subtotal_usd * effectiveRate;
                                return (
                                    <div key={idx} className="flex flex-col w-full py-0.5 text-[9px] border-b border-dotted border-gray-200 last:border-0">
                                        <div className="flex w-full justify-between items-start">
                                            <span className="w-[50%] text-left wrap-break-word pr-1 font-medium leading-tight">{item.product_name || `Item #${item.product_id}`}</span>
                                            <span className="w-[15%] text-center">{item.quantity}</span>
                                            <span className="w-[35%] text-right font-bold">{formatBs(itemTotalBs)}</span>
                                        </div>
                                        <div className="flex w-full justify-between text-[7.5px] italic text-gray-500">
                                            <span>P.U: {formatBs(unitPriceBs)}</span>
                                            {item.barcode && <span>Cód: {item.barcode}</span>}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="w-full flex justify-between items-center mt-1 border-t-2 border-red-400 pt-1.5">
                            <span className="text-[9.5px] font-black text-red-600 uppercase">TOTAL NOTA DE CRÉDITO:</span>
                            <span className="text-[11px] font-black text-red-600">{formatBs(returnData.total_refund_usd * effectiveRate)}</span>
                        </div>

                        <div className="w-full mt-2 flex flex-col items-center gap-1 pt-1.5 border-t border-dashed border-gray-400">
                            <div id="return-ticket-barcode" className="scale-75 origin-center -my-2">
                                <Barcode
                                    value={`DEV-${returnData.id.toString().padStart(10, '0')}`}
                                    width={1.0}
                                    height={24}
                                    fontSize={9}
                                    displayValue={false}
                                    renderer="canvas"
                                />
                            </div>
                            <div id="return-ticket-qr" className="mt-1 flex flex-col items-center">
                                <QRCodeCanvas
                                    value={JSON.stringify({
                                        id: returnData.id,
                                        type: 'return',
                                        rif: biz.rif || "",
                                        factura_afectada: `#${returnData.sale_id.toString().padStart(6, '0')}`,
                                        total: formatBs(returnData.total_refund_usd * effectiveRate),
                                        date: returnData.created_at
                                    })}
                                    size={70}
                                    level="M"
                                />
                                <p className="text-[7.5px] text-gray-400 mt-0.5">Escanea para verificar</p>
                                <p className="text-[6.5px] text-gray-400 mt-1 font-bold uppercase tracking-wider">¡Gracias por su preferencia!</p>
                                {/* NOTA SENIAT: Documento no fiscal · Control interno */}
                                <p className="text-[6px] text-gray-300 mt-1 font-semibold uppercase tracking-widest">Powered by ViveresApp</p>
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
                            <Mail className="h-4 w-4 text-red-500" />
                            Enviar Devolución por Correo
                        </h4>
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 mb-4 leading-normal">
                            Confirma o ingresa el correo electrónico para enviar el recibo de devolución.
                        </p>
                        <input
                            type="email"
                            value={emailAddress}
                            onChange={(e) => setEmailAddress(e.target.value)}
                            placeholder="cliente@correo.com"
                            className="w-full rounded-lg border border-gray-200 bg-gray-50 p-2.5 text-xs outline-none focus:border-red-400 focus:ring-1 focus:ring-red-400 dark:border-gray-700 dark:bg-gray-800 dark:text-white mb-4"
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
                                className="flex-1 rounded-xl bg-red-600 py-2.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50 transition-colors"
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
