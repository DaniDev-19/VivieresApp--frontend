export type PaperFormat = 'letter' | 'a4';

export type InvoiceTheme = 'corporate' | 'modern' | 'classic' | 'creative' | 'executive' | 'fiscal';

export interface WatermarkConfig {
    enabled: boolean;
    text: string;
    opacity: number; // e.g. 0.15
    color: string;   // hex string e.g. '#ef4444'
    angle: number;   // degrees e.g. -45
    fontSize: number; // pt size e.g. 50
}

export interface BusinessInfo {
    name: string;
    rif: string;
    phone: string;
    address: string;
    email: string;
    instagram?: string;
    logoUrl?: string; // base64 or URL
}

export interface InvoiceCustomer {
    name: string;
    cedula: string;
    phone: string;
    address: string;
    email?: string;
}

export interface InvoiceItem {
    id: string;
    code?: string;
    description: string;
    quantity: number;
    unitPriceUsd: number;
    applyIva?: boolean;
}

export interface InvoiceConfig {
    paperFormat: PaperFormat;
    theme: InvoiceTheme;
    primaryColor: string;
    invoiceNumber: string;
    controlNumber?: string;
    issueDate: string;
    dueDate?: string;
    business: BusinessInfo;
    customer: InvoiceCustomer;
    watermark: WatermarkConfig;
    items: InvoiceItem[];
    taxRatePercent: number;
    deliveryFeeUsd: number;
    bcvRate: number;
    notes?: string;
    terms?: string;
    showSignatures: boolean;
    paymentMethodInfo?: string;
}
