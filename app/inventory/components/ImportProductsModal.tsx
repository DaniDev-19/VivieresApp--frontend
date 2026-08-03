import React, { useState, useRef, useMemo } from "react";
import { Modal } from "@/components/ui/Modal";
import { Upload, FileSpreadsheet, X, Check, AlertCircle, Loader2, Search, ChevronLeft, ChevronRight } from "lucide-react";
import api from "@/lib/api";
import { toast } from "sonner";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

interface ImportProductsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

interface DraftProduct {
    row_index: number;
    barcode: string;
    name: string;
    description: string;
    cost_price: number;
    profit_margin: number;
    tax_rate: number;
    offer_price_usd: number | null;
    stock_quantity: number;
    min_stock_level: number;
    category_id: number | null;
    provider_id: number | null;
    is_public: boolean;
    apply_iva_web: boolean;
}

const thCls = "px-3 py-3 sticky top-0 bg-gray-50 dark:bg-gray-800 z-10 border-b border-gray-200 dark:border-gray-700 whitespace-nowrap font-semibold text-gray-700 dark:text-gray-300";

export function ImportProductsModal({ isOpen, onClose }: ImportProductsModalProps) {
    const queryClient = useQueryClient();
    const [step, setStep] = useState<1 | 2>(1);
    const [file, setFile] = useState<File | null>(null);
    const [drafts, setDrafts] = useState<DraftProduct[]>([]);
    const [isParsing, setIsParsing] = useState(false);
    const [page, setPage] = useState(1);
    const [searchDraft, setSearchDraft] = useState("");
    const pageSize = 50;
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Cargar categorías y proveedores para los selectores
    const { data: categories = [] } = useQuery<any[]>({
        queryKey: ["categories-for-import"],
        queryFn: async () => (await api.get("/categories")).data,
        enabled: isOpen,
        staleTime: 1000 * 60 * 5,
    });

    const { data: providers = [] } = useQuery<any[]>({
        queryKey: ["providers-for-import"],
        queryFn: async () => (await api.get("/providers/")).data,
        enabled: isOpen,
        staleTime: 1000 * 60 * 5,
    });

    const resetState = () => {
        setStep(1);
        setFile(null);
        setDrafts([]);
        setIsParsing(false);
        setPage(1);
        setSearchDraft("");
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    const handleClose = () => {
        resetState();
        onClose();
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (!selectedFile) return;

        if (!selectedFile.name.endsWith(".xlsx") && !selectedFile.name.endsWith(".xls")) {
            toast.error("Por favor selecciona un archivo Excel (.xlsx o .xls)");
            return;
        }

        setFile(selectedFile);
        setIsParsing(true);

        const formData = new FormData();
        formData.append("file", selectedFile);

        try {
            const { data } = await api.post("/products/import/parse", formData, {
                headers: { "Content-Type": "multipart/form-data" }
            });
            const enriched: DraftProduct[] = (data.drafts as any[]).map((d) => ({
                row_index: d.row_index,
                barcode: d.barcode ?? "",
                name: d.name ?? "",
                description: d.description ?? "",
                cost_price: d.cost_price ?? 0,
                profit_margin: d.profit_margin ?? 0.30,
                tax_rate: d.tax_rate ?? 0.16,
                offer_price_usd: d.offer_price_usd ?? null,
                stock_quantity: d.stock_quantity ?? 0,
                min_stock_level: d.min_stock_level ?? 5,
                category_id: d.category_id ?? null,
                provider_id: d.provider_id ?? null,
                is_public: d.is_public ?? true,
                apply_iva_web: d.apply_iva_web ?? true,
            }));
            setDrafts(enriched);
            setStep(2);
            setPage(1);
            toast.success(`${enriched.length} productos procesados correctamente`);
        } catch (error: any) {
            console.error("Error parsing Excel:", error);
            toast.error(error.response?.data?.detail || "Error al procesar el archivo Excel");
            setFile(null);
        } finally {
            setIsParsing(false);
        }
    };

    const handleDraftChangeByRow = (rowIndex: number, field: keyof DraftProduct, value: any) => {
        setDrafts(prev => prev.map(d => d.row_index === rowIndex ? { ...d, [field]: value } : d));
    };

    const removeDraftByRow = (rowIndex: number) => {
        setDrafts(prev => prev.filter(d => d.row_index !== rowIndex));
    };

    const filteredDrafts = useMemo(() => {
        if (!searchDraft.trim()) return drafts;
        const q = searchDraft.toLowerCase();
        return drafts.filter(d => d.barcode.toLowerCase().includes(q) || d.name.toLowerCase().includes(q));
    }, [drafts, searchDraft]);

    const totalPages = Math.ceil(filteredDrafts.length / pageSize) || 1;
    const currentPageDrafts = useMemo(() => {
        const start = (page - 1) * pageSize;
        return filteredDrafts.slice(start, start + pageSize);
    }, [filteredDrafts, page, pageSize]);

    const importMutation = useMutation({
        mutationFn: async (products: any[]) => {
            const { data } = await api.post("/products/import/bulk", products);
            return data;
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ["products"] });
            toast.success(`Importación completada: ${data.created} creados, ${data.updated} actualizados.`);
            if (data.errors && data.errors.length > 0) {
                toast.error(`Hubo ${data.errors.length} errores. Revisa la consola.`);
                console.error("Errores de importación:", data.errors);
            }
            handleClose();
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || "Error al importar los productos");
        }
    });

    const handleImport = () => {
        const validDrafts = drafts.filter(d => d.barcode.trim() && d.name.trim());
        if (validDrafts.length === 0) {
            toast.error("No hay filas válidas para importar. Asegúrate de que tengan Código y Nombre.");
            return;
        }
        if (validDrafts.length < drafts.length) {
            toast.warning(`Se ignorarán ${drafts.length - validDrafts.length} filas incompletas.`);
        }
        importMutation.mutate(validDrafts);
    };

    return (
        <Modal isOpen={isOpen} onClose={handleClose} title="Importar Productos" size="6xl">
            <div className="w-full">
                {step === 1 && (
                    <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800/50">
                        <FileSpreadsheet className="w-16 h-16 text-gray-400 mb-4" />
                        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Sube tu archivo Excel</h3>
                        <p className="text-sm text-gray-500 text-center mb-2 max-w-md">
                            El archivo puede ser exportado del sistema o externo. Detectamos automáticamente columnas de Código, Nombre, Costo, Precio y Stock.
                        </p>
                        <p className="text-xs text-gray-400 text-center mb-6 max-w-md">
                            Campos opcionales: <span className="font-mono">descripcion, margen, iva, precio_oferta, stock, stock_minimo, categoria_id, proveedor_id, visible, aplica_iva_web</span>
                        </p>
                        <input
                            type="file"
                            accept=".xlsx,.xls"
                            className="hidden"
                            ref={fileInputRef}
                            onChange={handleFileChange}
                        />
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isParsing}
                            className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                        >
                            {isParsing ? (
                                <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Procesando Excel...</>
                            ) : (
                                <>
                                    <Upload className="w-4 h-4 mr-2" />
                                    Seleccionar Archivo
                                </>
                            )}
                        </button>
                    </div>
                )}

                {step === 2 && (
                    <div className="flex flex-col space-y-4">
                        <div className="flex flex-wrap justify-between items-center bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl border border-blue-100 dark:border-blue-800 gap-3">
                            <div className="flex items-center gap-3">
                                <AlertCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
                                <div>
                                    <p className="text-sm font-medium text-blue-900 dark:text-blue-300">Borrador de Importación</p>
                                    <p className="text-xs text-blue-700 dark:text-blue-400">Revisa y edita los datos antes de guardarlos. Las filas sin código o nombre serán ignoradas.</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="relative w-48">
                                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                    <input
                                        type="text"
                                        placeholder="Buscar..."
                                        value={searchDraft}
                                        onChange={(e) => { setSearchDraft(e.target.value); setPage(1); }}
                                        className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                                    />
                                </div>
                                <span className="text-sm font-bold text-blue-700 dark:text-blue-300 shrink-0">{drafts.length} filas detectadas</span>
                            </div>
                        </div>

                        <div className="overflow-x-auto overflow-y-auto max-h-[50vh] border border-gray-200 dark:border-gray-700 rounded-xl">
                            <table className="text-sm text-left text-gray-500 dark:text-gray-400" style={{ minWidth: "1600px" }}>
                                <thead className="text-xs uppercase bg-gray-50 dark:bg-gray-800">
                                    <tr>
                                        <th className={`${thCls} w-40`}>* Código</th>
                                        <th className={`${thCls} w-55`}>* Nombre</th>
                                        <th className={`${thCls} w-45`}>Descripción</th>
                                        <th className={`${thCls} w-25`}>Costo ($)</th>
                                        <th className={`${thCls} w-75`}>Margen</th>
                                        <th className={`${thCls} w-22.5`}>IVA</th>
                                        <th className={`${thCls} w-27.5`}>P. Oferta ($)</th>
                                        <th className={`${thCls} w-22.5`}>Stock</th>
                                        <th className={`${thCls} w-25`}>Min. Stock</th>
                                        <th className={`${thCls} w-42.5`}>Categoría</th>
                                        <th className={`${thCls} w-42.5`}>Proveedor</th>
                                        <th className={`${thCls} w-20 text-center`}>Visible</th>
                                        <th className={`${thCls} w-20 text-center`}>IVA Web</th>
                                        <th className={`${thCls} w-15 text-center`}>✕</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {currentPageDrafts.map((draft) => {
                                        const isValid = draft.barcode.trim() && draft.name.trim();
                                        return (
                                            <tr key={draft.row_index} className={`border-b dark:border-gray-700 ${isValid ? "bg-white dark:bg-gray-900" : "bg-red-50/50 dark:bg-red-900/10"}`}>
                                                {/* Código */}
                                                <td className="px-3 py-2">
                                                    <Input
                                                        type="text"
                                                        value={draft.barcode}
                                                        onChange={(e) => handleDraftChangeByRow(draft.row_index, "barcode", e.target.value)}
                                                        className={`h-8 w-full ${!draft.barcode.trim() ? "border-red-500 focus-visible:ring-red-500/50" : ""}`}
                                                    />
                                                </td>
                                                {/* Nombre */}
                                                <td className="px-3 py-2">
                                                    <Input
                                                        type="text"
                                                        value={draft.name}
                                                        onChange={(e) => handleDraftChangeByRow(draft.row_index, "name", e.target.value)}
                                                        className={`h-8 w-full ${!draft.name.trim() ? "border-red-500 focus-visible:ring-red-500/50" : ""}`}
                                                    />
                                                </td>
                                                {/* Descripción */}
                                                <td className="px-3 py-2">
                                                    <Input
                                                        type="text"
                                                        value={draft.description}
                                                        onChange={(e) => handleDraftChangeByRow(draft.row_index, "description", e.target.value)}
                                                        className="h-8 w-full"
                                                        placeholder="Opcional..."
                                                    />
                                                </td>
                                                {/* Costo */}
                                                <td className="px-3 py-2">
                                                    <Input
                                                        type="number" step="0.01" min="0"
                                                        value={draft.cost_price}
                                                        onChange={(e) => handleDraftChangeByRow(draft.row_index, "cost_price", parseFloat(e.target.value) || 0)}
                                                        className="h-8 w-full"
                                                    />
                                                </td>
                                                {/* Margen */}
                                                <td className="px-3 py-2">
                                                    <Input
                                                        type="number" step="0.01" min="0" max="10"
                                                        value={draft.profit_margin}
                                                        onChange={(e) => handleDraftChangeByRow(draft.row_index, "profit_margin", parseFloat(e.target.value) || 0)}
                                                        className="h-8 w-full"
                                                        title="Ej: 0.30 = 30%"
                                                    />
                                                </td>
                                                {/* IVA */}
                                                <td className="px-3 py-2">
                                                    <div className="flex items-center gap-1">
                                                        <Input
                                                            type="number" step="1" min="0" max="100"
                                                            value={Math.round((draft.tax_rate ?? 0) * 100)}
                                                            onChange={(e) => handleDraftChangeByRow(draft.row_index, "tax_rate", (parseFloat(e.target.value) || 0) / 100)}
                                                            className="h-8 w-16"
                                                            title="Porcentaje de IVA"
                                                        />
                                                        <span className="text-xs text-gray-500">%</span>
                                                    </div>
                                                </td>
                                                {/* Precio Oferta */}
                                                <td className="px-3 py-2">
                                                    <Input
                                                        type="number" step="0.01" min="0"
                                                        value={draft.offer_price_usd ?? ""}
                                                        onChange={(e) => handleDraftChangeByRow(draft.row_index, "offer_price_usd", e.target.value === "" ? null : parseFloat(e.target.value))}
                                                        className="h-8 w-full"
                                                        placeholder="—"
                                                    />
                                                </td>
                                                {/* Stock */}
                                                <td className="px-3 py-2">
                                                    <Input
                                                        type="number" min="0"
                                                        value={draft.stock_quantity}
                                                        onChange={(e) => handleDraftChangeByRow(draft.row_index, "stock_quantity", parseInt(e.target.value) || 0)}
                                                        className="h-8 w-full"
                                                    />
                                                </td>
                                                {/* Min. Stock */}
                                                <td className="px-3 py-2">
                                                    <Input
                                                        type="number" min="0"
                                                        value={draft.min_stock_level}
                                                        onChange={(e) => handleDraftChangeByRow(draft.row_index, "min_stock_level", parseInt(e.target.value) || 0)}
                                                        className="h-8 w-full"
                                                    />
                                                </td>
                                                {/* Categoría */}
                                                <td className="px-3 py-2">
                                                    <Select
                                                        value={draft.category_id != null ? draft.category_id.toString() : "none"}
                                                        onValueChange={(val) => handleDraftChangeByRow(draft.row_index, "category_id", val === "none" ? null : parseInt(val))}
                                                    >
                                                        <SelectTrigger className="h-8 w-full bg-white dark:bg-gray-900">
                                                            <SelectValue placeholder="Sin categoría" />
                                                        </SelectTrigger>
                                                        <SelectContent position="popper" align="start">
                                                            <SelectItem value="none">Sin categoría</SelectItem>
                                                            {(categories as any[]).map((c: any) => (
                                                                <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                </td>
                                                {/* Proveedor */}
                                                <td className="px-3 py-2">
                                                    <Select
                                                        value={draft.provider_id != null ? draft.provider_id.toString() : "none"}
                                                        onValueChange={(val) => handleDraftChangeByRow(draft.row_index, "provider_id", val === "none" ? null : parseInt(val))}
                                                    >
                                                        <SelectTrigger className="h-8 w-full bg-white dark:bg-gray-900">
                                                            <SelectValue placeholder="Sin proveedor" />
                                                        </SelectTrigger>
                                                        <SelectContent position="popper" align="start">
                                                            <SelectItem value="none">Sin proveedor</SelectItem>
                                                            {(providers as any[]).map((p: any) => (
                                                                <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                </td>
                                                {/* Visible */}
                                                <td className="px-3 py-2 text-center">
                                                    <input
                                                        type="checkbox"
                                                        checked={draft.is_public}
                                                        onChange={(e) => handleDraftChangeByRow(draft.row_index, "is_public", e.target.checked)}
                                                        className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                                        title="Visible en catálogo público"
                                                    />
                                                </td>
                                                {/* IVA Web */}
                                                <td className="px-3 py-2 text-center">
                                                    <input
                                                        type="checkbox"
                                                        checked={draft.apply_iva_web}
                                                        onChange={(e) => handleDraftChangeByRow(draft.row_index, "apply_iva_web", e.target.checked)}
                                                        className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                                        title="Aplicar IVA en pedidos web"
                                                    />
                                                </td>
                                                {/* Eliminar fila */}
                                                <td className="px-3 py-2 text-center">
                                                    <button onClick={() => removeDraftByRow(draft.row_index)} className="text-gray-400 hover:text-red-500 cursor-pointer">
                                                        <X className="w-4 h-4 mx-auto" />
                                                     </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Paginación del borrador */}
                        <div className="flex flex-wrap items-center justify-between gap-4 py-2 border-t border-gray-200 dark:border-gray-700">
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                                Mostrando {currentPageDrafts.length > 0 ? (page - 1) * pageSize + 1 : 0} a {Math.min(page * pageSize, filteredDrafts.length)} de {filteredDrafts.length} filas
                            </span>
                            {totalPages > 1 && (
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => setPage(p => Math.max(p - 1, 1))}
                                        disabled={page === 1}
                                        className="p-1 rounded-lg border border-gray-300 dark:border-gray-600 disabled:opacity-40 hover:bg-gray-100 dark:hover:bg-gray-800"
                                    >
                                        <ChevronLeft className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                                    </button>
                                    <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                                        Pág. {page} de {totalPages}
                                    </span>
                                    <button
                                        onClick={() => setPage(p => Math.min(p + 1, totalPages))}
                                        disabled={page === totalPages}
                                        className="p-1 rounded-lg border border-gray-300 dark:border-gray-600 disabled:opacity-40 hover:bg-gray-100 dark:hover:bg-gray-800"
                                    >
                                        <ChevronRight className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-800">
                            <button
                                onClick={resetState}
                                disabled={importMutation.isPending}
                                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-700"
                            >
                                Atrás
                            </button>
                            <button
                                onClick={handleImport}
                                disabled={importMutation.isPending || drafts.length === 0}
                                className="flex items-center px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                            >
                                {importMutation.isPending ? (<><Loader2 className="w-4 h-4 mr-2 animate-spin" />Guardando...</>) : (
                                    <>
                                        <Check className="w-4 h-4 mr-2" />
                                        Confirmar e Importar ({drafts.length})
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </Modal>
    );
}
