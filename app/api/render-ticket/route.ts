import { NextRequest, NextResponse } from "next/server";
import React from "react";

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { type = "sale", sale, returnData, exchangeData, rates, businessConfig } = body;

        const businessName = businessConfig?.name || process.env.NEXT_PUBLIC_BUSINESS_NAME || "Víveres App";
        const businessDescription = businessConfig?.description || process.env.NEXT_PUBLIC_BUSINESS_DESCRIPTION || "Control de Ventas & Facturación";
        const businessRif = businessConfig?.rif || process.env.NEXT_PUBLIC_BUSINESS_RIF || "J-00000000-0";
        const businessPhone = businessConfig?.phone || process.env.NEXT_PUBLIC_BUSINESS_PHONE || "0416-7659711";
        const businessAddress = businessConfig?.address || process.env.NEXT_PUBLIC_BUSINESS_ADDRESS || "Venezuela";

        // Dynamic import of react-dom/server to prevent Next.js from complaining
        const { renderToString } = await import("react-dom/server");

        let html = "";

        if (type === "return") {
            if (!returnData) {
                return NextResponse.json({ error: "Faltan los datos de la devolución" }, { status: 400 });
            }
            const { ReturnTicketEmail } = await import("@/components/emails/ReturnTicketEmail");
            html = renderToString(
                React.createElement(ReturnTicketEmail, {
                    returnData,
                    rates,
                    businessName,
                    businessDescription,
                    businessRif,
                    businessPhone,
                    businessAddress
                })
            );
        } else if (type === "exchange") {
            if (!exchangeData) {
                return NextResponse.json({ error: "Faltan los datos del cambio" }, { status: 400 });
            }
            const { ExchangeTicketEmail } = await import("@/components/emails/ExchangeTicketEmail");
            html = renderToString(
                React.createElement(ExchangeTicketEmail, {
                    exchangeData,
                    rates,
                    businessName,
                    businessDescription,
                    businessRif,
                    businessPhone,
                    businessAddress
                })
            );
        } else {
            // Default: sale ticket
            if (!sale) {
                return NextResponse.json({ error: "Faltan los datos de la venta" }, { status: 400 });
            }
            const { SaleTicketEmail } = await import("@/components/emails/SaleTicketEmail");
            html = renderToString(
                React.createElement(SaleTicketEmail, {
                    sale,
                    rates,
                    businessName,
                    businessDescription,
                    businessRif,
                    businessPhone,
                    businessAddress
                })
            );
        }

        return NextResponse.json({ html });
    } catch (error: any) {
        console.error("Error rendering email ticket template:", error);
        return NextResponse.json({ error: error.message || "Error interno del servidor" }, { status: 500 });
    }
}
