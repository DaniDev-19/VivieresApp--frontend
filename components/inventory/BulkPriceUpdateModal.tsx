"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { Modal } from "@/components/ui/Modal";
import { Category } from "@/types";
import { Percent, TrendingUp, TrendingDown, AlertCircle, Loader2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

interface BulkPriceUpdateModalProps {
    isOpen: boolean;
    onClose: () => void;
    categories?: Category[];
    selectedProductIds?: number[];
    onSuccess: () => void;
}

export function BulkPriceUpdateModal({
    isOpen,
    onClose,
    categories = [],
    selectedProductIds = [],
    onSuccess,
}: BulkPriceUpdateModalProps) {
    const queryClient = useQueryClient();

    const [scope, setScope] = useState<"all" | "category" | "selective">(
        selectedProductIds.length > 0 ? "selective" : "all"
    );
    const [categoryId, setCategoryId] = useState<number | null>(
        categories.length > 0 ? categories[0].id : null
    );
    const [direction, setDirection] = useState<"increase" | "decrease">("increase");
    const [percentageValue, setPercentageValue] = useState<number>(10);
    const [updateOffers, setUpdateOffers] = useState<boolean>(true);

    const effectivePercentage = direction === "increase" ? percentageValue : -percentageValue;

    const mutation = useMutation({
        mutationFn: async () => {
            const payload = {
                percentage: effectivePercentage,
                scope,
                category_id: scope === "category" ? categoryId : null,
                product_ids: scope === "selective" ? selectedProductIds : null,
                update_offers: updateOffers,
            };
            const { data } = await api.post("/products/bulk-price-update", payload);
            return data;
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ["products"] });
            toast.success("Ajuste masivo completado", {
                description: data.message || `Se actualizaron ${data.updated_count} productos.`,
            });
            onSuccess();
            onClose();
        },
        onError: (err: any) => {
            toast.error("Error al actualizar precios", {
                description: err.response?.data?.detail || "Inténtalo de nuevo",
            });
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (percentageValue <= 0) {
            toast.error("Por favor ingresa un porcentaje mayor a 0");
            return;
        }
        if (scope === "category" && !categoryId) {
            toast.error("Por favor selecciona una categoría");
            return;
        }
        if (scope === "selective" && selectedProductIds.length === 0) {
            toast.error("No hay productos seleccionados en la tabla");
            return;
        }
        mutation.mutate();
    };

    // Cálculos de ejemplo para el preview
    const sampleCost = 10.0;
    const sampleMargin = 0.3; // 30%
    const sampleOriginalPrice = sampleCost * (1 + sampleMargin);
    const sampleNewCost = Math.max(0, sampleCost * (1 + effectivePercentage / 100));
    const sampleNewPrice = sampleNewCost * (1 + sampleMargin);

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Ajuste Masivo de Precios en Cascada">
            <form onSubmit={handleSubmit} className="space-y-5">
                {/* Indicador de cabecera */}
                <div className="flex items-center gap-3 p-3.5 bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 rounded-xl">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-md">
                        <Percent className="h-5 w-5" />
                    </div>
                    <div className="text-xs">
                        <h4 className="font-bold text-indigo-900 dark:text-indigo-200 text-sm">
                            Aumento o Reducción Porcentual
                        </h4>
                        <p className="text-indigo-700 dark:text-indigo-300">
                            Ajusta el costo neto y recalcula automáticamente los precios finales en USD conservando el margen de ganancia.
                        </p>
                    </div>
                </div>

                {/* 1. Selección de Ámbito */}
                <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase mb-2">
                        1. Ámbito de Aplicación
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                        <button
                            type="button"
                            onClick={() => setScope("all")}
                            className={`p-3 rounded-xl border text-xs font-semibold text-center transition-all cursor-pointer ${
                                scope === "all"
                                    ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-500 shadow-sm"
                                    : "border-gray-200 bg-white text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400 hover:bg-gray-50"
                            }`}
                        >
                            Global
                            <span className="block text-[10px] font-normal text-gray-500 dark:text-gray-400 mt-0.5">
                                Todos los productos
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setScope("category")}
                            className={`p-3 rounded-xl border text-xs font-semibold text-center transition-all cursor-pointer ${
                                scope === "category"
                                    ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-500 shadow-sm"
                                    : "border-gray-200 bg-white text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400 hover:bg-gray-50"
                            }`}
                        >
                            Por Categoría
                            <span className="block text-[10px] font-normal text-gray-500 dark:text-gray-400 mt-0.5">
                                Solo una categoría
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setScope("selective")}
                            className={`p-3 rounded-xl border text-xs font-semibold text-center transition-all cursor-pointer ${
                                scope === "selective"
                                    ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-500 shadow-sm"
                                    : "border-gray-200 bg-white text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400 hover:bg-gray-50"
                            }`}
                        >
                            Seleccionados
                            <span className="block text-[10px] font-normal text-gray-500 dark:text-gray-400 mt-0.5">
                                {selectedProductIds.length} elegidos
                            </span>
                        </button>
                    </div>
                </div>

                {/* Sub-selector de Categoría si aplica */}
                {scope === "category" && (
                    <div className="space-y-1">
                        <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                            Selecciona la Categoría Afectada:
                        </label>
                        <Select
                            value={categoryId ? categoryId.toString() : ""}
                            onValueChange={(val) => setCategoryId(Number(val))}
                        >
                            <SelectTrigger className="w-full rounded-xl border border-gray-200 bg-white py-2.5 px-3 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white">
                                <SelectValue placeholder="Seleccionar categoría..." />
                            </SelectTrigger>
                            <SelectContent position="popper">
                                {categories.map((cat) => (
                                    <SelectItem key={cat.id} value={cat.id.toString()}>
                                        {cat.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                )}

                {/* Warning de selección si scope es selective pero no hay productos */}
                {scope === "selective" && selectedProductIds.length === 0 && (
                    <div className="flex items-center gap-2 p-3 text-xs bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 rounded-xl border border-amber-200 dark:border-amber-800">
                        <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                        <span>Marca las casillas de verificación en la tabla del inventario para seleccionar los productos deseados.</span>
                    </div>
                )}

                {/* 2. Dirección y Porcentaje */}
                <div className="space-y-3">
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase">
                        2. Ajuste Porcentual (%)
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                        <button
                            type="button"
                            onClick={() => setDirection("increase")}
                            className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border text-sm font-semibold transition-all cursor-pointer ${
                                direction === "increase"
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 shadow-sm"
                                    : "bg-white text-gray-700 border-gray-200 dark:bg-gray-900 dark:text-gray-300 dark:border-gray-800"
                            }`}
                        >
                            <TrendingUp className="h-4 w-4 text-emerald-600" />
                            Aumentar (+)
                        </button>
                        <button
                            type="button"
                            onClick={() => setDirection("decrease")}
                            className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border text-sm font-semibold transition-all cursor-pointer ${
                                direction === "decrease"
                                    ? "bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800 shadow-sm"
                                    : "bg-white text-gray-700 border-gray-200 dark:bg-gray-900 dark:text-gray-300 dark:border-gray-800"
                            }`}
                        >
                            <TrendingDown className="h-4 w-4 text-rose-600" />
                            Disminuir (-)
                        </button>
                    </div>

                    <div className="relative">
                        <span className="absolute left-3.5 top-2.5 text-gray-400 font-bold">%</span>
                        <input
                            type="number"
                            step="any"
                            min="0.01"
                            required
                            value={percentageValue || ""}
                            onChange={(e) => setPercentageValue(Math.max(0, parseFloat(e.target.value) || 0))}
                            placeholder="Ej. 10.0"
                            className="w-full rounded-xl border border-gray-200 bg-white p-2.5 pl-9 text-sm font-bold outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                        />
                    </div>
                </div>

                {/* Checkbox para ofertas */}
                <div className="flex items-center gap-3 rounded-xl border border-gray-100 p-3 bg-gray-50 dark:bg-gray-800/40 dark:border-gray-800">
                    <input
                        type="checkbox"
                        id="update_offers"
                        checked={updateOffers}
                        onChange={(e) => setUpdateOffers(e.target.checked)}
                        className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    <label htmlFor="update_offers" className="text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer">
                        Ajustar también precios de oferta fijos en la misma proporción
                    </label>
                </div>

                {/* Vista previa de cálculo */}
                <div className="p-3.5 bg-gray-100 dark:bg-gray-800/60 rounded-xl space-y-1.5 text-xs text-gray-600 dark:text-gray-400">
                    <div className="font-semibold text-gray-900 dark:text-gray-200 flex items-center justify-between">
                        <span>Vista Previa del Ajuste ({effectivePercentage > 0 ? `+${effectivePercentage}` : effectivePercentage}%):</span>
                        <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${effectivePercentage > 0 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300' : 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300'}`}>
                            {effectivePercentage > 0 ? `+${percentageValue}%` : `-${percentageValue}%`}
                        </span>
                    </div>
                    <div className="flex justify-between border-t border-gray-200 dark:border-gray-700 pt-1.5">
                        <span>Ejemplo de Costo ($10.00):</span>
                        <span className="font-bold text-gray-900 dark:text-white">
                            ${sampleCost.toFixed(2)} ➔ ${sampleNewCost.toFixed(2)}
                        </span>
                    </div>
                    <div className="flex justify-between">
                        <span>Ejemplo de Venta ($13.00 con 30%):</span>
                        <span className="font-bold text-indigo-600 dark:text-indigo-400">
                            ${sampleOriginalPrice.toFixed(2)} ➔ ${sampleNewPrice.toFixed(2)}
                        </span>
                    </div>
                </div>

                {/* Botones de acción */}
                <div className="flex gap-3 justify-end pt-2 border-t border-gray-100 dark:border-gray-800">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={mutation.isPending}
                        className="py-2.5 px-4 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                        Cancelar
                    </button>
                    <button
                        type="submit"
                        disabled={mutation.isPending || (scope === "selective" && selectedProductIds.length === 0)}
                        className="flex items-center gap-2 py-2.5 px-5 rounded-xl bg-indigo-600 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors shadow-lg shadow-indigo-200 dark:shadow-none cursor-pointer"
                    >
                        {mutation.isPending ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Aplicando ajuste...
                            </>
                        ) : (
                            <>
                                <CheckCircle2 className="h-4 w-4" />
                                Confirmar Ajuste Masivo
                            </>
                        )}
                    </button>
                </div>
            </form>
        </Modal>
    );
}
