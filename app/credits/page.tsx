"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { formatWhatsAppLink } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";
import {
    Select,
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectItem,
} from "@/components/ui/select";
import { toast } from "sonner";

const CREDIT_PAYMENT_METHODS = [
    "Efectivo USD",
    "Efectivo BS",
    "Pago Móvil",
    "Punto de Venta",
    "Biopago",
    "Transferencia",
    "Binance",
    "Cashea",
    "Zinli",
    "Zelle",
    "Paypal",
];
import {
    HandCoins,
    Search,
    MessageCircle,
    PlusCircle,
    CheckCircle2,
    Clock,
    DollarSign,
} from "lucide-react";
import { format } from "date-fns";

interface CreditPayment {
    id: number;
    amount_usd: number;
    amount_bs: number;
    currency: string;
    payment_method: string;
    notes: string | null;
    created_at: string;
}

interface CreditAccount {
    id: number;
    sale_id: number;
    customer_id: number;
    customer_name: string;
    customer_phone: string | null;
    total_amount_usd: number;
    paid_amount_usd: number;
    balance_usd: number;
    status: "pending" | "partial" | "paid";
    due_date: string | null;
    notes: string | null;
    created_at: string;
    payments: CreditPayment[];
}

interface CreditListResponse {
    items: CreditAccount[];
    total_count: number;
    total_pending_usd: number;
}

