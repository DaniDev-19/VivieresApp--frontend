"use client";

import React from "react";
import { Download, X, Eye, Printer } from "lucide-react";
import Barcode from "react-barcode";
import { QRCodeCanvas } from "qrcode.react";
import { jsPDF } from "jspdf";
import type { CartItem } from "@/store/publicStore";
import { useBusinessConfig } from "@/hooks/useBusinessConfig";

interface WebOrderTicketProps {
    order: {
        clientName: string;
        clientCedula: string;
        clientPhone: string;
        clientAddress: string;
        cart: CartItem[];
        totalUSD: number;
        totalBs: number;
        totalTax: number;
        fee: number;
        method: string;
        refCode: string;
    };
    bcvRate: number;
    onClose: () => void;
}

export function WebOrderTicket({ order, bcvRate, onClose }: WebOrderTicketProps) {
    const { config } = useBusinessConfig();
    const biz = config.business_info;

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

        // Header
        const businessName = biz.name || process.env.NEXT_PUBLIC_BUSINESS_NAME || "VIVERES APP";
        const hTitle = centerText(businessName.toUpperCase(), y, is58mm ? 7.5 : 8, true);
        y += hTitle + 1;
        centerText("TICKET DE PEDIDO WEB", y, is58mm ? 7.5 : 8.5, true); y += 3.5;

        drawDashedDivider(y);
        y += 2.5;

        centerText(`RIF: ${biz.rif || process.env.NEXT_PUBLIC_BUSINESS_RIF || "J-12345678-9"}`, y, is58mm ? 7 : 7.5, true); y += 3.2;
        centerText(`Telf: ${biz.phone || process.env.NEXT_PUBLIC_BUSINESS_PHONE || "0412-1234567"}`, y, is58mm ? 7 : 7.5, true); y += 3.5;
        drawDashedDivider(y);
        y += 3;

        // Info Pedido
        const dateFormatted = `${new Date().toLocaleDateString('es-VE')} ${new Date().toLocaleTimeString('es-VE')}`;
        leftText(`FECHA: ${dateFormatted}`, y, 7.5); y += 3.5;
        leftText("CLIENTE:", y, 7, true); y += 3;
        leftText(order.clientName.substring(0, is58mm ? 26 : 35), y, 7); y += 3;
        if (order.clientCedula) { leftText(`CI/RIF: ${order.clientCedula}`, y, 7); y += 3; }
        drawDashedDivider(y);
        y += 3;

        // Tabla
        doc.setFont("courier", "bold");
        doc.setFontSize(7);
        doc.text("DESCRIPCION", MARGIN, y);
        doc.text("CNT", is58mm ? 33 : 42, y);
        const totH = "TOTAL";
        const totHW = doc.getStringUnitWidth(totH) * 7 / doc.internal.scaleFactor;
        doc.text(totH, pageWidth - MARGIN - totHW, y);
        y += 1.5;
        drawDashedDivider(y);
        y += 3;

        order.cart.forEach((item) => {
            const itemTotal = item.quantity * item.price;
            const itemTotalBs = itemTotal * bcvRate;

            doc.setFont("courier", "normal");
            doc.setFontSize(7.5);

            const splitName = doc.splitTextToSize(item.name, is58mm ? 29 : 38);
            doc.text(splitName, MARGIN, y);
            doc.text(item.quantity.toString(), is58mm ? 35 : 44, y);

            const priceStr = `$${itemTotal.toFixed(2)}`;
            const priceWidth = doc.getStringUnitWidth(priceStr) * 7.5 / doc.internal.scaleFactor;
            doc.text(priceStr, pageWidth - MARGIN - priceWidth, y);

            let lineHeight = splitName.length * (7.5 * 0.352778 * 1.15);
            if (lineHeight < 3.2) lineHeight = 3.2;

            doc.setFontSize(6.5);
            const bsStr = `Bs. ${new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(itemTotalBs)}`;
            const bsWidth = doc.getStringUnitWidth(bsStr) * 6.5 / doc.internal.scaleFactor;
            doc.text(bsStr, pageWidth - MARGIN - bsWidth, y + lineHeight);

            y += lineHeight + 2.5;
        });

        drawDashedDivider(y);
        y += 3;

        // Totales
        const subtotal = order.totalUSD - order.totalTax - order.fee;
        const subtotalBs = subtotal * bcvRate;

        rowText("SUBTOTAL:", `$${subtotal.toFixed(2)}`, y, 7.5, true); y += 2.8;
        rightText(`Bs. ${new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(subtotalBs)}`, y, 6.5); y += 3.2;

        if (order.totalTax > 0) {
            rowText("IVA:", `$${order.totalTax.toFixed(2)}`, y, 7.5, true); y += 2.8;
            rightText(`Bs. ${new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(order.totalTax * bcvRate)}`, y, 6.5); y += 3.2;
        }

        if (order.fee > 0) {
            rowText("DELIVERY:", `$${order.fee.toFixed(2)}`, y, 7.5, true); y += 2.8;
            rightText(`Bs. ${new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(order.fee * bcvRate)}`, y, 6.5); y += 3.2;
        }

        drawDashedDivider(y);
        y += 3;

        rowText("TOTAL:", `$${order.totalUSD.toFixed(2)}`, y, 9, true); y += 3.8;
        rightText(`Bs. ${new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(order.totalBs)}`, y, 7.5, true); y += 4.5;

        drawDashedDivider(y);
        y += 2.5;
        leftText("METODO DE PAGO:", y, 7, true); y += 3;
        rowText(order.method, `REF: ${order.refCode}`, y, 7); y += 3.5;

        // Códigos
        try {
            const barcodeCanvas = document.querySelector('#web-ticket-barcode canvas') as HTMLCanvasElement;
            if (barcodeCanvas) {
                const barcodeImg = barcodeCanvas.toDataURL('image/png');
                const bWidth = is58mm ? 26 : 32;
                const bHeight = is58mm ? 7 : 8;
                centerImage(barcodeImg, y, bWidth, bHeight);
                y += bHeight - 1.5;
            }

            const qrCanvas = document.querySelector('#web-ticket-qr canvas') as HTMLCanvasElement;
            if (qrCanvas) {
                const qrImg = qrCanvas.toDataURL('image/png');
                y += 1;
                const qrSize = is58mm ? 14 : 16;
                centerImage(qrImg, y, qrSize, qrSize);
                y += qrSize + 2.5;
                centerText("Escanea para verificar", y, 6); y += 3;
            }
        } catch (e) {
            console.error("Error capturing canvas:", e);
        }

        drawDashedDivider(y);
        y += 2.5;
        centerText("¡TU PEDIDO ESTA SIENDO PROCESADO!", y, 7.5, true); y += 3.5;
        centerText("Muestra este ticket en tienda", y, is58mm ? 5.5 : 6.5); y += 3;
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
        doc.save(`Ticket_Pedido_${Date.now()}.pdf`);
    };

    const handlePreviewPDF = () => {
        const doc = getExactPDFDoc();
        const blob = doc.output("blob");
        const url = URL.createObjectURL(blob);
        window.open(url, "_blank");
        setTimeout(() => URL.revokeObjectURL(url), 60000);
    };

    return (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="relative w-full max-w-xs rounded-2xl bg-white shadow-2xl overflow-y-auto max-h-[90vh] custom-scrollbar flex flex-col">

                <div className="flex gap-1.5 justify-center sticky top-0 bg-white p-2 z-10 border-b border-gray-100">
                    <button
                        onClick={handlePreviewPDF}
                        className="flex-1 flex items-center justify-center gap-1 rounded-full bg-violet-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-violet-700 shadow transition-colors"
                        title="Previsualizar PDF en nueva pestaña para imprimir"
                    >
                        <Eye className="h-3 w-3" />
                        Imprimir / Ver
                    </button>
                    <button
                        onClick={handleDownloadPDF}
                        className="flex-1 flex items-center justify-center gap-1 rounded-full bg-indigo-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-indigo-700 shadow transition-colors"
                    >
                        <Download className="h-3 w-3" />
                        PDF
                    </button>
                    <button
                        onClick={() => window.print()}
                        className="flex items-center justify-center gap-1 rounded-full bg-gray-100 px-2.5 py-1.5 text-[11px] font-bold text-gray-700 hover:bg-gray-200 transition-colors"
                        title="Imprimir directo"
                    >
                        <Printer className="h-3 w-3" />
                    </button>
                    <button
                        onClick={onClose}
                        className="rounded-full bg-red-50 p-1.5 text-red-500 hover:bg-red-100 transition-colors"
                    >
                        <X className="h-3.5 w-3.5" />
                    </button>
                </div>

                {/* VISTA PREVIA */}
                <div id="printable-ticket" className="ticket-body mx-auto max-w-65 flex flex-col items-center text-center font-mono text-[10px] text-black leading-tight bg-white p-3">
                    <div className="mb-1.5 w-full">
                        <h2 className="text-sm font-bold uppercase tracking-wider mb-0.5">{biz.name || process.env.NEXT_PUBLIC_BUSINESS_NAME || "Víveres App"}</h2>
                        <h3 className="text-xs font-bold uppercase mb-1">Ticket de Pedido Web</h3>
                        <div className="border-y border-dashed border-gray-400 py-0.5 uppercase font-bold text-[8.5px]">
                            RIF: {biz.rif || process.env.NEXT_PUBLIC_BUSINESS_RIF || "J-12345678-9"} <br /> Telf: {biz.phone || process.env.NEXT_PUBLIC_BUSINESS_PHONE || "0412-1234567"}
                        </div>
                    </div>

                    <div className="w-full border border-dashed border-gray-400 rounded p-1 mb-1.5 text-left bg-gray-50">
                        <div className="text-[8px] font-bold border-b border-gray-200 mb-0.5 pb-0.5">DATOS DEL CLIENTE</div>
                        <div className="text-[9px] font-medium">{order.clientName}</div>
                        <div className="text-[8.5px] text-gray-600">CI/RIF: {order.clientCedula}</div>
                    </div>

                    <div className="w-full border-b border-dashed border-gray-400 pb-1 mb-1">
                        <div className="flex w-full text-[8.5px] font-bold border-b border-gray-300 mb-1 pb-0.5">
                            <span className="w-[50%] text-left">DESCRIPCION</span>
                            <span className="w-[15%] text-center">CNT</span>
                            <span className="w-[35%] text-right">TOTAL</span>
                        </div>
                        {order.cart.map((item, idx) => {
                            const itemTotal = item.quantity * item.price;
                            return (
                                <div key={idx} className="flex flex-col w-full py-0.5 text-[9px] border-b border-dotted border-gray-200 last:border-0">
                                    <div className="flex w-full justify-between items-start">
                                        <span className="w-[50%] text-left wrap-break-word pr-1 font-medium leading-tight">{item.name}</span>
                                        <span className="w-[15%] text-center">{item.quantity}</span>
                                        <span className="w-[35%] text-right font-bold">${itemTotal.toFixed(2)}</span>
                                    </div>
                                    <div className="flex w-full justify-end">
                                        <span className="text-[7.5px] text-gray-500 italic">Bs. {new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(itemTotal * bcvRate)}</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="w-full flex justify-between items-center mt-1 border-b border-dashed border-gray-400 pb-1.5">
                        <span className="text-[10px] font-black uppercase">TOTAL:</span>
                        <div className="text-right">
                            <span className="block text-[12px] font-black">${order.totalUSD.toFixed(2)}</span>
                            <span className="block text-[8.5px] font-bold text-gray-700">Bs. {new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(order.totalBs)}</span>
                        </div>
                    </div>

                    <div className="w-full mt-1 border-b border-dashed border-gray-400 pb-1.5">
                        <div className="text-[8.5px] font-bold mb-0.5 text-left uppercase border-b border-gray-200">Método de Pago</div>
                        <div className="flex justify-between text-[8.5px]">
                            <span className="uppercase font-medium">{order.method}</span>
                            <span>REF: {order.refCode}</span>
                        </div>
                    </div>

                    <div className="w-full mt-2 flex flex-col items-center gap-1 pt-1.5">
                        <div id="web-ticket-barcode" className="scale-75 origin-center -my-2">
                            <Barcode
                                value={(order.refCode || "ORDER").replace(/\D/g, "").padStart(8, "0") || "00000000"}
                                width={1.0}
                                height={24}
                                fontSize={9}
                                displayValue={false}
                                renderer="canvas"
                            />
                        </div>
                        <div id="web-ticket-qr" className="mt-1 flex flex-col items-center">
                            <QRCodeCanvas
                                value={JSON.stringify({ client: order.clientName, ref: order.refCode })}
                                size={70}
                                level="M"
                            />
                            <p className="text-[7.5px] text-gray-400 mt-0.5">Tu pedido está en proceso</p>
                            <p className="text-[6px] text-gray-300 mt-1 font-semibold uppercase tracking-widest">Powered by ViveresApp</p>
                        </div>
                    </div>
                </div>
            </div>
            <style jsx global>{`
                @media print {
                    @page {
                        size: 70mm auto;
                        margin: 0;
                    }
                    body * { visibility: hidden; }
                    #printable-ticket, #printable-ticket * { visibility: visible; }
                    #printable-ticket { position: absolute; left: 0; top: 0; width: 70mm; max-width: 70mm; padding: 2mm; margin: 0 auto; }
                }
            `}</style>
        </div>
    );
}
