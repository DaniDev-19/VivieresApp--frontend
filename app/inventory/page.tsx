"use client";

import Link from "next/link";
import {
    Plus,
    Search,
    Trash2,
    Edit,
    Eye,
    Package,
    AlertTriangle,
    Tags,
    Filter,
    FileSpreadsheet,
    Activity,
    Sliders,
    Percent,
    Globe
} from "lucide-react";
import { getImageUrl } from "@/lib/utils";

import { Modal } from "@/components/ui/Modal";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { ProductForm } from "@/components/inventory/ProductForm";
import { ProductDetailModal } from "@/components/inventory/ProductDetailModal";
import { CategoryManager } from "@/components/inventory/CategoryManager";
import { ImportProductsModal } from "@/app/inventory/components/ImportProductsModal";
import { BulkPriceUpdateModal } from "@/components/inventory/BulkPriceUpdateModal";
import { BulkWebSettingsModal } from "@/components/inventory/BulkWebSettingsModal";
import { BulkCategoryProviderModal } from "@/components/inventory/BulkCategoryProviderModal";
import { CategoryFilterSelect } from "@/components/ui/CategoryFilterSelect";
import {
    Select,
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectItem,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Product, Category } from "@/types";
import { Provider } from "@/types";
import { Pagination } from "@/components/ui/pagination";
import { useDebounce } from "@/hooks/useDebounce";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";

