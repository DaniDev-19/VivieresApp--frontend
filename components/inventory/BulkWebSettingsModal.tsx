"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { Modal } from "@/components/ui/Modal";
import { Category } from "@/types";
import { Globe, Eye, EyeOff, Receipt, AlertCircle, Loader2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

interface BulkWebSettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
    categories?: Category[];
    selectedProductIds?: number[];
    onSuccess: () => void;
}

export function BulkWebSettingsModal({
    isOpen,
    onClose,
    categories = [],
    selectedProductIds = [],
    onSuccess,
}: BulkWebSettingsModalProps) {
    const queryClient = useQueryClient();

    const [scope, setScope] = useState<"all" | "category" | "selective">(
        selectedProductIds.length > 0 ? "selective" : "all"
    );
    const [categoryId, setCategoryId] = useState<number | null>(
        categories.length > 0 ? categories[0].id : null
    );

    // Switches & Values
    const [updateIsPublic, setUpdateIsPublic] = useState<boolean>(true);
    const [isPublicValue, setIsPublicValue] = useState<boolean>(true);

    const [updateApplyIvaWeb, setUpdateApplyIvaWeb] = useState<boolean>(false);
    const [applyIvaWebValue, setApplyIvaWebValue] = useState<boolean>(true);

    const mutation = useMutation({
        mutationFn: async () => {
            const payload = {
                scope,
                category_id: scope === "category" ? categoryId : null,
                product_ids: scope === "selective" ? selectedProductIds : null,
                update_is_public: updateIsPublic,
                is_public_value: isPublicValue,
                update_apply_iva_web: updateApplyIvaWeb,
                apply_iva_web_value: applyIvaWebValue,
            };
            const { data } = await api.post("/products/bulk-web-settings", payload);
            return data;
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ["products"] });
            toast.success("Configuración Web actualizada", {
                description: data.message || `Se actualizaron ${data.updated_count} productos.`,
            });
            onSuccess();
            onClose();
        },
        onError: (err: any) => {
            toast.error("Error al actualizar configuración", {
                description: err.response?.data?.detail || "Inténtalo de nuevo",
            });
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!updateIsPublic && !updateApplyIvaWeb) {
            toast.error("Selecciona al menos una opción para modificar (Vista Web o IVA Web)");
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

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Ajuste Masivo de Vista Web e IVA Web">
            <form onSubmit={handleSubmit} className="space-y-5">
                {/* Cabecera informativa */}
                <div className="flex items-center gap-3 p-3.5 bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-xl">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-md">
                        <Globe className="h-5 w-5" />
                    </div>
                    <div className="text-xs">
                        <h4 className="font-bold text-blue-900 dark:text-blue-200 text-sm">
                            Gestión Global de Visibilidad e IVA Web
                        </h4>
                        <p className="text-blue-700 dark:text-blue-300">
                            Activa o desactiva de forma masiva si los productos son visibles en el catálogo web y si aplican IVA en pedidos web.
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
                                    ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 dark:border-blue-500 shadow-sm"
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
                                    ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 dark:border-blue-500 shadow-sm"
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
                                    ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 dark:border-blue-500 shadow-sm"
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

                {/* Warning si scope es selective sin elementos */}
                {scope === "selective" && selectedProductIds.length === 0 && (
                    <div className="flex items-center gap-2 p-3 text-xs bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 rounded-xl border border-amber-200 dark:border-amber-800">
                        <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                        <span>Marca las casillas de verificación en la tabla del inventario para seleccionar los productos deseados.</span>
                    </div>
                )}

                {/* 2. Opciones de Modificación */}
                <div className="space-y-4 pt-1">
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase">
                        2. Configuración a Aplicar
                    </label>

                    {/* Bloque 1: Vista Web (is_public) */}
                    <div className={`p-3.5 rounded-xl border transition-all ${
                        updateIsPublic
                            ? "border-blue-300 bg-blue-50/50 dark:bg-blue-950/20 dark:border-blue-800"
                            : "border-gray-200 bg-gray-50/50 dark:border-gray-800 dark:bg-gray-900/40 opacity-75"
                    }`}>
                        <div className="flex items-center justify-between mb-2.5">
                            <label className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={updateIsPublic}
                                    onChange={(e) => setUpdateIsPublic(e.target.checked)}
                                    className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                                />
                                <Globe className="h-4 w-4 text-blue-600" />
                                Modificar Vista Web (Visibilidad Pública)
                            </label>
                        </div>

                        {updateIsPublic && (
                            <div className="grid grid-cols-2 gap-2.5 pt-1">
                                <button
                                    type="button"
                                    onClick={() => setIsPublicValue(true)}
                                    className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                                        isPublicValue
                                            ? "bg-green-100 text-green-800 border-green-300 dark:bg-green-900/40 dark:text-green-300 dark:border-green-700 shadow-xs"
                                            : "bg-white text-gray-600 border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700 hover:bg-gray-50"
                                    }`}
                                >
                                    <Eye className="h-4 w-4 text-green-600 dark:text-green-400" />
                                    Público (Activo en Web)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIsPublicValue(false)}
                                    className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                                        !isPublicValue
                                            ? "bg-gray-200 text-gray-800 border-gray-400 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-600 shadow-xs"
                                            : "bg-white text-gray-600 border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700 hover:bg-gray-50"
                                    }`}
                                >
                                    <EyeOff className="h-4 w-4 text-gray-500" />
                                    Privado (Oculto en Web)
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Bloque 2: IVA Web (apply_iva_web) */}
                    <div className={`p-3.5 rounded-xl border transition-all ${
                        updateApplyIvaWeb
                            ? "border-indigo-300 bg-indigo-50/50 dark:bg-indigo-950/20 dark:border-indigo-800"
                            : "border-gray-200 bg-gray-50/50 dark:border-gray-800 dark:bg-gray-900/40 opacity-75"
                    }`}>
                        <div className="flex items-center justify-between mb-2.5">
                            <label className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={updateApplyIvaWeb}
                                    onChange={(e) => setUpdateApplyIvaWeb(e.target.checked)}
                                    className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                />
                                <Receipt className="h-4 w-4 text-indigo-600" />
                                Modificar IVA Web (Impuesto en Pedidos Web)
                            </label>
                        </div>

                        {updateApplyIvaWeb && (
                            <div className="grid grid-cols-2 gap-2.5 pt-1">
                                <button
                                    type="button"
                                    onClick={() => setApplyIvaWebValue(true)}
                                    className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                                        applyIvaWebValue
                                            ? "bg-indigo-100 text-indigo-800 border-indigo-300 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-700 shadow-xs"
                                            : "bg-white text-gray-600 border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700 hover:bg-gray-50"
                                    }`}
                                >
                                    🟢 Aplica IVA Web
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setApplyIvaWebValue(false)}
                                    className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                                        !applyIvaWebValue
                                            ? "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-700 shadow-xs"
                                            : "bg-white text-gray-600 border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700 hover:bg-gray-50"
                                    }`}
                                >
                                    🟡 Exento IVA Web
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Botones de Acción */}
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
                        disabled={mutation.isPending || (!updateIsPublic && !updateApplyIvaWeb) || (scope === "selective" && selectedProductIds.length === 0)}
                        className="flex items-center gap-2 py-2.5 px-5 rounded-xl bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-lg shadow-blue-200 dark:shadow-none cursor-pointer"
                    >
                        {mutation.isPending ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Guardando cambios...
                            </>
                        ) : (
                            <>
                                <CheckCircle2 className="h-4 w-4" />
                                Aplicar Configuración Web
                            </>
                        )}
                    </button>
                </div>
            </form>
        </Modal>
    );
}
