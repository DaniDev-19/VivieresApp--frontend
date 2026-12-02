"use client";

import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";

export interface BusinessConfig {
    business_info: {
        name: string;
        description: string;
        rif: string;
        phone: string;
        address: string;
        email: string;
        instagram: string;
        logo_url?: string;
        maps_embed_url?: string;
    };
    payment_methods: {
        pago_movil: {
            banco: string;
            telefono: string;
            rif_ci: string;
            nombre: string;
            info: string;
            extra: string;
        };
        zelle: {
            info: string;
            extra: string;
        };
        binance: {
            pay_id: string;
            info: string;
            extra: string;
        };
        zinli: {
            correo: string;
            info: string;
            extra: string;
        };
        paypal: {
            correo: string;
        };
        airtm: {
            correo: string;
        };
    };
    delivery_fees: {
        std_fee: number;
        ext_fee: number;
    };
}

export const DEFAULT_BUSINESS_CONFIG: BusinessConfig = {
    business_info: {
        name: process.env.NEXT_PUBLIC_BUSINESS_NAME || "ViveresApp",
        description: process.env.NEXT_PUBLIC_BUSINESS_DESCRIPTION || "Gestión de inventario, ventas y pedidos web.",
        rif: process.env.NEXT_PUBLIC_BUSINESS_RIF || "J-00000000-0",
        phone: process.env.NEXT_PUBLIC_BUSINESS_PHONE || "0412-1234567",
        address: process.env.NEXT_PUBLIC_BUSINESS_ADDRESS || "Venezuela",
        email: process.env.NEXT_PUBLIC_BUSINESS_EMAIL || "",
        instagram: process.env.NEXT_PUBLIC_BUSINESS_IG || "",
        logo_url: "",
        maps_embed_url: "https://www.google.com/maps/embed?pb=!1m13!1m8!1m3!1d3922.0117771239097!2d-71.6229949!3d10.5782509!3m2!1i1024!2i768!4f13.1!3m2!1m1!2zMTDCsDM0JzQxLjciTiA3McKwMzcnMjIuOCJX!5e0!3m2!1ses!2sve!4v1766962895880!5m2!1ses!2sve",
    },
    payment_methods: {
        pago_movil: {
            banco: "0102",
            telefono: process.env.NEXT_PUBLIC_BUSINESS_PHONE || "",
            rif_ci: process.env.NEXT_PUBLIC_BUSINESS_RIF || "",
            nombre: process.env.NEXT_PUBLIC_BUSINESS_NAME || "",
            info: process.env.NEXT_PUBLIC_PAYMENT_PAGO_MOVIL_INFO || "",
            extra: process.env.NEXT_PUBLIC_PAYMENT_PAGO_MOVIL_EXTRA || "",
        },
        zelle: {
            info: process.env.NEXT_PUBLIC_PAYMENT_ZELLE_INFO || "",
            extra: process.env.NEXT_PUBLIC_PAYMENT_ZELLE_EXTRA || "",
        },
        binance: {
            pay_id: "",
            info: process.env.NEXT_PUBLIC_PAYMENT_BINANCE_INFO || "",
            extra: process.env.NEXT_PUBLIC_PAYMENT_BINANCE_EXTRA || "",
        },
        zinli: {
            correo: "",
            info: process.env.NEXT_PUBLIC_PAYMENT_ZINLI_INFO || "",
            extra: process.env.NEXT_PUBLIC_PAYMENT_ZINLI_EXTRA || "",
        },
        paypal: { correo: "" },
        airtm: { correo: "" },
    },
    delivery_fees: {
        std_fee: Number(process.env.NEXT_PUBLIC_DELIVERY_STD_FEE || 2),
        ext_fee: Number(process.env.NEXT_PUBLIC_DELIVERY_EXT_FEE || 5),
    },
};

export function useBusinessConfig() {
    const query = useQuery<BusinessConfig>({
        queryKey: ["public-config"],
        queryFn: async () => {
            const { data } = await api.get("/settings/public/config");
            return data;
        },
        placeholderData: DEFAULT_BUSINESS_CONFIG,
        staleTime: 5 * 60 * 1000,
    });

    return {
        config: query.data ?? DEFAULT_BUSINESS_CONFIG,
        isLoading: query.isLoading,
        refetch: query.refetch,
    };
}