export default function InventoryPage() {
    const queryClient = useQueryClient();
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);

    // Adjust stock states
    const [isAdjustStockOpen, setIsAdjustStockOpen] = useState(false);
    const [productToAdjust, setProductToAdjust] = useState<Product | null>(null);
    const [adjustmentQuantity, setAdjustmentQuantity] = useState<number>(0);
    const [adjustmentNotes, setAdjustmentNotes] = useState<string>("");
    const [isAdjusting, setIsAdjusting] = useState(false);
    const [adjustmentDirection, setAdjustmentDirection] = useState<"in" | "out">("in");
    const limit = 10;

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState<Product | undefined>(undefined);
    const [detailProduct, setDetailProduct] = useState<Product | null>(null);
    const [productToDelete, setProductToDelete] = useState<number | null>(null);
    const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
    const [selectedProvider, setSelectedProvider] = useState<number | null>(null);
    const [minPrice, setMinPrice] = useState<string>("");
    const [maxPrice, setMaxPrice] = useState<string>("");
    const [isCategoryManagerOpen, setIsCategoryManagerOpen] = useState(false);
    const [isBulkPriceModalOpen, setIsBulkPriceModalOpen] = useState(false);
    const [isBulkWebModalOpen, setIsBulkWebModalOpen] = useState(false);
    const [isBulkCatProvModalOpen, setIsBulkCatProvModalOpen] = useState(false);
    const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);
    const [selectedProductIds, setSelectedProductIds] = useState<number[]>([]);
    const [isSelectingBatch, setIsSelectingBatch] = useState(false);

    const togglePublicMutation = useMutation({
        mutationFn: async ({ id, is_public }: { id: number; is_public: boolean }) => {
            await api.put(`/products/${id}`, { is_public });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["products"] });
            toast.success("Visibilidad web actualizada");
        },
        onError: () => {
            toast.error("Error al actualizar visibilidad");
        },
    });

    const toggleIvaWebMutation = useMutation({
        mutationFn: async ({ id, apply_iva_web }: { id: number; apply_iva_web: boolean }) => {
            await api.put(`/products/${id}`, { apply_iva_web });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["products"] });
            toast.success("Estado IVA Web actualizado");
        },
        onError: () => {
            toast.error("Error al actualizar IVA Web");
        },
    });

    const bulkDeleteMutation = useMutation({
        mutationFn: async (product_ids: number[]) => {
            const { data } = await api.post("/products/bulk-delete", { product_ids });
            return data as {
                deleted_count: number;
                skipped_count: number;
                skipped_names: string[];
                message: string;
            };
        },
        onSuccess: (res) => {
            queryClient.invalidateQueries({ queryKey: ["products"] });
            setSelectedProductIds([]);
            setIsBulkDeleteModalOpen(false);
            if (res.skipped_count > 0 && res.deleted_count === 0) {
                toast.warning(res.message);
            } else if (res.skipped_count > 0) {
                toast.info(res.message);
            } else {
                toast.success(res.message);
            }
        },
        onError: (err: any) => {
            toast.error(err?.response?.data?.detail || "Error al eliminar productos seleccionados");
        },
    });

    const toggleSelectAll = () => {
        if (!products) return;
        const pageIds = products.map((p) => p.id!).filter(Boolean);
        const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedProductIds.includes(id));
        if (allPageSelected) {
            setSelectedProductIds([]);
        } else {
            setSelectedProductIds(pageIds);
        }
    };

    const handleSelectBatch50 = async () => {
        try {
            setIsSelectingBatch(true);
            const params = {
                search: debouncedSearch.trim() || undefined,
                category_id: selectedCategory ?? undefined,
                provider_id: selectedProvider ?? undefined,
                min_price: debouncedMinPrice !== "" ? parseFloat(debouncedMinPrice) : undefined,
                max_price: debouncedMaxPrice !== "" ? parseFloat(debouncedMaxPrice) : undefined,
                skip: (page - 1) * limit,
                limit: 50,
            };
            const res = await api.get("/products", { params });
            const ids = (res.data as Product[]).map((p) => p.id!).filter(Boolean);
            setSelectedProductIds(ids);
            toast.success(`Se seleccionaron ${ids.length} producto(s) (máx. 50)`);
        } catch {
            toast.error("No se pudo seleccionar el lote de 50 productos");
        } finally {
            setIsSelectingBatch(false);
        }
    };

    const toggleSelectProduct = (id: number) => {
        setSelectedProductIds((prev) =>
            prev.includes(id) ? prev.filter((pId) => pId !== id) : [...prev, id]
        );
    };

    const { data: categories } = useQuery<Category[]>({
        queryKey: ["categories"],
        queryFn: async () => {
            const { data } = await api.get("/categories");
            return data;
        },
    });

    const { data: providers } = useQuery<Provider[]>({
        queryKey: ["providers"],
        queryFn: async () => {
            const { data } = await api.get("/providers/");
            return data;
        },
    });


    const debouncedSearch = useDebounce(search, 350);
    const debouncedMinPrice = useDebounce(minPrice, 350);
    const debouncedMaxPrice = useDebounce(maxPrice, 350);


    const { data: productsData, isLoading, isPlaceholderData } = useQuery<{ items: Product[]; total: number }>({
        queryKey: ["products", page, debouncedSearch, selectedCategory, selectedProvider, debouncedMinPrice, debouncedMaxPrice],
        queryFn: async () => {
            const params = {
                search: debouncedSearch.trim() || undefined,
                category_id: selectedCategory ?? undefined,
                provider_id: selectedProvider ?? undefined,
                min_price: debouncedMinPrice !== "" ? parseFloat(debouncedMinPrice) : undefined,
                max_price: debouncedMaxPrice !== "" ? parseFloat(debouncedMaxPrice) : undefined,
                skip: (page - 1) * limit,
                limit
            };
            const res = await api.get("/products", { params });
            const total = Number(res.headers["x-total-count"] ?? res.data?.length ?? 0);
            return { items: res.data, total };
        },
        placeholderData: (previousData) => previousData,
        staleTime: 1000 * 60 * 2,
    });

    const products = productsData?.items;
    const totalPages = Math.max(1, Math.ceil((productsData?.total ?? 0) / limit));

    const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearch(e.target.value);
        setPage(1);
    };

    const handleCategoryFilter = (categoryId: number | null) => {
        setSelectedCategory(categoryId);
        setPage(1);
    };

    // Delete Mutation
    const deleteMutation = useMutation({
        mutationFn: async (id: number) => {
            await api.delete(`/products/${id}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["products"] });
            setIsDeleteModalOpen(false);
            setProductToDelete(null);
            toast.success("Producto eliminado correctamente");
        },
        onError: (error: any) => {
            console.error("Error deleting product:", error);
            toast.error("Error al eliminar el producto");
        }
    });

    const handleDeleteClick = (id: number) => {
        setProductToDelete(id);
        setIsDeleteModalOpen(true);
    };

    const confirmDelete = () => {
        if (productToDelete) {
            deleteMutation.mutate(productToDelete);
        }
    };

    const handleCreate = () => {
        setSelectedProduct(undefined);
        setIsModalOpen(true);
    };

    const handleAdjustStockClick = (product: Product) => {
        setProductToAdjust(product);
        setAdjustmentQuantity(0);
        setAdjustmentNotes("");
        setAdjustmentDirection("in");
        setIsAdjustStockOpen(true);
    };

    const handleAdjustStockConfirm = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!productToAdjust || adjustmentQuantity <= 0) {
            toast.error("Por favor ingresa una cantidad válida mayor a 0");
            return;
        }

        setIsAdjusting(true);
        try {
            const finalQty = adjustmentDirection === "in" ? adjustmentQuantity : -adjustmentQuantity;
            await api.post("/inventory/adjust", {
                product_id: productToAdjust.id,
                quantity_change: finalQty,
                notes: adjustmentNotes || undefined
            });
            toast.success("Ajuste de inventario realizado correctamente");
            queryClient.invalidateQueries({ queryKey: ["products"] });
            setIsAdjustStockOpen(false);
        } catch (error: any) {
            console.error("Error adjusting stock:", error);
            toast.error(error.response?.data?.detail || "Error al ajustar el inventario");
        } finally {
            setIsAdjusting(false);
        }
    };

    const handleEdit = (product: Product) => {
        setSelectedProduct(product);
        setIsModalOpen(true);
    };

    const handleViewDetail = (product: Product) => {
        setDetailProduct(product);
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <Package className="h-6 w-6 text-indigo-600" />
                        Inventario
                    </h2>
                    <p className="text-gray-500 dark:text-gray-400">
                        Gestiona tus productos y existencias
                    </p>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-end">
                    <button
                        onClick={() => setIsBulkPriceModalOpen(true)}
                        title="Ajustar costos, precios y margen masivamente"
                        className="flex cursor-pointer items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 sm:px-4 sm:py-2.5 sm:text-sm sm:font-medium dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
                    >
                        <Percent className="mr-1.5 h-3.5 w-3.5 shrink-0 sm:mr-2 sm:h-4 sm:w-4" />
                        <span className="truncate">Precios / Margen {selectedProductIds.length > 0 && `(${selectedProductIds.length})`}</span>
                    </button>
                    <button
                        onClick={() => setIsBulkWebModalOpen(true)}
                        title="Ajustar visibilidad web e IVA web masivamente"
                        className="flex cursor-pointer items-center justify-center rounded-xl border border-blue-200 bg-blue-50 px-2.5 py-2 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100 sm:px-4 sm:py-2.5 sm:text-sm sm:font-medium dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-900/60"
                    >
                        <Globe className="mr-1.5 h-3.5 w-3.5 shrink-0 sm:mr-2 sm:h-4 sm:w-4" />
                        <span className="truncate">Config. Web {selectedProductIds.length > 0 && `(${selectedProductIds.length})`}</span>
                    </button>
                    <button
                        onClick={() => setIsBulkCatProvModalOpen(true)}
                        title="Asignar categoría o proveedor por lote"
                        className="flex cursor-pointer items-center justify-center rounded-xl border border-purple-200 bg-purple-50 px-2.5 py-2 text-xs font-semibold text-purple-700 transition-colors hover:bg-purple-100 sm:px-4 sm:py-2.5 sm:text-sm sm:font-medium dark:border-purple-800 dark:bg-purple-950/40 dark:text-purple-300 dark:hover:bg-purple-900/60"
                    >
                        <Tags className="mr-1.5 h-3.5 w-3.5 shrink-0 sm:mr-2 sm:h-4 sm:w-4" />
                        <span className="truncate">Cat. / Prov. {selectedProductIds.length > 0 && `(${selectedProductIds.length})`}</span>
                    </button>
                    {selectedProductIds.length > 0 && (
                        <button
                            onClick={() => setIsBulkDeleteModalOpen(true)}
                            title="Eliminar productos seleccionados (omite productos con ventas/compras)"
                            className="col-span-2 sm:col-span-1 flex cursor-pointer items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 sm:px-4 sm:py-2.5 sm:text-sm sm:font-medium dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-900/60"
                        >
                            <Trash2 className="mr-1.5 h-3.5 w-3.5 shrink-0 sm:mr-2 sm:h-4 sm:w-4" />
                            Eliminar ({selectedProductIds.length})
                        </button>
                    )}
                    <Link
                        href="/inventory/movements"
                        title="Ver historial de movimientos y Kardex"
                        className="flex cursor-pointer items-center justify-center rounded-xl border border-gray-200 bg-white px-2.5 py-2 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50 sm:px-4 sm:py-2.5 sm:text-sm sm:font-medium dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
                    >
                        <Activity className="mr-1.5 h-3.5 w-3.5 shrink-0 text-indigo-600 sm:mr-2 sm:h-4 sm:w-4" />
                        <span className="truncate">Kardex</span>
                    </Link>
                    <button
                        onClick={() => setIsCategoryManagerOpen(true)}
                        title="Gestionar categorías"
                        className="flex cursor-pointer items-center justify-center rounded-xl border border-gray-200 bg-white px-2.5 py-2 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50 sm:px-4 sm:py-2.5 sm:text-sm sm:font-medium dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
                    >
                        <Tags className="mr-1.5 h-3.5 w-3.5 shrink-0 sm:mr-2 sm:h-4 sm:w-4" />
                        <span className="truncate">Categorías</span>
                    </button>
                    <button
                        onClick={() => setIsImportModalOpen(true)}
                        title="Importar masivamente desde Excel"
                        className="flex cursor-pointer items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 sm:px-4 sm:py-2.5 sm:text-sm sm:font-medium dark:border-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300 dark:hover:bg-indigo-900/50"
                    >
                        <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5 shrink-0 sm:mr-2 sm:h-4 sm:w-4" />
                        <span className="truncate">Importar Excel</span>
                    </button>
                    <button
                        onClick={handleCreate}
                        title="Crear nuevo producto"
                        className="col-span-2 sm:col-span-1 flex cursor-pointer items-center justify-center rounded-xl bg-indigo-600 px-3 py-2.5 text-xs font-bold text-white transition-colors hover:bg-indigo-700 shadow-lg shadow-indigo-200 sm:px-4 sm:text-sm sm:font-medium dark:shadow-none"
                    >
                        <Plus className="mr-1.5 h-4 w-4 shrink-0 sm:mr-2" />
                        Nuevo Producto
                    </button>
                </div>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1 flex items-center gap-2.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 shadow-sm dark:border-gray-800 dark:bg-gray-900 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/15 transition-all duration-200">
                    <Search className="h-4.5 w-4.5 shrink-0 text-indigo-500 dark:text-indigo-400" />
                    <input
                        type="text"
                        placeholder="Buscar por nombre o código de barras..."
                        value={search}
                        onChange={handleSearch}
                        className="min-w-0 flex-1 bg-transparent text-sm font-medium outline-none placeholder:text-gray-400 dark:text-white sm:text-base"
                    />
                    {search && (
                        <button
                            type="button"
                            title="Limpiar campo"
                            className="rounded cursor-pointer text-red-500 hover:text-red-600 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors p-0.5"
                            onClick={() => { setSearch(""); setPage(1); }}
                        >
                            <Trash2 className="h-4 w-4 shrink-0" />
                        </button>
                    )}
                </div>
                {providers && providers.length > 0 && (
                    <div className="w-full sm:w-44 md:w-48 shrink-0 py-2">
                        <Select
                            value={selectedProvider?.toString()}
                            onValueChange={(value) => {
                                setSelectedProvider(value === "all" ? null : Number(value));
                                setPage(1);
                            }}
                        >
                            <SelectTrigger className="cursor-pointer w-full rounded-xl border border-gray-200 bg-white py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 dark:border-gray-800 dark:bg-gray-900 dark:text-white">
                                <Filter className="h-4.5 w-4.5 shrink-0 text-indigo-500 dark:text-indigo-400" />
                                <SelectValue placeholder="Todos los proveedores" />
                            </SelectTrigger>
                            <SelectContent align="end" position="popper">
                                <SelectItem value="all" className="cursor-pointer">Todos los proveedores</SelectItem>
                                {providers.map((provider) => (
                                    <SelectItem className="cursor-pointer" key={provider.id} value={provider.id.toString()}>
                                        {provider.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                )}
                {categories && categories.length > 0 && (
                    <CategoryFilterSelect
                        categories={categories}
                        value={selectedCategory}
                        onChange={handleCategoryFilter}
                        compact
                        className="w-full sm:w-44 md:w-48 shrink-0"
                    />
                )}
            </div>

            {/* Filtro por Rango de Precios (Mobile-first) */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
                <div className="relative sm:w-40">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">Mín $</span>
                    <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        value={minPrice}
                        onChange={(e) => { setMinPrice(e.target.value); setPage(1); }}
                        className="w-full rounded-xl border border-gray-200 bg-white py-2 pl-12 pr-3 text-sm font-medium outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    />
                </div>
                <div className="relative sm:w-40">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">Máx $</span>
                    <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="Sin límite"
                        value={maxPrice}
                        onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }}
                        className="w-full rounded-xl border border-gray-200 bg-white py-2 pl-13 pr-3 text-sm font-medium outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    />
                </div>
                {(minPrice || maxPrice) && (
                    <button
                        type="button"
                        onClick={() => { setMinPrice(""); setMaxPrice(""); setPage(1); }}
                        className="col-span-2 sm:col-span-1 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 dark:border-gray-800 dark:bg-gray-800 dark:text-gray-300 cursor-pointer"
                    >
                        Limpiar rango
                    </button>
                )}
                <button
                    type="button"
                    onClick={handleSelectBatch50}
                    disabled={isSelectingBatch}
                    className={`${selectedProductIds.length > 0 ? "col-span-1" : "col-span-2"} sm:col-span-1 whitespace-nowrap rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300 disabled:opacity-50 cursor-pointer`}
                >
                    {isSelectingBatch ? "Seleccionando..." : "Seleccionar lote (máx. 50)"}
                </button>
                {selectedProductIds.length > 0 && (
                    <button
                        type="button"
                        onClick={() => setSelectedProductIds([])}
                        className="col-span-1 whitespace-nowrap rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 cursor-pointer"
                    >
                        Limpiar ({selectedProductIds.length})
                    </button>
                )}
            </div>


            {/* Mobile Cards (< md) */}
            <div className="space-y-3 md:hidden">
                {isLoading ? (
                    <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500 dark:border-gray-800 dark:bg-gray-900">
                        Cargando inventario...
                    </div>
                ) : products?.length === 0 ? (
                    <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500 dark:border-gray-800 dark:bg-gray-900">
                        No hay productos encontrados.
                    </div>
                ) : (
                    products?.map((product) => (
                        <div
                            key={product.id}
                            className={`rounded-2xl border p-3.5 shadow-xs transition-colors ${selectedProductIds.includes(product.id!)
                                    ? "border-indigo-300 bg-indigo-50/40 dark:border-indigo-800 dark:bg-indigo-950/20"
                                    : "border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
                                }`}
                        >
                            <div className="flex items-start gap-3">
                                <input
                                    type="checkbox"
                                    checked={selectedProductIds.includes(product.id!)}
                                    onChange={() => toggleSelectProduct(product.id!)}
                                    className="mt-1 h-4 w-4 shrink-0 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                />
                                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-gray-100 dark:border-gray-700 dark:bg-gray-800">
                                    {product.image_url ? (
                                        <img src={getImageUrl(product.image_url)!} alt={product.name} className="h-full w-full object-cover" />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center text-gray-400">
                                            <Package className="h-5 w-5" />
                                        </div>
                                    )}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <h3 className="text-sm font-bold leading-snug text-gray-900 dark:text-white wrap-break-words">
                                        {product.name}
                                    </h3>
                                    <p className="mt-0.5 text-xs text-gray-400">{product.barcode}</p>
                                    {providers?.find(p => p.id === product.provider_id)?.name && (
                                        <p className="text-[11px] text-gray-400">{providers?.find(p => p.id === product.provider_id)?.name}</p>
                                    )}
                                </div>
                            </div>

                            <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-gray-50 p-2.5 text-xs dark:bg-gray-800/60">
                                <div>
                                    <span className="block text-[10px] font-medium text-gray-400 uppercase">Precio</span>
                                    <span className="font-bold text-gray-900 dark:text-white">${product.price_usd?.toFixed(2)}</span>
                                    {product.offer_price_usd !== null && product.offer_price_usd !== undefined && (
                                        <span className="block text-[10px] font-medium text-orange-500">Of: ${product.offer_price_usd.toFixed(2)}</span>
                                    )}
                                </div>
                                <div>
                                    <span className="block text-[10px] font-medium text-gray-400 uppercase">Costo</span>
                                    <span className="font-semibold text-gray-600 dark:text-gray-300">${product.cost_price?.toFixed(2)}</span>
                                </div>
                                <div>
                                    <span className="block text-[10px] font-medium text-gray-400 uppercase">Stock</span>
                                    <span className={`inline-flex items-center gap-1 font-bold ${product.stock_quantity <= product.min_stock_level ? "text-red-600" : "text-gray-900 dark:text-white"}`}>
                                        {product.stock_quantity}
                                        {product.stock_quantity <= product.min_stock_level && (
                                            <AlertTriangle className="h-3.5 w-3.5 text-red-500" />
                                        )}
                                    </span>
                                </div>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => togglePublicMutation.mutate({ id: product.id!, is_public: !product.is_public })}
                                        className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold ${product.is_public
                                            ? "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300"
                                            : "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400"
                                            }`}
                                    >
                                        {product.is_public ? "Público" : "Privado"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => toggleIvaWebMutation.mutate({ id: product.id!, apply_iva_web: !(product.apply_iva_web ?? true) })}
                                        className={`cursor-pointer rounded-full px-2 py-1 text-[11px] font-medium ${product.apply_iva_web ?? true
                                            ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300"
                                            : "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
                                            }`}
                                    >
                                        {product.apply_iva_web ?? true ? "IVA Web" : "Exento"}
                                    </button>
                                </div>

                                <div className="flex items-center gap-1">
                                    <button onClick={() => handleViewDetail(product)} className="cursor-pointer rounded-lg p-2 text-gray-500 hover:bg-blue-50 hover:text-blue-600 dark:text-gray-400" title="Ver detalle">
                                        <Eye className="h-4 w-4" />
                                    </button>
                                    <button onClick={() => handleAdjustStockClick(product)} className="cursor-pointer rounded-lg p-2 text-gray-500 hover:bg-amber-50 hover:text-amber-600 dark:text-gray-400" title="Ajustar Stock">
                                        <Sliders className="h-4 w-4" />
                                    </button>
                                    <button onClick={() => handleEdit(product)} className="cursor-pointer rounded-lg p-2 text-gray-500 hover:bg-indigo-50 hover:text-indigo-600 dark:text-gray-400" title="Editar">
                                        <Edit className="h-4 w-4" />
                                    </button>
                                    <button onClick={() => handleDeleteClick(product.id!)} className="cursor-pointer rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600 dark:text-gray-400" title="Eliminar">
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Desktop Table (>= md) */}
            <div className="hidden md:block overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-gray-500 dark:text-gray-400">
                        <thead className="bg-gray-50 text-xs uppercase text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                            <tr>
                                <th className="w-10 px-4 py-4 text-center font-semibold">
                                    <input
                                        type="checkbox"
                                        checked={Boolean(products && products.length > 0 && selectedProductIds.length === products.length)}
                                        onChange={toggleSelectAll}
                                        className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                        title="Seleccionar todos en esta página"
                                    />
                                </th>
                                <th className="px-6 py-4 font-semibold">Producto</th>
                                <th className="px-6 py-4 font-semibold">Costo / Precio</th>
                                <th className="px-6 py-4 font-semibold">Existencia</th>
                                <th className="px-6 py-4 font-semibold">Estado</th>
                                <th className="px-6 py-4 font-semibold text-right">Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                <tr><td colSpan={6} className="p-8 text-center">Cargando inventario...</td></tr>
                            ) : products?.length === 0 ? (
                                <tr><td colSpan={6} className="p-8 text-center text-gray-500">No hay productos encontrados.</td></tr>
                            ) : (
                                products?.map((product) => (
                                    <tr
                                        key={product.id}
                                        title={product.name}
                                        className={`border-b border-gray-100 transition-colors hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50 ${selectedProductIds.includes(product.id!) ? "bg-indigo-50/50 dark:bg-indigo-950/20" : ""}`}
                                    >
                                        <td className="px-4 py-4 text-center">
                                            <input
                                                type="checkbox"
                                                checked={selectedProductIds.includes(product.id!)}
                                                onChange={() => toggleSelectProduct(product.id!)}
                                                className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                            />
                                        </td>
                                        <td className="px-6 py-4 font-medium text-gray-900 dark:text-white">
                                            <div className="flex items-center gap-3">
                                                <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                                                    {product.image_url ? (
                                                        <img src={getImageUrl(product.image_url)!} alt={product.name} className="h-full w-full object-cover" />
                                                    ) : (
                                                        <div className="flex h-full w-full items-center justify-center text-gray-400">
                                                            <Package className="h-5 w-5" />
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="wrap-break-words max-w-50">{product.name}</span>
                                                    <span className="text-xs text-gray-400">{product.barcode}</span>
                                                    {providers?.find(p => p.id === product.provider_id)?.name && (
                                                        <span className="text-xs text-gray-400">{providers?.find(p => p.id === product.provider_id)?.name}</span>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col">
                                                <span className="font-semibold text-gray-900 dark:text-white">
                                                    ${product.price_usd?.toFixed(2)}
                                                </span>
                                                <span className="text-xs text-gray-400">Costo: ${product.cost_price?.toFixed(2)}</span>
                                                {product.offer_price_usd !== null && product.offer_price_usd !== undefined && (
                                                    <span className="text-xs text-orange-400">Oferta: ${product.offer_price_usd?.toFixed(2)}</span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                <span className={product.stock_quantity <= product.min_stock_level ? "text-red-600 font-bold" : ""}>
                                                    {product.stock_quantity}
                                                </span>
                                                {product.stock_quantity <= product.min_stock_level && (
                                                    <AlertTriangle className="h-4 w-4 text-red-500" />
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col gap-1 items-start">
                                                <button
                                                    type="button"
                                                    onClick={() => togglePublicMutation.mutate({ id: product.id!, is_public: !product.is_public })}
                                                    title="Haz clic para cambiar visibilidad web (Público/Privado)"
                                                    className={`cursor-pointer inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-transform hover:scale-105 ${product.is_public
                                                        ? "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300"
                                                        : "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400"
                                                        }`}
                                                >
                                                    {product.is_public ? "Público" : "Privado"}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => toggleIvaWebMutation.mutate({ id: product.id!, apply_iva_web: !(product.apply_iva_web ?? true) })}
                                                    title="Haz clic para cambiar IVA Web (Aplica/Exento)"
                                                    className={`cursor-pointer inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium transition-transform hover:scale-105 ${product.apply_iva_web ?? true
                                                        ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300"
                                                        : "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
                                                        }`}
                                                >
                                                    {product.apply_iva_web ?? true ? "IVA Web" : "Exento Web"}
                                                </button>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => handleViewDetail(product)}
                                                    className="cursor-pointer rounded-lg p-2 text-gray-500 hover:bg-blue-50 hover:text-blue-600 dark:text-gray-400 dark:hover:bg-blue-900/20"
                                                    title="Ver detalle"
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleAdjustStockClick(product)}
                                                    className="cursor-pointer rounded-lg p-2 text-gray-500 hover:bg-amber-50 hover:text-amber-600 dark:text-gray-400 dark:hover:bg-amber-900/20"
                                                    title="Ajustar Stock (Kardex)"
                                                >
                                                    <Sliders className="h-4 w-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleEdit(product)}
                                                    className="cursor-pointer rounded-lg p-2 text-gray-500 hover:bg-indigo-50 hover:text-indigo-600 dark:text-gray-400 dark:hover:bg-indigo-900/20"
                                                    title="Editar"
                                                >
                                                    <Edit className="h-4 w-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteClick(product.id!)}
                                                    className="cursor-pointer rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600 dark:text-gray-400 dark:hover:bg-red-900/20"
                                                    title="Eliminar"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <Pagination
                page={page}
                totalPages={totalPages}
                hasNextPage={products?.length === limit}
                onPageChange={setPage}
                isLoading={isPlaceholderData}
            />

            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={selectedProduct ? "Editar Producto" : "Nuevo Producto"}
            >
                <ProductForm
                    product={selectedProduct}
                    onSuccess={() => setIsModalOpen(false)}
                    onCancel={() => setIsModalOpen(false)}
                />
            </Modal>

            <ConfirmModal
                isOpen={isDeleteModalOpen}
                onClose={() => setIsDeleteModalOpen(false)}
                onConfirm={confirmDelete}
                title="¿Eliminar Producto?"
                description="¿Estás seguro de eliminar este producto? Esta acción quedará registrada en la bitácora y no se puede deshacer."
                confirmText="Eliminar"
                variant="danger"
                isLoading={deleteMutation.isPending}
            />

            <ConfirmModal
                isOpen={isBulkDeleteModalOpen}
                onClose={() => setIsBulkDeleteModalOpen(false)}
                onConfirm={() => bulkDeleteMutation.mutate(selectedProductIds)}
                title={`¿Eliminar ${selectedProductIds.length} producto(s)?`}
                description="Se eliminarán los productos seleccionados que no tengan ventas, compras o movimientos históricos. Los productos con historial se omitirán automáticamente para proteger tu contabilidad."
                confirmText="Eliminar Seleccionados"
                variant="danger"
                isLoading={bulkDeleteMutation.isPending}
            />

            <ProductDetailModal
                product={detailProduct}
                onClose={() => setDetailProduct(null)}
            />

            <CategoryManager
                isOpen={isCategoryManagerOpen}
                onClose={() => setIsCategoryManagerOpen(false)}
            />

            <ImportProductsModal
                isOpen={isImportModalOpen}
                onClose={() => setIsImportModalOpen(false)}
            />

            <BulkPriceUpdateModal
                isOpen={isBulkPriceModalOpen}
                onClose={() => setIsBulkPriceModalOpen(false)}
                categories={categories}
                selectedProductIds={selectedProductIds}
                initialMinPrice={minPrice}
                initialMaxPrice={maxPrice}
                onSuccess={() => setSelectedProductIds([])}
            />

            <BulkWebSettingsModal
                isOpen={isBulkWebModalOpen}
                onClose={() => setIsBulkWebModalOpen(false)}
                categories={categories}
                selectedProductIds={selectedProductIds}
                onSuccess={() => setSelectedProductIds([])}
            />

            <Modal
                isOpen={isAdjustStockOpen}
                onClose={() => setIsAdjustStockOpen(false)}
                title="Ajustar Stock de Inventario"
            >
                {productToAdjust && (
                    <form onSubmit={handleAdjustStockConfirm} className="space-y-4">
                        <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-gray-200/50 dark:border-gray-800">
                            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                                {productToAdjust.image_url ? (
                                    <img src={getImageUrl(productToAdjust.image_url)!} alt={productToAdjust.name} className="h-full w-full object-cover" />
                                ) : (
                                    <div className="flex h-full w-full items-center justify-center text-gray-400">
                                        <Package className="h-5 w-5" />
                                    </div>
                                )}
                            </div>
                            <div>
                                <h4 className="font-bold text-gray-900 dark:text-white text-sm">{productToAdjust.name}</h4>
                                <p className="text-xs text-gray-500">Stock Actual: <span className="font-semibold text-indigo-600 dark:text-indigo-400">{productToAdjust.stock_quantity} unidades</span></p>
                            </div>
                        </div>

                        {/* Dirección del Ajuste */}
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase">Tipo de Ajuste</label>
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => setAdjustmentDirection("in")}
                                    className={`flex items-center justify-center py-2 px-4 rounded-xl border text-sm font-semibold transition-all ${adjustmentDirection === "in" ? "bg-green-50 text-green-700 border-green-300 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800" : "bg-white text-gray-700 border-gray-200 dark:bg-gray-900 dark:text-gray-300 dark:border-gray-800"}`}
                                >
                                    🟢 Entrada (+)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setAdjustmentDirection("out")}
                                    className={`flex items-center justify-center py-2 px-4 rounded-xl border text-sm font-semibold transition-all ${adjustmentDirection === "out" ? "bg-red-50 text-red-700 border-red-300 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800" : "bg-white text-gray-700 border-gray-200 dark:bg-gray-900 dark:text-gray-300 dark:border-gray-800"}`}
                                >
                                    🔴 Salida (-)
                                </button>
                            </div>
                        </div>

                        {/* Cantidad */}
                        <div>
                            <label htmlFor="adjust-qty" className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Cantidad de Unidades</label>
                            <input
                                id="adjust-qty"
                                type="number"
                                min="1"
                                required
                                value={adjustmentQuantity || ""}
                                onChange={(e) => setAdjustmentQuantity(Math.max(1, Number(e.target.value)))}
                                placeholder="Ej. 10"
                                className="w-full rounded-xl border border-gray-200 bg-gray-50 dark:bg-gray-800 dark:border-gray-700 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
                            />
                        </div>

                        {/* Motivo */}
                        <div>
                            <label htmlFor="adjust-notes" className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Motivo / Notas del Ajuste</label>
                            <textarea
                                id="adjust-notes"
                                rows={3}
                                required
                                value={adjustmentNotes}
                                onChange={(e) => setAdjustmentNotes(e.target.value)}
                                placeholder="Ej. Corrección por inventario físico anual, merma, entrada especial, etc..."
                                className="w-full rounded-xl border border-gray-200 bg-gray-50 dark:bg-gray-800 dark:border-gray-700 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 resize-none"
                            />
                        </div>

                        <div className="flex gap-2 justify-end pt-2">
                            <button
                                type="button"
                                disabled={isAdjusting}
                                onClick={() => setIsAdjustStockOpen(false)}
                                className="py-2.5 px-4 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                type="submit"
                                disabled={isAdjusting}
                                className="py-2.5 px-5 rounded-xl bg-indigo-600 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                            >
                                {isAdjusting ? "Ajustando..." : "Confirmar Ajuste"}
                            </button>
                        </div>
                    </form>
                )}
            </Modal>

            <BulkCategoryProviderModal
                isOpen={isBulkCatProvModalOpen}
                onClose={() => setIsBulkCatProvModalOpen(false)}
                categories={categories}
                providers={providers}
                selectedProductIds={selectedProductIds}
                onSuccess={() => setSelectedProductIds([])}
            />
        </div>
    );
}
