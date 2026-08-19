import { jsPDF } from "jspdf";
import autoTable from 'jspdf-autotable';
import { InvoiceConfig } from "@/types/facturero";

// Helper to convert hex to RGB
function hexToRgb(hex: string) {
    let cleanHex = hex.replace('#', '');
    if (cleanHex.length === 3) {
        cleanHex = cleanHex.split('').map(c => c + c).join('');
    }
    const num = parseInt(cleanHex, 16);
    return {
        r: (num >> 16) & 255,
        g: (num >> 8) & 255,
        b: num & 255
    };
}

export function generateFactureroPdf(config: InvoiceConfig, action: 'download' | 'preview' = 'download') {
    // 1. Setup Document with specified format
    // 'letter': 215.9 x 279.4 mm | 'a4': 210 x 297 mm
    const format = config.paperFormat === 'a4' ? 'a4' : 'letter';
    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: format
    });

    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;

    // Theme RGB color
    const primaryRgb = hexToRgb(config.primaryColor || '#4f46e5');

    // --- 2. Watermark ("Marca de Agua") ---
    if (config.watermark?.enabled && config.watermark?.text) {
        try {
            doc.saveGraphicsState();
            const wmRgb = hexToRgb(config.watermark.color || '#ef4444');
            doc.setTextColor(wmRgb.r, wmRgb.g, wmRgb.b);
            doc.setFontSize(config.watermark.fontSize || 54);
            doc.setFont('helvetica', 'bold');

            // Apply opacity if supported by jsPDF GState
            try {
                const gState = new (doc as any).GState({ opacity: config.watermark.opacity || 0.15 });
                doc.setGState(gState);
            } catch (e) {
                // Fallback: color will be rendered normally if GState fails
            }

            const cx = pageWidth / 2;
            const cy = pageHeight / 2;
            doc.text(config.watermark.text.toUpperCase(), cx, cy, {
                align: 'center',
                angle: config.watermark.angle || -45
            });
            doc.restoreGraphicsState();
        } catch (err) {
            console.warn("Watermark rendering warning:", err);
        }
    }

    // --- 3. Header Styling according to Theme ("Motivo") ---
    let startY = 20;

    if (config.theme === 'corporate') {
        // Corporate: Solid background banner for top header
        doc.setFillColor(primaryRgb.r, primaryRgb.g, primaryRgb.b);
        doc.rect(0, 0, pageWidth, 12, 'F');

        // Business Name
        doc.setFontSize(22);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(primaryRgb.r, primaryRgb.g, primaryRgb.b);
        doc.text(config.business.name.toUpperCase(), 20, 26);

        // Right side Invoice Label
        doc.setFontSize(16);
        doc.setTextColor(40);
        doc.text("FACTURA", pageWidth - 20, 26, { align: "right" });
    } else if (config.theme === 'modern') {
        // Modern: High-contrast dark top accent card
        doc.setFillColor(30, 41, 59); // Slate-800
        doc.roundedRect(15, 12, pageWidth - 30, 28, 4, 4, 'F');

        doc.setFontSize(20);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(255, 255, 255);
        doc.text(config.business.name.toUpperCase(), 22, 26);

        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(203, 213, 225); // Slate-300
        doc.text(`RIF: ${config.business.rif}`, 22, 32);

        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(255, 255, 255);
        doc.text(`FACTURA #${config.invoiceNumber}`, pageWidth - 22, 26, { align: "right" });

        startY = 44;
    } else if (config.theme === 'classic') {
        // Classic: Double outer border line like traditional paper voucher
        doc.setLineWidth(0.8);
        doc.setDrawColor(60);
        doc.rect(10, 10, pageWidth - 20, pageHeight - 20);
        doc.setLineWidth(0.3);
        doc.rect(11.5, 11.5, pageWidth - 23, pageHeight - 23);

        doc.setFontSize(20);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(0);
        doc.text(config.business.name.toUpperCase(), 20, 25);

        doc.setFontSize(14);
        doc.text("FACTURA FISCAL", pageWidth - 20, 25, { align: "right" });
    } else {
        // Creative / Custom
        doc.setFontSize(22);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(primaryRgb.r, primaryRgb.g, primaryRgb.b);
        doc.text(config.business.name.toUpperCase(), 20, 25);

        doc.setFontSize(14);
        doc.setTextColor(30);
        doc.text("FACTURA DE VENTA", pageWidth - 20, 25, { align: "right" });
    }

    // --- 4. Business Info & Logo ---
    if (config.theme !== 'modern') {
        doc.setFontSize(9);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(90);

        let leftY = 32;

        if (config.business.logoUrl) {
            try {
                doc.addImage(config.business.logoUrl, 'PNG', 20, leftY, 25, 25);
                leftY += 28;
            } catch (e) {
                // If image fails, proceed text normally
            }
        }

        doc.text(`RIF: ${config.business.rif}`, 20, leftY);
        leftY += 4.5;
        doc.text(`Teléfono: ${config.business.phone}`, 20, leftY);
        leftY += 4.5;

        const addressLines = doc.splitTextToSize(`Dirección: ${config.business.address}`, 100);
        doc.text(addressLines, 20, leftY);
        leftY += addressLines.length * 4;

        if (config.business.email) {
            doc.text(`Email: ${config.business.email}`, 20, leftY);
            leftY += 4.5;
        }

        // Right side invoice details
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(30);
        doc.text(`N° Factura: #${config.invoiceNumber}`, pageWidth - 20, 32, { align: "right" });
        if (config.controlNumber) {
            doc.text(`N° Control: ${config.controlNumber}`, pageWidth - 20, 37, { align: "right" });
        }
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.text(`Fecha Emisión: ${config.issueDate}`, pageWidth - 20, 42, { align: "right" });
        if (config.dueDate) {
            doc.text(`Vencimiento: ${config.dueDate}`, pageWidth - 20, 47, { align: "right" });
        }

        startY = Math.max(leftY + 4, 52);
    } else {
        // Modern theme left details under header card
        let leftY = startY + 4;
        doc.setFontSize(9);
        doc.setTextColor(100);
        doc.text(`Teléfono: ${config.business.phone} | Email: ${config.business.email}`, 20, leftY);
        leftY += 4.5;
        doc.text(`Dirección: ${config.business.address}`, 20, leftY);

        doc.text(`Fecha: ${config.issueDate}`, pageWidth - 20, leftY - 4.5, { align: "right" });
        if (config.dueDate) {
            doc.text(`Vence: ${config.dueDate}`, pageWidth - 20, leftY, { align: "right" });
        }

        startY = leftY + 8;
    }

    // Divider Line
    doc.setLineWidth(0.4);
    doc.setDrawColor(220, 226, 235);
    doc.line(20, startY, pageWidth - 20, startY);

    // --- 5. Customer Information Box ---
    const custY = startY + 6;
    doc.setFillColor(248, 250, 252); // Slate 50
    doc.setDrawColor(226, 232, 240); // Slate 200
    doc.roundedRect(20, custY, pageWidth - 40, 26, 2, 2, 'FD');

    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(primaryRgb.r, primaryRgb.g, primaryRgb.b);
    doc.text("DATOS DEL CLIENTE / FACTURAR A:", 25, custY + 6);

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(30);
    doc.text(`Nombre / Razon Social: ${config.customer.name || "Cliente General"}`, 25, custY + 12);
    doc.text(`CI / RIF: ${config.customer.cedula || "N/A"}`, 25, custY + 17);
    doc.text(`Teléfono: ${config.customer.phone || "N/A"}`, 25, custY + 22);

    const clientAddrLines = doc.splitTextToSize(`Dirección: ${config.customer.address || "N/A"}`, (pageWidth - 40) / 2 - 10);
    doc.text(clientAddrLines, pageWidth / 2 + 5, custY + 12);

    const tableStartY = custY + 32;

    // --- 6. Items Table (autoTable) ---
    const tableData = config.items.map(item => {
        const lineTotalUsd = item.quantity * item.unitPriceUsd;
        const lineTotalVes = lineTotalUsd * config.bcvRate;

        const descStr = item.code ? `${item.description}\n[Código: ${item.code}]` : item.description;

        return [
            descStr,
            item.quantity.toString(),
            `$${item.unitPriceUsd.toFixed(2)}`,
            `$${lineTotalUsd.toFixed(2)}`,
            `Bs. ${new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(lineTotalVes)}`
        ];
    });

    autoTable(doc, {
        startY: tableStartY,
        head: [['Descripción del Producto / Servicio', 'Cant.', 'P. Unit (USD)', 'Total (USD)', 'Total (Bs)']],
        body: tableData,
        theme: config.theme === 'classic' ? 'grid' : 'striped',
        headStyles: {
            fillColor: [primaryRgb.r, primaryRgb.g, primaryRgb.b],
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 9
        },
        styles: {
            fontSize: 8.5,
            cellPadding: 3
        },
        columnStyles: {
            0: { cellWidth: 'auto' },
            1: { halign: 'center', cellWidth: 16 },
            2: { halign: 'right', cellWidth: 28 },
            3: { halign: 'right', cellWidth: 28 },
            4: { halign: 'right', cellWidth: 38 }
        },
        margin: { left: 20, right: 20 }
    });

    const finalTableY = (doc as any).lastAutoTable.finalY + 8;

    // --- 7. Calculation of Totals ---
    const subtotalUsd = config.items.reduce((acc, item) => acc + (item.quantity * item.unitPriceUsd), 0);
    const taxUsd = subtotalUsd * ((config.taxRatePercent || 0) / 100);
    const deliveryUsd = config.deliveryFeeUsd || 0;
    const totalUsd = subtotalUsd + taxUsd + deliveryUsd;
    const totalVes = totalUsd * config.bcvRate;

    const rightColX = pageWidth - 20;
    let totY = finalTableY;

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(80);

    // Subtotal
    doc.text("Subtotal:", rightColX - 45, totY);
    doc.text(`$${subtotalUsd.toFixed(2)}`, rightColX, totY, { align: "right" });
    totY += 5;

    // Tax / IVA if applicable
    if (config.taxRatePercent > 0) {
        doc.text(`IVA (${config.taxRatePercent}%):`, rightColX - 45, totY);
        doc.text(`$${taxUsd.toFixed(2)}`, rightColX, totY, { align: "right" });
        totY += 5;
    }

    // Delivery fee if applicable
    if (deliveryUsd > 0) {
        doc.text("Delivery / Envío:", rightColX - 45, totY);
        doc.text(`$${deliveryUsd.toFixed(2)}`, rightColX, totY, { align: "right" });
        totY += 5;
    }

    // TOTAL Badge Box
    doc.setFillColor(primaryRgb.r, primaryRgb.g, primaryRgb.b);
    doc.roundedRect(rightColX - 55, totY, 55, 10, 1.5, 1.5, 'F');

    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(255, 255, 255);
    doc.text("TOTAL USD:", rightColX - 50, totY + 6.5);
    doc.text(`$${totalUsd.toFixed(2)}`, rightColX - 3, totY + 6.5, { align: "right" });

    totY += 14;
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(100);
    doc.text(`Equivalente en Bs: Bs. ${new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2 }).format(totalVes)}`, rightColX, totY, { align: "right" });
    doc.setFontSize(7.5);
    doc.setFont("helvetica", "normal");
    doc.text(`(Tasa Oficial BCV: ${config.bcvRate.toFixed(2)} VES/USD)`, rightColX, totY + 4, { align: "right" });

    // Left side Payment & Notes block
    let leftInfoY = finalTableY;
    if (config.paymentMethodInfo) {
        doc.setFontSize(8.5);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(30);
        doc.text("INFORMACIÓN DE PAGO:", 20, leftInfoY);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(90);

        const payLines = doc.splitTextToSize(config.paymentMethodInfo, 90);
        doc.text(payLines, 20, leftInfoY + 4.5);
        leftInfoY += 5 + (payLines.length * 4);
    }

    if (config.notes) {
        doc.setFontSize(8.5);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(30);
        doc.text("NOTAS / OBSERVACIONES:", 20, leftInfoY);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(90);

        const noteLines = doc.splitTextToSize(config.notes, 90);
        doc.text(noteLines, 20, leftInfoY + 4.5);
        leftInfoY += 5 + (noteLines.length * 4);
    }

    // --- 8. Signatures Block (if enabled) ---
    const maxBottomY = pageHeight - 35;
    if (config.showSignatures) {
        const sigY = Math.max(totY + 15, leftInfoY + 10, maxBottomY - 15);

        doc.setLineWidth(0.4);
        doc.setDrawColor(160);

        // Emisor Signature
        doc.line(30, sigY, 80, sigY);
        doc.setFontSize(8);
        doc.setTextColor(100);
        doc.text("Entregado por / Emisor", 55, sigY + 4, { align: "center" });

        // Receptor Signature
        doc.line(pageWidth - 80, sigY, pageWidth - 30, sigY);
        doc.text("Recibido Conforme / Cliente", pageWidth - 55, sigY + 4, { align: "center" });
    }

    // --- 9. Footer ---
    doc.setFontSize(8);
    doc.setTextColor(140);
    const footerText = config.terms || "Esta es una representación física / administrativa de la factura. Gracias por su preferencia.";
    doc.text(footerText, pageWidth / 2, pageHeight - 12, { align: "center" });

    doc.setFontSize(7);
    doc.setTextColor(180);
    doc.text("Facturero Personalizado • Powered by ViveresApp", pageWidth / 2, pageHeight - 7, { align: "center" });

    // Save or Preview
    if (action === 'download') {
        doc.save(`Factura_${config.invoiceNumber || 'Personalizada'}.pdf`);
    } else {
        const blobUrl = doc.output('bloburl');
        window.open(blobUrl, '_blank');
    }
}