export default function CreditsPage() {
    const queryClient = useQueryClient();
    const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "partial" | "paid">("all");
    const [search, setSearch] = useState("");

    // Payment modal
    const [selectedCredit, setSelectedCredit] = useState<CreditAccount | null>(null);
    const [payCurrency, setPayCurrency] = useState<"USD" | "VES">("USD");
    const [payAmount, setPayAmount] = useState("");
    const [payMethod, setPayMethod] = useState("Efectivo USD");
    const [payNotes, setPayNotes] = useState("");

    const { data: rates } = useQuery({
        queryKey: ["rates"],
        queryFn: async () => (await api.get("/rates/")).data,
    });
    const bcvRate: number = rates?.find((r: any) => r.currency === "BCV")?.rate || 1;

    const { data, isLoading } = useQuery<CreditListResponse>({
        queryKey: ["credits", statusFilter, search],
        queryFn: async () => {
            const params = new URLSearchParams();
            if (statusFilter !== "all") params.set("status_filter", statusFilter);
            if (search.trim()) params.set("search", search.trim());
            return (await api.get(`/credits/?${params.toString()}`)).data;
        },
    });

    const payMutation = useMutation({
        mutationFn: async () => {
            if (!selectedCredit) return;
            return (
                await api.post(`/credits/${selectedCredit.id}/payments`, {
                    amount: parseFloat(payAmount),
                    currency: payCurrency,
                    exchange_rate: bcvRate > 0 ? bcvRate : 1,
                    payment_method: payMethod,
                    notes: payNotes.trim() || null,
                })
            ).data;
        },
        onSuccess: () => {
            toast.success("Abono registrado correctamente");
            setSelectedCredit(null);
            setPayAmount("");
            setPayNotes("");
            queryClient.invalidateQueries({ queryKey: ["credits"] });
        },
        onError: (err: any) => {
            toast.error(err?.response?.data?.detail || "Error al registrar abono");
        },
    });

    const items = data?.items ?? [];

    const badgeFor = (status: CreditAccount["status"]) => {
        if (status === "paid") {
            return (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Pagado
                </span>
            );
        }
        if (status === "partial") {
            return (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                    <Clock className="h-3.5 w-3.5" /> Abono Parcial
                </span>
            );
        }
        return (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                <Clock className="h-3.5 w-3.5" /> Pendiente
            </span>
        );
    };

    const whatsappReminderUrl = (c: CreditAccount) => {
        if (!c.customer_phone) return null;
        const bal = c.balance_usd ?? 0;
        const msg = `Hola ${c.customer_name}, te recordamos amablemente tu saldo pendiente de $${bal.toFixed(
            2
        )} (Venta #${c.sale_id}). ¡Muchas gracias!`;
        return formatWhatsAppLink(c.customer_phone, msg);
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <HandCoins className="h-6 w-6 text-indigo-600" />
                        Cuentas por Cobrar (Fiado)
                    </h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Control de ventas a crédito, abonos en USD/Bs. y recordatorios
                    </p>
                </div>

                <div className="rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-2.5 dark:border-amber-900/50 dark:bg-amber-950/30">
                    <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
                        <DollarSign className="h-4 w-4" />
                        Total por Cobrar
                    </div>
                    <p className="text-xl font-extrabold text-amber-800 dark:text-amber-200">
                        ${(data?.total_pending_usd ?? 0).toFixed(2)}
                    </p>
                </div>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Buscar por cliente..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full rounded-xl border border-gray-200 bg-white pl-9 pr-4 py-2.5 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    />
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {(["all", "pending", "partial", "paid"] as const).map((st) => (
                        <button
                            key={st}
                            type="button"
                            onClick={() => setStatusFilter(st)}
                            className={`rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                                statusFilter === st
                                    ? "bg-indigo-600 text-white"
                                    : "bg-white border border-gray-200 text-gray-600 dark:bg-gray-900 dark:border-gray-800 dark:text-gray-300"
                            }`}
                        >
                            {st === "all"
                                ? "Todos"
                                : st === "pending"
                                ? "Pendientes"
                                : st === "partial"
                                ? "Parciales"
                                : "Pagados"}
                        </button>
                    ))}
                </div>
            </div>

            {/* List */}
            {isLoading ? (
                <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-gray-500 dark:border-gray-800 dark:bg-gray-900">
                    Cargando cuentas por cobrar...
                </div>
            ) : items.length === 0 ? (
                <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-gray-500 dark:border-gray-800 dark:bg-gray-900">
                    No hay cuentas registradas con este criterio.
                </div>
            ) : (
                <>
                    {/* Mobile Cards */}
                    <div className="space-y-3 md:hidden">
                        {items.map((c) => {
                            const waUrl = whatsappReminderUrl(c);
                            return (
                                <div
                                    key={c.id}
                                    className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 space-y-3"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <h4 className="font-bold text-gray-900 dark:text-white">
                                                {c.customer_name}
                                            </h4>
                                            <p className="text-xs text-gray-500">
                                                Venta #{c.sale_id} • {format(new Date(c.created_at), "dd/MM/yyyy")}
                                            </p>
                                        </div>
                                        {badgeFor(c.status)}
                                    </div>

                                    <div className="grid grid-cols-3 gap-2 rounded-xl bg-gray-50 p-2.5 text-xs dark:bg-gray-800/60">
                                        <div>
                                            <span className="block text-gray-400">Total</span>
                                            <span className="font-bold">${c.total_amount_usd.toFixed(2)}</span>
                                        </div>
                                        <div>
                                            <span className="block text-gray-400">Abonado</span>
                                            <span className="font-bold text-emerald-600">
                                                ${c.paid_amount_usd.toFixed(2)}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="block text-gray-400">Resta</span>
                                            <span className="font-extrabold text-rose-600">
                                                ${(c.balance_usd ?? 0).toFixed(2)}
                                            </span>
                                        </div>
                                    </div>

                                    {c.status !== "paid" && (
                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSelectedCredit(c);
                                                    setPayCurrency("USD");
                                                    setPayAmount((c.balance_usd ?? 0).toFixed(2));
                                                }}
                                                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2 text-xs font-bold text-white cursor-pointer"
                                            >
                                                <PlusCircle className="h-3.5 w-3.5" />
                                                Abonar
                                            </button>
                                            {waUrl && (
                                                <a
                                                    href={waUrl}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                                                >
                                                    <MessageCircle className="h-3.5 w-3.5" />
                                                    WhatsApp
                                                </a>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden md:block overflow-x-auto rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-gray-200 bg-gray-50/70 text-xs uppercase text-gray-500 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-400">
                                <tr>
                                    <th className="py-3 px-4">Cliente</th>
                                    <th className="py-3 px-4">Venta</th>
                                    <th className="py-3 px-4">Total</th>
                                    <th className="py-3 px-4">Abonado</th>
                                    <th className="py-3 px-4">Saldo Pendiente</th>
                                    <th className="py-3 px-4">Estado</th>
                                    <th className="py-3 px-4 text-right">Acciones</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                {items.map((c) => {
                                    const waUrl = whatsappReminderUrl(c);
                                    return (
                                        <tr key={c.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30">
                                            <td className="py-3 px-4">
                                                <p className="font-bold text-gray-900 dark:text-white">
                                                    {c.customer_name}
                                                </p>
                                                {c.customer_phone && (
                                                    <p className="text-xs text-gray-400">{c.customer_phone}</p>
                                                )}
                                            </td>
                                            <td className="py-3 px-4 text-xs text-gray-500">
                                                #{c.sale_id} • {format(new Date(c.created_at), "dd/MM/yyyy")}
                                            </td>
                                            <td className="py-3 px-4 font-semibold">
                                                ${c.total_amount_usd.toFixed(2)}
                                            </td>
                                            <td className="py-3 px-4 font-semibold text-emerald-600">
                                                ${c.paid_amount_usd.toFixed(2)}
                                            </td>
                                            <td className="py-3 px-4 font-extrabold text-rose-600">
                                                ${(c.balance_usd ?? 0).toFixed(2)}
                                            </td>
                                            <td className="py-3 px-4">{badgeFor(c.status)}</td>
                                            <td className="py-3 px-4 text-right">
                                                <div className="inline-flex items-center gap-2">
                                                    {c.status !== "paid" && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setSelectedCredit(c);
                                                                setPayCurrency("USD");
                                                                setPayAmount((c.balance_usd ?? 0).toFixed(2));
                                                            }}
                                                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
                                                        >
                                                            <PlusCircle className="h-3.5 w-3.5" />
                                                            Abonar
                                                        </button>
                                                    )}
                                                    {waUrl && c.status !== "paid" && (
                                                        <a
                                                            href={waUrl}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                                                        >
                                                            <MessageCircle className="h-3.5 w-3.5" />
                                                            Recordar
                                                        </a>
                                                    )}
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

            {/* Modal Registrar Abono */}
            <Modal
                isOpen={!!selectedCredit}
                onClose={() => setSelectedCredit(null)}
                title={`Registrar Abono — ${selectedCredit?.customer_name ?? ""}`}
            >
                {selectedCredit && (
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            payMutation.mutate();
                        }}
                        className="space-y-4"
                    >
                        <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 flex justify-between">
                            <span>Saldo pendiente actual:</span>
                            <span className="font-extrabold">
                                ${(selectedCredit.balance_usd ?? 0).toFixed(2)} (Bs.{" "}
                                {((selectedCredit.balance_usd ?? 0) * bcvRate).toLocaleString("es-VE", {
                                    minimumFractionDigits: 2,
                                })}
                                )
                            </span>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-semibold text-gray-500 mb-1">Moneda</label>
                                <Select
                                    value={payCurrency}
                                    onValueChange={(v) => {
                                        const nextCur = v as "USD" | "VES";
                                        setPayCurrency(nextCur);
                                        const bal = selectedCredit.balance_usd ?? 0;
                                        if (nextCur === "VES") {
                                            setPayAmount((bal * bcvRate).toFixed(2));
                                        } else {
                                            setPayAmount(bal.toFixed(2));
                                        }
                                    }}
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
                                <label className="block text-xs font-semibold text-gray-500 mb-1">
                                    Monto ({payCurrency === "USD" ? "$" : "Bs."})
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0.01"
                                    required
                                    value={payAmount}
                                    onChange={(e) => setPayAmount(e.target.value)}
                                    className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm font-bold dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                                />
                                {payAmount && (
                                    <p className="mt-1 text-[11px] text-gray-400">
                                        {payCurrency === "USD"
                                            ? `≈ Bs. ${((parseFloat(payAmount) || 0) * bcvRate).toLocaleString("es-VE", { minimumFractionDigits: 2 })}`
                                            : `≈ $${(bcvRate > 0 ? (parseFloat(payAmount) || 0) / bcvRate : 0).toFixed(2)} USD`}
                                    </p>
                                )}
                            </div>
                        </div>

                        {selectedCredit.payments && selectedCredit.payments.length > 0 && (
                            <div className="rounded-xl border border-gray-200 bg-gray-50 p-2.5 text-xs dark:border-gray-800 dark:bg-gray-800/50 space-y-1 max-h-28 overflow-y-auto">
                                <p className="font-bold text-gray-600 dark:text-gray-300">Abonos anteriores:</p>
                                {selectedCredit.payments.map((p) => (
                                    <div key={p.id} className="flex justify-between text-gray-500 dark:text-gray-400">
                                        <span>
                                            {format(new Date(p.created_at), "dd/MM/yyyy")} • {p.payment_method}
                                        </span>
                                        <span className="font-semibold text-emerald-600">
                                            +${Number(p.amount_usd).toFixed(2)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}

                        <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-1">Método de Pago</label>
                            <Select value={payMethod} onValueChange={setPayMethod}>
                                <SelectTrigger className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white">
                                    <SelectValue placeholder="Seleccionar método" />
                                </SelectTrigger>
                                <SelectContent position="popper">
                                    {CREDIT_PAYMENT_METHODS.map((m) => (
                                        <SelectItem key={m} value={m}>
                                            {m}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-1">Notas (opcional)</label>
                            <input
                                type="text"
                                placeholder="Ref. transferencia o comentario..."
                                value={payNotes}
                                onChange={(e) => setPayNotes(e.target.value)}
                                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={payMutation.isPending}
                            className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                        >
                            {payMutation.isPending ? "Procesando..." : "Confirmar Abono"}
                        </button>
                    </form>
                )}
            </Modal>
        </div>
    );
}
