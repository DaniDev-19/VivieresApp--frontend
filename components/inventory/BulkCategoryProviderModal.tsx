"use client";

import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { Modal } from "@/components/ui/Modal";
import { Category, Provider } from "@/types";
import { Tags, Truck, AlertCircle, Loader2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

interface BulkCategoryProviderModalProps {
    isOpen: boolean;
    onClose: () => void;
    categories?: Category[];
    providers?: Provider[];
    selectedProductIds?: number[];
    onSuccess: () => void;
}

export function BulkCategoryProviderModal({
    isOpen,
    onClose,
    categories = [],
    providers = [],
    selectedProductIds = [],
    onSuccess,
}: BulkCategoryProviderModalProps) {
    const queryClient = useQueryClient();

    const [scope, setScope] = useState<"all" | "category" | "selective">(
        selectedProductIds.length > 0 ? "selective" : "all"
    );
    const [filterCategoryId, setFilterCategoryId] = useState<number | null>(
        categories.length > 0 ? categories[0].id : null
    );
    const [updateCategory, setUpdateCategory] = useState(true);
    const [newCategoryId, setNewCategoryId] = useState<number | null>(null);
    const [updateProvider, setUpdateProvider] = useState(false);
    const [newProviderId, setNewProviderId] = useState<number | null>(null);

    useEffect(() => {
        if (isOpen) {
            setScope(selectedProductIds.length > 0 ? "selective" : "all");
        }
    }, [isOpen, selectedProductIds.length]);

    const mutation = useMutation({
        mutationFn: async () => {
            const payload = {
                scope,
                filter_category_id: scope === "category" ? filterCategoryId : null,
                product_ids: scope === "selective" ? selectedProductIds : null,
                update_category: updateCategory,
                category_id: updateCategory ? newCategoryId : null,
                update_provider: updateProvider,
                provider_id: updateProvider ? newProviderId : null,
            };
            const { data } = await api.post("/products/bulk-category-provider", payload);
            return data;
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ["products"] });
            toast.success("Actualización por lote completada", {
                description: data.message || `Se actualizaron ${data.updated_count} producto(s).`,
            });
            onSuccess();
            onClose();
        },
        onError: (err: any) => {
            toast.error("Error al actualizar por lote", {
                description: err.response?.data?.detail || "Inténtalo de nuevo",
            });
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!updateCategory && !updateProvider) {
            toast.error("Marca al menos Categoría o Proveedor para actualizar");
            return;
        }
        if (scope === "category" && !filterCategoryId) {
            toast.error("Selecciona la categoría origen");
            return;
        }
        if (scope === "selective" && selectedProductIds.length === 0) {
            toast.error("No hay productos seleccionados");
            return;
        }
        mutation.mutate();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Asignar Categoría / Proveedor por Lote">
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase mb-2">
                        1. Ámbito de Aplicación
                    </label>
                    <div className="grid grid-cols-3 gap-2">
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
                        <button
                            type="button"
                            onClick={() => setScope("category")}
                            className={`p-2.5 rounded-xl border text-xs font-semibold text-center transition-all cursor-pointer ${
                                scope === "category"
                                    ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-500 shadow-sm"
                                    : "border-gray-200 bg-white text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400"
                            }`}
                        >
                            Por Categoría
                            <span className="block text-[10px] font-normal text-gray-500 mt-0.5">
                                Grupo actual
                            </span>
                        </button>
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
                    </div>
                </div>

                {scope === "category" && (
                    <div>
                        <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                            Categoría de origen:
                        </label>
                        <Select
                            value={filterCategoryId ? filterCategoryId.toString() : ""}
                            onValueChange={(v) => setFilterCategoryId(Number(v))}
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

                {scope === "selective" && selectedProductIds.length === 0 && (
                    <div className="flex items-center gap-2 p-3 text-xs bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 rounded-xl border border-amber-200 dark:border-amber-800">
                        <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                        <span>Marca productos en la tabla o usa &quot;Seleccionar lote (máx. 50)&quot;.</span>
                    </div>
                )}

                <div className="space-y-3 rounded-xl border border-gray-200 bg-gray-50/60 p-3.5 dark:border-gray-800 dark:bg-gray-800/30">
                    <label className="flex items-center gap-2 text-xs font-bold text-gray-700 dark:text-gray-200 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={updateCategory}
                            onChange={(e) => setUpdateCategory(e.target.checked)}
                            className="h-4 w-4 rounded text-indigo-600"
                        />
                        <Tags className="h-4 w-4 text-indigo-600" />
                        Asignar Nueva Categoría
                    </label>
                    {updateCategory && (
                        <Select
                            value={newCategoryId != null ? newCategoryId.toString() : "none"}
                            onValueChange={(v) => setNewCategoryId(v === "none" ? null : Number(v))}
                        >
                            <SelectTrigger className="w-full rounded-xl border border-gray-200 bg-white py-2.5 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white">
                                <SelectValue placeholder="Sin categoría" />
                            </SelectTrigger>
                            <SelectContent position="popper">
                                <SelectItem value="none">Sin categoría</SelectItem>
                                {categories.map((cat) => (
                                    <SelectItem key={cat.id} value={cat.id.toString()}>
                                        {cat.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    )}

                    <label className="flex items-center gap-2 pt-2 text-xs font-bold text-gray-700 dark:text-gray-200 cursor-pointer border-t border-gray-200 dark:border-gray-700">
                        <input
                            type="checkbox"
                            checked={updateProvider}
                            onChange={(e) => setUpdateProvider(e.target.checked)}
                            className="h-4 w-4 rounded text-indigo-600"
                        />
                        <Truck className="h-4 w-4 text-indigo-600" />
                        Asignar Nuevo Proveedor
                    </label>
                    {updateProvider && (
                        <Select
                            value={newProviderId != null ? newProviderId.toString() : "none"}
                            onValueChange={(v) => setNewProviderId(v === "none" ? null : Number(v))}
                        >
                            <SelectTrigger className="w-full rounded-xl border border-gray-200 bg-white py-2.5 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white">
                                <SelectValue placeholder="Sin proveedor" />
                            </SelectTrigger>
                            <SelectContent position="popper">
                                <SelectItem value="none">Sin proveedor</SelectItem>
                                {providers.map((prov) => (
                                    <SelectItem key={prov.id} value={prov.id.toString()}>
                                        {prov.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    )}
                </div>

                <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 justify-end pt-2 border-t border-gray-100 dark:border-gray-800">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={mutation.isPending}
                        className="py-2.5 px-4 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
                    >
                        Cancelar
                    </button>
                    <button
                        type="submit"
                        disabled={mutation.isPending || (scope === "selective" && selectedProductIds.length === 0)}
                        className="flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl bg-indigo-600 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                    >
                        {mutation.isPending ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Aplicando...
                            </>
                        ) : (
                            <>
                                <CheckCircle2 className="h-4 w-4" />
                                Aplicar al Lote
                            </>
                        )}
                    </button>
                </div>
            </form>
        </Modal>
    );
}
