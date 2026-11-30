"use client";

import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    Database,
    Download,
    Trash2,
    Plus,
    RefreshCw,
    Clock,
    ShieldCheck,
    HardDrive,
    Sparkles,
    Loader2,
    AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";
import { useAuthStore } from "@/store/authStore";

interface BackupFileInfo {
    filename: string;
    description: string;
    backup_type: "auto" | "manual";
    created_at: string;
    size_bytes: number;
    size_formatted: string;
}

interface BackupConfig {
    enabled: boolean;
    schedule_hour: number;
    schedule_minute: number;
    retention_count: number;
}

interface BackupListResponse {
    backups: BackupFileInfo[];
    total_count: number;
    total_size_bytes: number;
    total_size_formatted: string;
    config: BackupConfig;
    pg_dump_available: boolean;
}

export function BackupManager() {
    const user = useAuthStore((s) => s.user);
    const isAdmin = user?.role === "admin";
    const queryClient = useQueryClient();

    const [description, setDescription] = useState("");
    const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
    const [keepLatest, setKeepLatest] = useState<number>(5);
    const [showCleanupConfirm, setShowCleanupConfirm] = useState(false);

    const [configForm, setConfigForm] = useState<BackupConfig>({
        enabled: true,
        schedule_hour: 8,
        schedule_minute: 0,
        retention_count: 30,
    });

    const { data, isLoading, isFetching, refetch } = useQuery<BackupListResponse>({
        queryKey: ["backups"],
        queryFn: async () => (await api.get("/backups/")).data,
        enabled: isAdmin,
        staleTime: 60_000,
        refetchOnWindowFocus: false,
    });

    useEffect(() => {
        if (data?.config) {
            setConfigForm(data.config);
        }
    }, [data?.config]);

    const createMutation = useMutation({
        mutationFn: async (desc: string) =>
            (await api.post("/backups/create", { description: desc || "respaldo_manual" })).data,
        onSuccess: (created: BackupFileInfo) => {
            queryClient.invalidateQueries({ queryKey: ["backups"] });
            setDescription("");
            toast.success("Respaldo creado exitosamente", {
                description: `${created.filename} (${created.size_formatted})`,
            });
        },
        onError: (err: any) => {
            toast.error(err?.response?.data?.detail || "No se pudo crear el respaldo");
        },
    });

    const saveConfigMutation = useMutation({
        mutationFn: async (payload: BackupConfig) =>
            (await api.put("/backups/config", payload)).data,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["backups"] });
            toast.success("Programación de respaldos guardada");
        },
        onError: (err: any) => {
            toast.error(err?.response?.data?.detail || "Error al guardar programación");
        },
    });

    const bulkDeleteMutation = useMutation({
        mutationFn: async (filenames: string[]) =>
            (await api.post("/backups/bulk-delete", { filenames })).data,
        onSuccess: (res: { deleted_count: number; freed_formatted: string }) => {
            queryClient.invalidateQueries({ queryKey: ["backups"] });
            setSelectedFiles([]);
            toast.success(`Eliminados ${res.deleted_count} respaldo(s)`, {
                description: `Espacio liberado: ${res.freed_formatted}`,
            });
        },
        onError: () => {
            toast.error("Error al eliminar respaldos seleccionados");
        },
    });

    const cleanupMutation = useMutation({
        mutationFn: async (keep: number) =>
            (await api.post("/backups/cleanup", { keep_latest: keep })).data,
        onSuccess: (res: { deleted_count: number; freed_formatted: string }) => {
            queryClient.invalidateQueries({ queryKey: ["backups"] });
            setSelectedFiles([]);
            setShowCleanupConfirm(false);
            if (res.deleted_count === 0) {
                toast.info("No había respaldos antiguos por limpiar");
            } else {
                toast.success(`Limpieza completada: ${res.deleted_count} archivo(s) borrados`, {
                    description: `Espacio liberado: ${res.freed_formatted}`,
                });
            }
        },
        onError: () => {
            toast.error("Error al ejecutar limpieza");
        },
    });

    const handleDownload = async (filename: string) => {
        try {
            const res = await api.get(`/backups/download/${encodeURIComponent(filename)}`, {
                responseType: "blob",
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", filename);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
            toast.success(`Descargando ${filename}`);
        } catch {
            toast.error("No se pudo descargar el respaldo");
        }
    };

    if (!isAdmin) return null;

    const backups = data?.backups || [];
    const allSelected = backups.length > 0 && selectedFiles.length === backups.length;

    const toggleSelectAll = () => {
        if (allSelected) {
            setSelectedFiles([]);
        } else {
            setSelectedFiles(backups.map((b) => b.filename));
        }
    };

    const toggleSelectOne = (filename: string) => {
        setSelectedFiles((prev) =>
            prev.includes(filename) ? prev.filter((f) => f !== filename) : [...prev, filename]
        );
    };

    const formatDate = (iso: string) => {
        try {
            const d = new Date(iso);
            return d.toLocaleString("es-VE", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
            });
        } catch {
            return iso;
        }
    };

    return (
        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-6 space-y-5">
            {/* Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                        <Database className="h-5 w-5 text-indigo-600 shrink-0" />
                        <span>Respaldos Automáticos (Backups)</span>
                    </h3>
                    <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                        Copias de seguridad comprimidas en <code className="text-xs bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded">backend/backups/</code>. Solo accesible para Administradores.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
                        <HardDrive className="h-3.5 w-3.5" />
                        {data?.total_size_formatted || "0 B"} ({data?.total_count || 0})
                    </span>
                    <button
                        type="button"
                        onClick={() => refetch()}
                        disabled={isFetching}
                        className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                    >
                        <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
                        <span>Actualizar</span>
                    </button>
                </div>
            </div>

            {data && !data.pg_dump_available && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>No se detectó <strong>pg_dump</strong> en el servidor. Verifica la instalación de PostgreSQL 17.</span>
                </div>
            )}

            {/* Programación Diaria + Creación Manual */}
            <div className="grid gap-4 lg:grid-cols-2">
                {/* Programación Automática */}
                <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-4 dark:border-gray-800 dark:bg-gray-800/40 space-y-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-indigo-600" />
                            <span className="text-sm font-bold text-gray-800 dark:text-gray-100">
                                Programación Diaria
                            </span>
                        </div>
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={configForm.enabled}
                                onChange={(e) => setConfigForm({ ...configForm, enabled: e.target.checked })}
                                className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                            />
                            <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                                {configForm.enabled ? "Activo" : "Pausado"}
                            </span>
                        </label>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                        <div>
                            <label className="block text-[11px] font-semibold text-gray-500 mb-1">Hora (0-23)</label>
                            <input
                                type="number"
                                min={0}
                                max={23}
                                value={configForm.schedule_hour}
                                onChange={(e) =>
                                    setConfigForm({ ...configForm, schedule_hour: Math.min(23, Math.max(0, Number(e.target.value))) })
                                }
                                className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-gray-500 mb-1">Minuto</label>
                            <input
                                type="number"
                                min={0}
                                max={59}
                                value={configForm.schedule_minute}
                                onChange={(e) =>
                                    setConfigForm({ ...configForm, schedule_minute: Math.min(59, Math.max(0, Number(e.target.value))) })
                                }
                                className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-gray-500 mb-1">Máx. archivos</label>
                            <input
                                type="number"
                                min={1}
                                max={365}
                                value={configForm.retention_count}
                                onChange={(e) =>
                                    setConfigForm({ ...configForm, retention_count: Math.max(1, Number(e.target.value)) })
                                }
                                className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                            />
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                        <p className="text-[11px] text-gray-500">
                            Se ejecuta en segundo plano a las{" "}
                            <strong>
                                {String(configForm.schedule_hour).padStart(2, "0")}:
                                {String(configForm.schedule_minute).padStart(2, "0")}
                            </strong>{" "}
                            (o al encender el PC).
                        </p>
                        <button
                            type="button"
                            onClick={() => saveConfigMutation.mutate(configForm)}
                            disabled={saveConfigMutation.isPending}
                            className="cursor-pointer shrink-0 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-900 dark:bg-indigo-600 dark:hover:bg-indigo-700 disabled:opacity-50"
                        >
                            {saveConfigMutation.isPending ? "Guardando..." : "Guardar horario"}
                        </button>
                    </div>
                </div>

                {/* Crear Respaldo Manual */}
                <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-4 dark:border-gray-800 dark:bg-gray-800/40 space-y-3 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <ShieldCheck className="h-4 w-4 text-emerald-600" />
                            <span className="text-sm font-bold text-gray-800 dark:text-gray-100">
                                Crear Respaldo Manual
                            </span>
                        </div>
                        <p className="text-xs text-gray-500 mb-3">
                            Escribe una breve descripción para identificar este respaldo (ej. &quot;Cierre de mes&quot; o &quot;Antes de inventario&quot;).
                        </p>
                        <input
                            type="text"
                            maxLength={60}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Descripción opcional (ej. cierre_caja_nov)"
                            className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                        />
                    </div>
                    <button
                        type="button"
                        onClick={() => createMutation.mutate(description)}
                        disabled={createMutation.isPending}
                        className="cursor-pointer w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                    >
                        {createMutation.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <Plus className="h-4 w-4" />
                        )}
                        <span>{createMutation.isPending ? "Generando respaldo..." : "Crear respaldo ahora"}</span>
                    </button>
                </div>
            </div>

            {/* Barra de Selección por Lotes y Limpieza */}
            {backups.length > 0 && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-gray-100 bg-gray-50/60 px-3.5 py-2.5 dark:border-gray-800 dark:bg-gray-800/30">
                    <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-gray-700 dark:text-gray-200">
                        <input
                            type="checkbox"
                            checked={allSelected}
                            onChange={toggleSelectAll}
                            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span>Seleccionar todos ({backups.length})</span>
                    </label>

                    <div className="flex flex-wrap items-center gap-2">
                        {selectedFiles.length > 0 && (
                            <button
                                type="button"
                                onClick={() => bulkDeleteMutation.mutate(selectedFiles)}
                                disabled={bulkDeleteMutation.isPending}
                                className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50 transition-colors"
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Eliminar seleccionados ({selectedFiles.length})</span>
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={() => setShowCleanupConfirm((s) => !s)}
                            className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300 transition-colors"
                        >
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>Limpiar respaldos antiguos</span>
                        </button>
                    </div>
                </div>
            )}

            {/* Panel Confirmación Limpieza Rápida */}
            {showCleanupConfirm && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-900/50 dark:bg-amber-950/30">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-amber-900 dark:text-amber-200">
                        <span>Conservar solo los últimos</span>
                        <input
                            type="number"
                            min={1}
                            max={50}
                            value={keepLatest}
                            onChange={(e) => setKeepLatest(Math.max(1, Number(e.target.value)))}
                            className="w-16 rounded-lg border border-amber-300 bg-white px-2 py-1 text-center font-bold dark:border-amber-800 dark:bg-gray-900"
                        />
                        <span>respaldos más recientes y borrar el resto para liberar espacio.</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={() => setShowCleanupConfirm(false)}
                            className="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-white/60 dark:text-gray-300"
                        >
                            Cancelar
                        </button>
                        <button
                            type="button"
                            onClick={() => cleanupMutation.mutate(keepLatest)}
                            disabled={cleanupMutation.isPending}
                            className="cursor-pointer rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-50"
                        >
                            {cleanupMutation.isPending ? "Limpiando..." : "Confirmar limpieza"}
                        </button>
                    </div>
                </div>
            )}

            {/* Listado Mobile Cards (< md) */}
            {isLoading ? (
                <div className="py-10 text-center text-sm text-gray-400">Cargando respaldos...</div>
            ) : backups.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-200 py-10 text-center text-sm text-gray-400 dark:border-gray-800">
                    Aún no hay respaldos guardados. Crea uno ahora o espera al respaldo automático de las 8:00 AM.
                </div>
            ) : (
                <>
                    <div className="space-y-2.5 md:hidden">
                        {backups.map((b) => {
                            const isChecked = selectedFiles.includes(b.filename);
                            return (
                                <div
                                    key={b.filename}
                                    className={`rounded-2xl border p-3.5 transition-colors ${isChecked
                                            ? "border-indigo-400 bg-indigo-50/40 dark:border-indigo-700 dark:bg-indigo-950/30"
                                            : "border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
                                        }`}
                                >
                                    <div className="flex items-start gap-3">
                                        <input
                                            type="checkbox"
                                            checked={isChecked}
                                            onChange={() => toggleSelectOne(b.filename)}
                                            className="mt-1 h-4 w-4 shrink-0 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                        />
                                        <div className="min-w-0 flex-1 space-y-1">
                                            <div className="flex items-center justify-between gap-2">
                                                <span
                                                    className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${b.backup_type === "auto"
                                                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                                            : "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                                                        }`}
                                                >
                                                    {b.backup_type === "auto" ? "Automático" : "Manual"}
                                                </span>
                                                <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
                                                    {b.size_formatted}
                                                </span>
                                            </div>
                                            <p className="text-sm font-bold text-gray-900 dark:text-white wrap-break-words">
                                                {b.description}
                                            </p>
                                            <p className="text-[11px] font-mono text-gray-400 break-all">
                                                {b.filename}
                                            </p>
                                            <p className="text-xs text-gray-500">{formatDate(b.created_at)}</p>

                                            <div className="flex items-center gap-2 pt-2">
                                                <button
                                                    type="button"
                                                    onClick={() => handleDownload(b.filename)}
                                                    className="cursor-pointer flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:text-indigo-300"
                                                >
                                                    <Download className="h-3.5 w-3.5" />
                                                    Descargar
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => bulkDeleteMutation.mutate([b.filename])}
                                                    className="cursor-pointer inline-flex items-center justify-center rounded-xl bg-rose-50 p-2 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-400"
                                                    title="Eliminar respaldo"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Tabla Desktop (>= md) */}
                    <div className="hidden md:block overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-800">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800/60 dark:text-gray-400">
                                <tr>
                                    <th className="w-10 px-3 py-3">
                                        <input
                                            type="checkbox"
                                            checked={allSelected}
                                            onChange={toggleSelectAll}
                                            className="h-4 w-4 rounded border-gray-300 text-indigo-600"
                                        />
                                    </th>
                                    <th className="px-3 py-3 font-semibold">Descripción / Archivo</th>
                                    <th className="px-3 py-3 font-semibold">Tipo</th>
                                    <th className="px-3 py-3 font-semibold">Fecha y Hora</th>
                                    <th className="px-3 py-3 font-semibold text-right">Tamaño</th>
                                    <th className="px-3 py-3 font-semibold text-right">Acciones</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                {backups.map((b) => {
                                    const isChecked = selectedFiles.includes(b.filename);
                                    return (
                                        <tr
                                            key={b.filename}
                                            className={`transition-colors ${isChecked
                                                    ? "bg-indigo-50/40 dark:bg-indigo-950/20"
                                                    : "hover:bg-gray-50/70 dark:hover:bg-gray-800/30"
                                                }`}
                                        >
                                            <td className="px-3 py-3">
                                                <input
                                                    type="checkbox"
                                                    checked={isChecked}
                                                    onChange={() => toggleSelectOne(b.filename)}
                                                    className="h-4 w-4 rounded border-gray-300 text-indigo-600"
                                                />
                                            </td>
                                            <td className="px-3 py-3">
                                                <div className="font-semibold text-gray-900 dark:text-white">
                                                    {b.description}
                                                </div>
                                                <div className="text-[11px] font-mono text-gray-400">{b.filename}</div>
                                            </td>
                                            <td className="px-3 py-3">
                                                <span
                                                    className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${b.backup_type === "auto"
                                                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                                            : "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                                                        }`}
                                                >
                                                    {b.backup_type === "auto" ? "Automático" : "Manual"}
                                                </span>
                                            </td>
                                            <td className="px-3 py-3 text-xs text-gray-600 dark:text-gray-300">
                                                {formatDate(b.created_at)}
                                            </td>
                                            <td className="px-3 py-3 text-right font-semibold text-gray-800 dark:text-gray-200">
                                                {b.size_formatted}
                                            </td>
                                            <td className="px-3 py-3 text-right">
                                                <div className="inline-flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDownload(b.filename)}
                                                        className="cursor-pointer rounded-lg bg-indigo-50 p-2 text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:text-indigo-400"
                                                        title="Descargar respaldo"
                                                    >
                                                        <Download className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => bulkDeleteMutation.mutate([b.filename])}
                                                        className="cursor-pointer rounded-lg bg-rose-50 p-2 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-400"
                                                        title="Eliminar respaldo"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
        </div>
    );
}
