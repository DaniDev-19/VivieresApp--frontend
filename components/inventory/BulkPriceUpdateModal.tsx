"use client";

import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { Modal } from "@/components/ui/Modal";
import { Category } from "@/types";
import { Percent, TrendingUp, TrendingDown, AlertCircle, Loader2, CheckCircle2, DollarSign } from "lucide-react";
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
    initialMinPrice?: string;
    initialMaxPrice?: string;
    onSuccess: () => void;
}

export function BulkPriceUpdateModal({
    isOpen,
    onClose,
    categories = [],
    selectedProductIds = [],
    initialMinPrice = "",
    initialMaxPrice = "",
    onSuccess,
}: BulkPriceUpdateModalProps) {
    const queryClient = useQueryClient();

    const [mode, setMode] = useState<"cost_percentage" | "margin_set" | "price_percentage">("cost_percentage");
    const [scope, setScope] = useState<"all" | "category" | "price_range" | "selective">(
        selectedProductIds.length > 0 ? "selective" : "all"
    );
    const [categoryId, setCategoryId] = useState<number | null>(
        categories.length > 0 ? categories[0].id : null
    );
    const [minPriceInput, setMinPriceInput] = useState(initialMinPrice);
    const [maxPriceInput, setMaxPriceInput] = useState(initialMaxPrice);
    const [direction, setDirection] = useState<"increase" | "decrease">("increase");
    const [percentageValue, setPercentageValue] = useState<number>(10);
    const [marginPercentInput, setMarginPercentInput] = useState<number>(30);
    const [updateOffers, setUpdateOffers] = useState<boolean>(true);

    useEffect(() => {
        if (isOpen) {
            setMinPriceInput(initialMinPrice);
            setMaxPriceInput(initialMaxPrice);
            if (selectedProductIds.length > 0) {
                setScope("selective");
            } else if (initialMinPrice || initialMaxPrice) {
                setScope("price_range");
            }
        }
    }, [isOpen, initialMinPrice, initialMaxPrice, selectedProductIds.length]);

    const effectivePercentage = direction === "increase" ? percentageValue : -percentageValue;

    const mutation = useMutation({
        mutationFn: async () => {
            const payload = {
                mode,
                percentage: mode === "margin_set" ? 0 : effectivePercentage,
                new_margin: mode === "margin_set" ? Number((marginPercentInput / 100).toFixed(4)) : null,
                scope,
                category_id: scope === "category" ? categoryId : null,
                product_ids: scope === "selective" ? selectedProductIds : null,
                min_price: scope === "price_range" && minPriceInput !== "" ? parseFloat(minPriceInput) : null,
                max_price: scope === "price_range" && maxPriceInput !== "" ? parseFloat(maxPriceInput) : null,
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
        if (mode !== "margin_set" && percentageValue <= 0) {
            toast.error("Por favor ingresa un porcentaje mayor a 0");
            return;
        }
        if (mode === "margin_set" && (marginPercentInput < 0 || marginPercentInput > 1000)) {
            toast.error("Ingresa un margen válido entre 0% y 1000%");
            return;
        }
        if (scope === "category" && !categoryId) {
            toast.error("Por favor selecciona una categoría");
            return;
        }
        if (scope === "price_range" && minPriceInput === "" && maxPriceInput === "") {
            toast.error("Indica al menos un precio mínimo o máximo");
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
    const sampleMargin = 0.3;
    const sampleOriginalPrice = sampleCost * (1 + sampleMargin);
    const sampleNewCost =
        mode === "cost_percentage"
            ? Math.max(0, sampleCost * (1 + effectivePercentage / 100))
            : sampleCost;
    const sampleNewPrice =
        mode === "margin_set"
            ? sampleCost * (1 + marginPercentInput / 100)
            : mode === "price_percentage"
            ? Math.max(0, sampleOriginalPrice * (1 + effectivePercentage / 100))
            : sampleNewCost * (1 + sampleMargin);

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Ajuste Masivo de Precios y Margen">
            <form onSubmit={handleSubmit} className="space-y-4">
                {/* 1. Qué modificar */}
                <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase mb-2">
                        1. ¿Qué deseas ajustar?
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <button
                            type="button"
                            onClick={() => setMode("cost_percentage")}
                            className={`p-2.5 rounded-xl border text-xs font-semibold text-center transition-all cursor-pointer ${
                                mode === "cost_percentage"
                                    ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-500 shadow-sm"
                                    : "border-gray-200 bg-white text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400"
                            }`}
                        >
                            Costos y Precios (%)
                            <span className="block text-[10px] font-normal text-gray-500 mt-0.5">
                                Recalcula en cascada
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode("margin_set")}
                            className={`p-2.5 rounded-xl border text-xs font-semibold text-center transition-all cursor-pointer ${
                                mode === "margin_set"
                                    ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-500 shadow-sm"
                                    : "border-gray-200 bg-white text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400"
                            }`}
                        >
                            Margen de Ganancia
                            <span className="block text-[10px] font-normal text-gray-500 mt-0.5">
                                Fija % de margen nuevo
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode("price_percentage")}
                            className={`p-2.5 rounded-xl border text-xs font-semibold text-center transition-all cursor-pointer ${
                                mode === "price_percentage"
                                    ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-500 shadow-sm"
                                    : "border-gray-200 bg-white text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400"
                            }`}
                        >
                            Precio Final (%)
                            <span className="block text-[10px] font-normal text-gray-500 mt-0.5">
                                Mantiene el costo fijo
                            </span>
                        </button>
                    </div>
                </div>

                {/* 2. Selección de Ámbito */}
                <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase mb-2">
                        2. Ámbito de Aplicación
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <button
                            type="button"
                            onClick={() => setScope("all")}
                            className={`p-2.5 rounded-xl border text-xs font-semibold text-center transition-all cursor-pointer ${
                                scope === "all"
                                    ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-500 shadow-sm"
                                    : "border-gray-200 bg-white text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400"
                            }`}
                        >
                            Global
                            <span className="block text-[10px] font-normal text-gray-500 mt-0.5">
                                Todos
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setScope("category")}
                            className={`p-2.5 rounded-xl border text-xs font-semibold text-center transition-all cursor-pointer ${
                                scope === "category"
                                    ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-500 shadow-sm"
                                    : "border-gray-200 bg-white text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400"
                            }`}
                        >
                            Categoría
                            <span className="block text-[10px] font-normal text-gray-500 mt-0.5">
                                Por grupo
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setScope("price_range")}
                            className={`p-2.5 rounded-xl border text-xs font-semibold text-center transition-all cursor-pointer ${
                                scope === "price_range"
                                    ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-500 shadow-sm"
                                    : "border-gray-200 bg-white text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400"
                            }`}
                        >
                            Rango Precio
                            <span className="block text-[10px] font-normal text-gray-500 mt-0.5">
                                Mín / Máx ($)
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setScope("selective")}
                            className={`p-2.5 rounded-xl border text-xs font-semibold text-center transition-all cursor-pointer ${
                                scope === "selective"
                                    ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-500 shadow-sm"
                                    : "border-gray-200 bg-white text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400"
                            }`}
                        >
                            Seleccionados
                            <span className="block text-[10px] font-normal text-gray-500 mt-0.5">
                                {selectedProductIds.length} elegidos
                            </span>
                        </button>
                    </div>
                </div>

                {/* Sub-selector de Categoría */}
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

                {/* Sub-selector Rango de Precio */}
                {scope === "price_range" && (
                    <div className="grid grid-cols-2 gap-3 rounded-xl border border-indigo-100 bg-indigo-50/40 p-3 dark:border-indigo-900/50 dark:bg-indigo-950/20">
                        <div>
                            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                                Precio Mínimo (USD)
                            </label>
                            <div className="relative">
                                <DollarSign className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    placeholder="0.00"
                                    value={minPriceInput}
                                    onChange={(e) => setMinPriceInput(e.target.value)}
                                    className="w-full rounded-xl border border-gray-200 bg-white p-2 pl-8 text-sm font-semibold dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                                Precio Máximo (USD)
                            </label>
                            <div className="relative">
                                <DollarSign className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    placeholder="Sin límite"
                                    value={maxPriceInput}
                                    onChange={(e) => setMaxPriceInput(e.target.value)}
                                    className="w-full rounded-xl border border-gray-200 bg-white p-2 pl-8 text-sm font-semibold dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* Warning selective */}
                {scope === "selective" && selectedProductIds.length === 0 && (
                    <div className="flex items-center gap-2 p-3 text-xs bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 rounded-xl border border-amber-200 dark:border-amber-800">
                        <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                        <span>Marca las casillas de verificación en el inventario para seleccionar productos.</span>
                    </div>
                )}

                {/* 3. Valor del ajuste */}
                {mode === "margin_set" ? (
                    <div className="space-y-2">
                        <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase">
                            3. Nuevo Margen de Ganancia (%)
                        </label>
                        <div className="relative">
                            <Percent className="absolute left-3.5 top-3 h-4 w-4 text-indigo-500" />
                            <input
                                type="number"
                                step="any"
                                min="0"
                                max="1000"
                                required
                                value={marginPercentInput}
                                onChange={(e) => setMarginPercentInput(Math.max(0, parseFloat(e.target.value) || 0))}
                                placeholder="Ej. 30 para 30% (0.30)"
                                className="w-full rounded-xl border border-gray-200 bg-white p-2.5 pl-10 text-sm font-bold outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                            />
                        </div>
                        <p className="text-[11px] text-gray-500">
                            Se guardará como {(marginPercentInput / 100).toFixed(2)} ({marginPercentInput}%) y recalculará el precio final según el costo de cada producto.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase">
                            3. Ajuste Porcentual (%)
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
                    </div>
                )}

                {/* Vista previa */}
                <div className="p-3.5 bg-gray-100 dark:bg-gray-800/60 rounded-xl space-y-1.5 text-xs text-gray-600 dark:text-gray-400">
                    <div className="font-semibold text-gray-900 dark:text-gray-200 flex items-center justify-between">
                        <span>Vista Previa (Ejemplo Base $10.00):</span>
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300">
                            {mode === "margin_set"
                                ? `Margen ${marginPercentInput}%`
                                : `${effectivePercentage > 0 ? `+${percentageValue}` : `-${percentageValue}`}%`}
                        </span>
                    </div>
                    <div className="flex justify-between border-t border-gray-200 dark:border-gray-700 pt-1.5">
                        <span>Costo:</span>
                        <span className="font-bold text-gray-900 dark:text-white">
                            ${sampleCost.toFixed(2)} ➔ ${sampleNewCost.toFixed(2)}
                        </span>
                    </div>
                    <div className="flex justify-between">
                        <span>Precio Final:</span>
                        <span className="font-bold text-indigo-600 dark:text-indigo-400">
                            ${sampleOriginalPrice.toFixed(2)} ➔ ${sampleNewPrice.toFixed(2)}
                        </span>
                    </div>
                </div>

                {/* Botones de acción */}
                <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 justify-end pt-2 border-t border-gray-100 dark:border-gray-800">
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
                        className="flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl bg-indigo-600 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors shadow-lg shadow-indigo-200 dark:shadow-none cursor-pointer"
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
