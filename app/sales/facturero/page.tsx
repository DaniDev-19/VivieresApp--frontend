"use client";

import React from "react";
import { FactureroDesigner } from "@/components/invoices/FactureroDesigner";

export default function FactureroPage() {
    return <FactureroDesigner bcvRate={60.00} />;
}
