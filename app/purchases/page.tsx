"use client";

import { useState } from "react";
import { Package, Truck, FileText, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { toast } from "sonner";
import { ProvidersList } from "@/components/purchases/ProvidersList";
import { OrdersList } from "@/components/purchases/OrdersList";

type Tab = "orders" | "providers";

export default function PurchasesPage() {
    const [activeTab, setActiveTab] = useState<Tab>("orders");
    const queryClient = useQueryClient();

    const autoRestockMutation = useMutation({
        mutationFn: async () => (await api.post("/purchases/auto-restock")).data,
        onSuccess: (res: any) => {
            if (res.created_orders_count > 0) {
                toast.success(res.message || `Se crearon ${res.created_orders_count} borrador(es) de compra.`);
                setActiveTab("orders");
                queryClient.invalidateQueries({ queryKey: ["purchases"] });
            } else {
                toast.info(res.message || "No hay productos con stock bajo en este momento.");
            }
        },
        onError: (err: any) => {
            toast.error(err?.response?.data?.detail || "Error al generar órdenes automáticas");
        },
    });

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <Package className="h-6 w-6 text-indigo-600" />
                        Compras y Proveedores
                    </h2>
                    <p className="text-gray-500 dark:text-gray-400">
                        Gestiona tus pedidos de reposición
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => autoRestockMutation.mutate()}
                    disabled={autoRestockMutation.isPending}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-amber-600 disabled:opacity-50 transition-colors cursor-pointer shadow-xs"
                >
                    <Sparkles className="h-4 w-4" />
                    {autoRestockMutation.isPending ? "Analizando stock..." : "Reabastecer Stock Bajo"}
                </button>
            </div>

            {/* Tabs Navigation */}
            <div className="flex gap-4 rounded-xl bg-blue-900/5 p-1 dark:bg-gray-800/50 w-fit">
                <button
                    onClick={() => setActiveTab("orders")}
                    className={`
                        relative rounded-lg px-3 py-1.5 text-sm font-medium outline-2 outline-sky-400 transition focus-visible:outline-2
                        ${activeTab === "orders" ?
                            "text-indigo-700 dark:text-indigo-300" :
                            "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
                        }
                    `}
                >
                    {activeTab === "orders" && (
                        <motion.div
                            layoutId="active-pill"
                            className="absolute inset-0 bg-white shadow-sm dark:bg-gray-700 rounded-lg"
                            transition={{ type: "spring", stiffness: 500, damping: 30 }}
                        />
                    )}
                    <span className="cursor-pointer relative z-10 flex items-center gap-2">
                        <FileText className="w-4 h-4" /> Pedidos
                    </span>
                </button>
                <button
                    onClick={() => setActiveTab("providers")}
                    className={`
                        relative rounded-lg px-3 py-1.5 text-sm font-medium outline-2 outline-sky-400 transition focus-visible:outline-2
                        ${activeTab === "providers" ?
                            "text-indigo-700 dark:text-indigo-300" :
                            "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
                        }
                    `}
                >
                    {activeTab === "providers" && (
                        <motion.div
                            layoutId="active-pill"
                            className="absolute inset-0 bg-white shadow-sm dark:bg-gray-700 rounded-lg"
                            transition={{ type: "spring", stiffness: 500, damping: 30 }}
                        />
                    )}
                    <span className="cursor-pointer relative z-10 flex items-center gap-2">
                        <Truck className="w-4 h-4" /> Proveedores
                    </span>
                </button>
            </div>

            {/* Content Area */}
            <div className="min-h-100">
                <AnimatePresence mode="wait">
                    {activeTab === "orders" ? (
                        <motion.div
                            key="orders"
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 20 }}
                            transition={{ duration: 0.2 }}
                        >
                            <OrdersList />
                        </motion.div>
                    ) : (
                        <motion.div
                            key="providers"
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 20 }}
                            transition={{ duration: 0.2 }}
                        >
                            <ProvidersList />
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
