"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { Modal } from "@/components/ui/Modal";
import {
    Select,
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectItem,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
    Wallet,
    LockOpen,
    Lock,
    ArrowDownCircle,
    ArrowUpCircle,
    History,
    CheckCircle2,
    AlertTriangle,
    DollarSign,
    Banknote,
} from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";

interface CashMovement {
    id: number;
    movement_type: "in" | "out";
    currency: "USD" | "VES";
    amount: number;
    reason: string;
    created_at: string;
}

interface CashSessionSummary {
    id: number;
    user_id: number;
    username: string;
    status: "open" | "closed";
    opening_usd: number;
    opening_bs: number;
    sales_cash_usd: number;
    sales_cash_bs: number;
    movements_in_usd: number;
    movements_out_usd: number;
    movements_in_bs: number;
    movements_out_bs: number;
    expected_usd: number;
    expected_bs: number;
    counted_usd: number | null;
    counted_bs: number | null;
    diff_usd: number | null;
    diff_bs: number | null;
    notes: string | null;
    opened_at: string;
    closed_at: string | null;
    movements: CashMovement[];
}

export default function CashRegisterPage() {
    const queryClient = useQueryClient();
    const currentUser = useAuthStore((state) => state.user);
    const isAdmin = currentUser?.role?.toLowerCase() === "admin";

    // Open session form
    const [openingUsd, setOpeningUsd] = useState("0");
    const [openingBs, setOpeningBs] = useState("0");
    const [openingNotes, setOpeningNotes] = useState("");

    // Movement modal
    const [isMovementOpen, setIsMovementOpen] = useState(false);
    const [movType, setMovType] = useState<"in" | "out">("out");
    const [movCurrency, setMovCurrency] = useState<"USD" | "VES">("USD");
    const [movAmount, setMovAmount] = useState("");
    const [movReason, setMovReason] = useState("");

    // Close modal
    const [isCloseOpen, setIsCloseOpen] = useState(false);
    const [countedUsd, setCountedUsd] = useState("");
    const [countedBs, setCountedBs] = useState("");
    const [closeNotes, setCloseNotes] = useState("");

    const { data: activeSession, isLoading } = useQuery<CashSessionSummary | null>({
        queryKey: ["cash-session-active"],
        queryFn: async () => (await api.get("/cash-sessions/active")).data,
    });

    const { data: history = [] } = useQuery<CashSessionSummary[]>({
        queryKey: ["cash-session-history"],
        queryFn: async () => (await api.get("/cash-sessions/history")).data,
        enabled: isAdmin,
    });

    const openMutation = useMutation({
        mutationFn: async () => {
            return (
                await api.post("/cash-sessions/open", {
                    opening_usd: parseFloat(openingUsd || "0"),
                    opening_bs: parseFloat(openingBs || "0"),
                    notes: openingNotes || null,
                })
            ).data;
        },
        onSuccess: () => {
            toast.success("Caja abierta correctamente");
            setOpeningUsd("0");
            setOpeningBs("0");
            setOpeningNotes("");
            queryClient.invalidateQueries({ queryKey: ["cash-session-active"] });
        },
        onError: (err: any) => {
            toast.error(err?.response?.data?.detail || "Error al abrir la caja");
        },
    });

    const movementMutation = useMutation({
        mutationFn: async () => {
            if (!activeSession) return;
            return (
                await api.post(`/cash-sessions/${activeSession.id}/movements`, {
                    movement_type: movType,
                    currency: movCurrency,
                    amount: parseFloat(movAmount),
                    reason: movReason.trim(),
                })
            ).data;
        },
        onSuccess: () => {
            toast.success("Movimiento registrado");
            setIsMovementOpen(false);
            setMovAmount("");
            setMovReason("");
            queryClient.invalidateQueries({ queryKey: ["cash-session-active"] });
        },
        onError: (err: any) => {
            toast.error(err?.response?.data?.detail || "No se pudo registrar el movimiento");
        },
    });

    const closeMutation = useMutation({
        mutationFn: async () => {
            if (!activeSession) return;
            return (
                await api.post(`/cash-sessions/${activeSession.id}/close`, {
                    counted_usd: parseFloat(countedUsd || "0"),
                    counted_bs: parseFloat(countedBs || "0"),
                    notes: closeNotes || null,
                })
            ).data;
        },
        onSuccess: () => {
            toast.success("Turno de caja cerrado y arqueado");
            setIsCloseOpen(false);
            setCountedUsd("");
            setCountedBs("");
            setCloseNotes("");
            queryClient.invalidateQueries({ queryKey: ["cash-session-active"] });
            queryClient.invalidateQueries({ queryKey: ["cash-session-history"] });
        },
        onError: (err: any) => {
            toast.error(err?.response?.data?.detail || "Error al cerrar la caja");
        },
    });

    const diffUsdPreview =
        activeSession && countedUsd !== ""
            ? parseFloat(countedUsd || "0") - activeSession.expected_usd
            : null;
    const diffBsPreview =
        activeSession && countedBs !== ""
            ? parseFloat(countedBs || "0") - activeSession.expected_bs
            : null;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <Wallet className="h-6 w-6 text-indigo-600" />
                        Control de Caja (Turnos)
                    </h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Apertura, entradas/salidas de efectivo y arqueo de cierre
                    </p>
                </div>

                {activeSession && (
                    <div className="flex flex-col sm:flex-row gap-2">
                        <button
                            type="button"
                            onClick={() => setIsMovementOpen(true)}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300 transition-colors cursor-pointer"
                        >
                            <ArrowUpCircle className="h-4 w-4" />
                            Movimiento Manual
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setCountedUsd(activeSession.expected_usd.toFixed(2));
                                setCountedBs(activeSession.expected_bs.toFixed(2));
                                setIsCloseOpen(true);
                            }}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 transition-colors cursor-pointer shadow-xs"
                        >
                            <Lock className="h-4 w-4" />
                            Cerrar Caja (Arqueo)
                        </button>
                    </div>
                )}
            </div>

            {isLoading ? (
                <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-gray-500 dark:border-gray-800 dark:bg-gray-900">
                    Cargando estado de caja...
                </div>
            ) : !activeSession ? (
                /* CAJA CERRADA -> FORMULARIO DE APERTURA */
                <div className="mx-auto max-w-xl rounded-2xl border border-gray-200 bg-white p-6 shadow-xs dark:border-gray-800 dark:bg-gray-900">
                    <div className="flex items-center gap-3 mb-5">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                            <LockOpen className="h-6 w-6" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                                No tienes una caja abierta
                            </h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                Indica el fondo inicial de efectivo en gaveta para iniciar tu turno.
                            </p>
                        </div>
                    </div>

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            openMutation.mutate();
                        }}
                        className="space-y-4"
                    >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                                    Fondo Inicial USD ($)
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    required
                                    value={openingUsd}
                                    onChange={(e) => setOpeningUsd(e.target.value)}
                                    className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm font-semibold text-gray-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                                    Fondo Inicial Bolívares (Bs.)
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    required
                                    value={openingBs}
                                    onChange={(e) => setOpeningBs(e.target.value)}
                                    className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm font-semibold text-gray-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                                Observaciones de Apertura (opcional)
                            </label>
                            <input
                                type="text"
                                placeholder="Ej: Billetes sencillos para vuelto..."
                                value={openingNotes}
                                onChange={(e) => setOpeningNotes(e.target.value)}
                                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={openMutation.isPending}
                            className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors cursor-pointer"
                        >
                            {openMutation.isPending ? "Abriendo caja..." : "Abrir Turno de Caja"}
                        </button>
                    </form>
                </div>
            ) : (
                /* CAJA ABIERTA */
                <div className="space-y-6">
                    {/* Status Banner */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                        <div className="flex items-center gap-2.5">
                            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                            <span className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                                Turno Activo #{activeSession.id} — {activeSession.username}
                            </span>
                        </div>
                        <span className="text-xs text-emerald-700 dark:text-emerald-400">
                            Abierta el{" "}
                            {format(new Date(activeSession.opened_at), "dd/MM/yyyy HH:mm", {
                                locale: es,
                            })}
                        </span>
                    </div>

                    {/* KPI Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                            <div className="flex items-center justify-between text-xs font-medium text-gray-500 dark:text-gray-400">
                                <span>Fondo Inicial</span>
                                <LockOpen className="h-4 w-4 text-gray-400" />
                            </div>
                            <p className="mt-2 text-xl font-bold text-gray-900 dark:text-white">
                                ${activeSession.opening_usd.toFixed(2)}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                Bs. {activeSession.opening_bs.toLocaleString("es-VE", { minimumFractionDigits: 2 })}
                            </p>
                        </div>

                        <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                            <div className="flex items-center justify-between text-xs font-medium text-gray-500 dark:text-gray-400">
                                <span>Ventas en Efectivo</span>
                                <DollarSign className="h-4 w-4 text-emerald-500" />
                            </div>
                            <p className="mt-2 text-xl font-bold text-emerald-600 dark:text-emerald-400">
                                +${activeSession.sales_cash_usd.toFixed(2)}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                +Bs. {activeSession.sales_cash_bs.toLocaleString("es-VE", { minimumFractionDigits: 2 })}
                            </p>
                        </div>

                        <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                            <div className="flex items-center justify-between text-xs font-medium text-gray-500 dark:text-gray-400">
                                <span>Movimientos Manuales</span>
                                <Banknote className="h-4 w-4 text-indigo-500" />
                            </div>
                            <p className="mt-2 text-sm font-bold text-gray-900 dark:text-white">
                                In: ${activeSession.movements_in_usd.toFixed(2)} | Out: $
                                {activeSession.movements_out_usd.toFixed(2)}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                In: Bs. {activeSession.movements_in_bs.toFixed(2)} | Out: Bs.{" "}
                                {activeSession.movements_out_bs.toFixed(2)}
                            </p>
                        </div>

                        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/30">
                            <div className="flex items-center justify-between text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                                <span>Esperado en Gaveta</span>
                                <Wallet className="h-4 w-4" />
                            </div>
                            <p className="mt-2 text-xl font-extrabold text-indigo-700 dark:text-indigo-300">
                                ${activeSession.expected_usd.toFixed(2)}
                            </p>
                            <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                                Bs. {activeSession.expected_bs.toLocaleString("es-VE", { minimumFractionDigits: 2 })}
                            </p>
                        </div>
                    </div>

                    {/* Movements List (Mobile Cards + Desktop Table) */}
                    <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 dark:border-gray-800 dark:bg-gray-900">
                        <h3 className="text-base font-bold text-gray-900 dark:text-white mb-4">
                            Movimientos de Gaveta ({activeSession.movements.length})
                        </h3>

                        {activeSession.movements.length === 0 ? (
                            <p className="text-sm text-gray-500 dark:text-gray-400 py-4 text-center">
                                No hay entradas o salidas manuales registradas en este turno.
                            </p>
                        ) : (
                            <>
                                {/* Mobile Cards */}
                                <div className="space-y-3 md:hidden">
                                    {activeSession.movements.map((m) => (
                                        <div
                                            key={m.id}
                                            className="rounded-xl border border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-800/50"
                                        >
                                            <div className="flex items-center justify-between">
                                                <span
                                                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                                                        m.movement_type === "in"
                                                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                                            : "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                                                    }`}
                                                >
                                                    {m.movement_type === "in" ? (
                                                        <ArrowDownCircle className="h-3.5 w-3.5" />
                                                    ) : (
                                                        <ArrowUpCircle className="h-3.5 w-3.5" />
                                                    )}
                                                    {m.movement_type === "in" ? "Entrada" : "Salida"}
                                                </span>
                                                <span className="text-sm font-bold text-gray-900 dark:text-white">
                                                    {m.currency === "USD" ? "$" : "Bs. "}
                                                    {m.amount.toFixed(2)}
                                                </span>
                                            </div>
                                            <p className="mt-1.5 text-sm text-gray-700 dark:text-gray-300">
                                                {m.reason}
                                            </p>
                                            <p className="mt-1 text-[11px] text-gray-400">
                                                {format(new Date(m.created_at), "dd/MM HH:mm", { locale: es })}
                                            </p>
                                        </div>
                                    ))}
                                </div>

                                {/* Desktop Table */}
                                <div className="hidden md:block overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead className="border-b border-gray-200 text-xs uppercase text-gray-500 dark:border-gray-800 dark:text-gray-400">
                                            <tr>
                                                <th className="py-2.5 px-3">Tipo</th>
                                                <th className="py-2.5 px-3">Motivo</th>
                                                <th className="py-2.5 px-3">Monto</th>
                                                <th className="py-2.5 px-3">Hora</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                            {activeSession.movements.map((m) => (
                                                <tr key={m.id}>
                                                    <td className="py-2.5 px-3">
                                                        <span
                                                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                                                m.movement_type === "in"
                                                                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                                                    : "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                                                            }`}
                                                        >
                                                            {m.movement_type === "in" ? "Entrada" : "Salida"}
                                                        </span>
                                                    </td>
                                                    <td className="py-2.5 px-3 text-gray-800 dark:text-gray-200">
                                                        {m.reason}
                                                    </td>
                                                    <td className="py-2.5 px-3 font-bold text-gray-900 dark:text-white">
                                                        {m.currency === "USD" ? "$" : "Bs. "}
                                                        {m.amount.toFixed(2)}
                                                    </td>
                                                    <td className="py-2.5 px-3 text-gray-500 text-xs">
                                                        {format(new Date(m.created_at), "dd/MM/yyyy HH:mm", { locale: es })}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* Admin History Section */}
            {isAdmin && history.length > 0 && (
                <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 dark:border-gray-800 dark:bg-gray-900">
                    <div className="flex items-center gap-2 mb-4">
                        <History className="h-5 w-5 text-indigo-600" />
                        <h3 className="text-base font-bold text-gray-900 dark:text-white">
                            Historial de Arqueos (Admin)
                        </h3>
                    </div>

                    {/* Mobile Cards */}
                    <div className="space-y-3 md:hidden">
                        {history.map((s) => (
                            <div
                                key={s.id}
                                className="rounded-xl border border-gray-100 bg-gray-50/70 p-3.5 dark:border-gray-800 dark:bg-gray-800/50 space-y-2"
                            >
                                <div className="flex items-center justify-between">
                                    <span className="font-bold text-sm text-gray-900 dark:text-white">
                                        #{s.id} • {s.username}
                                    </span>
                                    <span
                                        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                                            s.status === "open"
                                                ? "bg-emerald-100 text-emerald-700"
                                                : "bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200"
                                        }`}
                                    >
                                        {s.status === "open" ? "Abierta" : "Cerrada"}
                                    </span>
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-xs">
                                    <div>
                                        <span className="text-gray-500">Esperado:</span>{" "}
                                        <span className="font-semibold">${s.expected_usd.toFixed(2)}</span>
                                    </div>
                                    <div>
                                        <span className="text-gray-500">Contado:</span>{" "}
                                        <span className="font-semibold">
                                            {s.counted_usd !== null ? `$${s.counted_usd.toFixed(2)}` : "-"}
                                        </span>
                                    </div>
                                </div>
                                {s.diff_usd !== null && (
                                    <div
                                        className={`text-xs font-bold ${
                                            Math.abs(s.diff_usd) < 0.01
                                                ? "text-emerald-600"
                                                : s.diff_usd < 0
                                                ? "text-rose-600"
                                                : "text-amber-600"
                                        }`}
                                    >
                                        Diferencia USD: {s.diff_usd >= 0 ? "+" : ""}
                                        {s.diff_usd.toFixed(2)} | Bs: {(s.diff_bs ?? 0).toFixed(2)}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-gray-200 text-xs uppercase text-gray-500 dark:border-gray-800 dark:text-gray-400">
                                <tr>
                                    <th className="py-2.5 px-3">Turno</th>
                                    <th className="py-2.5 px-3">Cajero</th>
                                    <th className="py-2.5 px-3">Apertura</th>
                                    <th className="py-2.5 px-3">Esperado ($)</th>
                                    <th className="py-2.5 px-3">Contado ($)</th>
                                    <th className="py-2.5 px-3">Diferencia ($)</th>
                                    <th className="py-2.5 px-3">Diferencia (Bs)</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                {history.map((s) => (
                                    <tr key={s.id}>
                                        <td className="py-2.5 px-3 font-medium">#{s.id}</td>
                                        <td className="py-2.5 px-3">{s.username}</td>
                                        <td className="py-2.5 px-3 text-xs text-gray-500">
                                            {format(new Date(s.opened_at), "dd/MM/yyyy HH:mm", { locale: es })}
                                        </td>
                                        <td className="py-2.5 px-3 font-semibold">${s.expected_usd.toFixed(2)}</td>
                                        <td className="py-2.5 px-3 font-semibold">
                                            {s.counted_usd !== null ? `$${s.counted_usd.toFixed(2)}` : "Abierta"}
                                        </td>
                                        <td className="py-2.5 px-3">
                                            {s.diff_usd !== null ? (
                                                <span
                                                    className={`font-bold ${
                                                        Math.abs(s.diff_usd) < 0.01
                                                            ? "text-emerald-600"
                                                            : s.diff_usd < 0
                                                            ? "text-rose-600"
                                                            : "text-amber-600"
                                                    }`}
                                                >
                                                    {s.diff_usd >= 0 ? "+" : ""}
                                                    ${s.diff_usd.toFixed(2)}
                                                </span>
                                            ) : (
                                                "-"
                                            )}
                                        </td>
                                        <td className="py-2.5 px-3">
                                            {s.diff_bs !== null ? (
                                                <span className="font-semibold">
                                                    {s.diff_bs >= 0 ? "+" : ""}
                                                    Bs. {s.diff_bs.toFixed(2)}
                                                </span>
                                            ) : (
                                                "-"
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Modal Movimiento */}
            <Modal
                isOpen={isMovementOpen}
                onClose={() => setIsMovementOpen(false)}
                title="Registrar Movimiento de Gaveta"
            >
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        movementMutation.mutate();
                    }}
                    className="space-y-4"
                >
                    <div className="grid grid-cols-2 gap-3">
                        <button
                            type="button"
                            onClick={() => setMovType("out")}
                            className={`rounded-xl border py-2.5 text-sm font-bold transition-colors cursor-pointer ${
                                movType === "out"
                                    ? "border-rose-600 bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                                    : "border-gray-200 text-gray-600 dark:border-gray-700 dark:text-gray-300"
                            }`}
                        >
                            Salida / Retiro
                        </button>
                        <button
                            type="button"
                            onClick={() => setMovType("in")}
                            className={`rounded-xl border py-2.5 text-sm font-bold transition-colors cursor-pointer ${
                                movType === "in"
                                    ? "border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                                    : "border-gray-200 text-gray-600 dark:border-gray-700 dark:text-gray-300"
                            }`}
                        >
                            Entrada / Ingreso
                        </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-1">Moneda</label>
                            <Select
                                value={movCurrency}
                                onValueChange={(v) => setMovCurrency(v as "USD" | "VES")}
                            >
                                <SelectTrigger className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white">
                                    <SelectValue placeholder="Moneda" />
                                </SelectTrigger>
                                <SelectContent position="popper">
                                    <SelectItem value="USD">Dólares (USD)</SelectItem>
                                    <SelectItem value="VES">Bolívares (Bs.)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-1">Monto</label>
                            <input
                                type="number"
                                step="0.01"
                                min="0.01"
                                required
                                value={movAmount}
                                onChange={(e) => setMovAmount(e.target.value)}
                                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm font-semibold dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1">Motivo</label>
                        <input
                            type="text"
                            required
                            placeholder="Ej: Pago de hielo, vuelto a caja..."
                            value={movReason}
                            onChange={(e) => setMovReason(e.target.value)}
                            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={movementMutation.isPending}
                        className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                    >
                        {movementMutation.isPending ? "Guardando..." : "Guardar Movimiento"}
                    </button>
                </form>
            </Modal>

            {/* Modal Cierre / Arqueo */}
            <Modal
                isOpen={isCloseOpen}
                onClose={() => setIsCloseOpen(false)}
                title="Cierre y Arqueo de Caja"
            >
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        closeMutation.mutate();
                    }}
                    className="space-y-4"
                >
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        Cuenta el efectivo físico que tienes en la gaveta e ingrésalo abajo. El sistema calculará si hay faltante o sobrante.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-1">
                                Efectivo Contado USD ($)
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                required
                                value={countedUsd}
                                onChange={(e) => setCountedUsd(e.target.value)}
                                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm font-bold dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-1">
                                Efectivo Contado Bs.
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                required
                                value={countedBs}
                                onChange={(e) => setCountedBs(e.target.value)}
                                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm font-bold dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                            />
                        </div>
                    </div>

                    {diffUsdPreview !== null && diffBsPreview !== null && (
                        <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs space-y-1 dark:border-gray-700 dark:bg-gray-800/70">
                            <div className="flex items-center justify-between">
                                <span>Diferencia USD:</span>
                                <span
                                    className={`font-bold flex items-center gap-1 ${
                                        Math.abs(diffUsdPreview) < 0.01
                                            ? "text-emerald-600"
                                            : diffUsdPreview < 0
                                            ? "text-rose-600"
                                            : "text-amber-600"
                                    }`}
                                >
                                    {Math.abs(diffUsdPreview) < 0.01 ? (
                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                    ) : (
                                        <AlertTriangle className="h-3.5 w-3.5" />
                                    )}
                                    {diffUsdPreview >= 0 ? "+" : ""}
                                    ${diffUsdPreview.toFixed(2)}
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span>Diferencia Bs.:</span>
                                <span className="font-bold">
                                    {diffBsPreview >= 0 ? "+" : ""}
                                    Bs. {diffBsPreview.toFixed(2)}
                                </span>
                            </div>
                        </div>
                    )}

                    <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1">
                            Observaciones de Cierre (opcional)
                        </label>
                        <input
                            type="text"
                            placeholder="Notas sobre el turno o diferencias..."
                            value={closeNotes}
                            onChange={(e) => setCloseNotes(e.target.value)}
                            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={closeMutation.isPending}
                        className="w-full rounded-xl bg-rose-600 py-2.5 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                    >
                        {closeMutation.isPending ? "Cerrando turno..." : "Confirmar Cierre de Caja"}
                    </button>
                </form>
            </Modal>
        </div>
    );
}
