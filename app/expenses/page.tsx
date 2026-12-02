"use client";

import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { Modal } from "@/components/ui/Modal";
import {
    Select,
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectItem,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Receipt, Plus, Trash2, Calendar, Filter, DollarSign } from "lucide-react";

const EXPENSE_PAYMENT_METHODS = [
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

const EXPENSE_CATEGORIES = [
    "Alquiler",
    "Servicios (Luz/Agua/Internet)",
    "Nómina / Sueldos",
    "Transporte / Fletes",
    "Mantenimiento",
    "Impuestos / Tasas",
    "Papelería / Insumos",
    "Otros",
];

interface ExpenseItem {
    id: number;
    description: string;
    category: string;
    amount_usd: number;
    amount_bs: number;
    exchange_rate: number;
    currency: string;
    payment_method: string;
    expense_date: string;
    notes: string | null;
}

export default function ExpensesPage() {
    const queryClient = useQueryClient();

    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [catFilter, setCatFilter] = useState("");

    // Modal state
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [description, setDescription] = useState("");
    const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
    const [currency, setCurrency] = useState<"USD" | "VES">("USD");
    const [amountInput, setAmountInput] = useState("");
    const [paymentMethod, setPaymentMethod] = useState("Efectivo USD");
    const [expenseDate, setExpenseDate] = useState(() => new Date().toISOString().split("T")[0]);
    const [notes, setNotes] = useState("");

    const { data: rates } = useQuery({
        queryKey: ["rates"],
        queryFn: async () => (await api.get("/rates/")).data,
    });
    const bcvRate: number = rates?.find((r: any) => r.currency === "BCV")?.rate || 1;

    const { data: expenses = [], isLoading } = useQuery<ExpenseItem[]>({
        queryKey: ["expenses", startDate, endDate, catFilter],
        queryFn: async () => {
            const params = new URLSearchParams();
            if (startDate) params.set("start_date", startDate);
            if (endDate) params.set("end_date", endDate);
            if (catFilter) params.set("category", catFilter);
            return (await api.get(`/expenses/?${params.toString()}`)).data;
        },
    });

    const totalUsd = useMemo(
        () => expenses.reduce((acc, e) => acc + (e.amount_usd || 0), 0),
        [expenses]
    );

    const createMutation = useMutation({
        mutationFn: async () => {
            const raw = parseFloat(amountInput);
            const rate = bcvRate > 0 ? bcvRate : 1;
            const amount_usd = currency === "USD" ? raw : Number((raw / rate).toFixed(2));
            const amount_bs = currency === "VES" ? raw : Number((raw * rate).toFixed(2));
            return (
                await api.post("/expenses/", {
                    description: description.trim(),
                    category,
                    amount_usd,
                    amount_bs,
                    exchange_rate: rate,
                    currency,
                    payment_method: paymentMethod,
                    expense_date: expenseDate,
                    notes: notes.trim() || null,
                })
            ).data;
        },
        onSuccess: () => {
            toast.success("Gasto registrado correctamente");
            setIsAddOpen(false);
            setDescription("");
            setAmountInput("");
            setNotes("");
            queryClient.invalidateQueries({ queryKey: ["expenses"] });
        },
        onError: (err: any) => {
            toast.error(err?.response?.data?.detail || "Error al registrar el gasto");
        },
    });

    const deleteMutation = useMutation({
        mutationFn: async (id: number) => {
            await api.delete(`/expenses/${id}`);
        },
        onSuccess: () => {
            toast.success("Gasto eliminado");
            queryClient.invalidateQueries({ queryKey: ["expenses"] });
        },
        onError: () => toast.error("No se pudo eliminar el gasto"),
    });

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <Receipt className="h-6 w-6 text-indigo-600" />
                        Gastos Operativos
                    </h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Control de alquiler, servicios, nómina y egresos del negocio
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setIsAddOpen(true)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 transition-colors cursor-pointer shadow-xs"
                >
                    <Plus className="h-4 w-4" />
                    Registrar Gasto
                </button>
            </div>

            {/* Summary + Filters */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-4 dark:border-rose-900/50 dark:bg-rose-950/30">
                    <div className="flex items-center justify-between text-xs font-semibold text-rose-700 dark:text-rose-300">
                        <span>Total Gastos (Filtro Actual)</span>
                        <DollarSign className="h-4 w-4" />
                    </div>
                    <p className="mt-1.5 text-2xl font-extrabold text-rose-700 dark:text-rose-300">
                        ${totalUsd.toFixed(2)}
                    </p>
                    <p className="text-xs text-rose-600/80 dark:text-rose-400">
                        {expenses.length} registro(s) • Impacta Estado de Resultados
                    </p>
                </div>

                <div className="lg:col-span-3 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                    <div>
                        <label className="flex items-center gap-1 text-xs font-semibold text-gray-500 mb-1">
                            <Calendar className="h-3.5 w-3.5" /> Desde
                        </label>
                        <input
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                        />
                    </div>
                    <div>
                        <label className="flex items-center gap-1 text-xs font-semibold text-gray-500 mb-1">
                            <Calendar className="h-3.5 w-3.5" /> Hasta
                        </label>
                        <input
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                        />
                    </div>
                    <div>
                        <label className="flex items-center gap-1 text-xs font-semibold text-gray-500 mb-1">
                            <Filter className="h-3.5 w-3.5" /> Categoría
                        </label>
                        <Select
                            value={catFilter || "ALL"}
                            onValueChange={(v) => setCatFilter(v === "ALL" ? "" : v)}
                        >
                            <SelectTrigger className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white">
                                <SelectValue placeholder="Todas las categorías" />
                            </SelectTrigger>
                            <SelectContent position="popper">
                                <SelectItem value="ALL">Todas las categorías</SelectItem>
                                {EXPENSE_CATEGORIES.map((c) => (
                                    <SelectItem key={c} value={c}>
                                        {c}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>

            {/* List */}
            {isLoading ? (
                <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-gray-500 dark:border-gray-800 dark:bg-gray-900">
                    Cargando gastos...
                </div>
            ) : expenses.length === 0 ? (
                <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-gray-500 dark:border-gray-800 dark:bg-gray-900">
                    No hay gastos registrados para los filtros seleccionados.
                </div>
            ) : (
                <>
                    {/* Mobile Cards */}
                    <div className="space-y-3 md:hidden">
                        {expenses.map((exp) => (
                            <div
                                key={exp.id}
                                className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 space-y-2"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <span className="inline-block rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                                            {exp.category}
                                        </span>
                                        <h4 className="mt-1 font-bold text-gray-900 dark:text-white">
                                            {exp.description}
                                        </h4>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => deleteMutation.mutate(exp.id)}
                                        className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg dark:hover:bg-rose-950/40 cursor-pointer"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                </div>
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-gray-500 text-xs">
                                        {exp.expense_date} • {exp.payment_method}
                                    </span>
                                    <span className="font-extrabold text-rose-600 dark:text-rose-400">
                                        -${exp.amount_usd.toFixed(2)}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden md:block overflow-x-auto rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-gray-200 bg-gray-50/70 text-xs uppercase text-gray-500 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-400">
                                <tr>
                                    <th className="py-3 px-4">Fecha</th>
                                    <th className="py-3 px-4">Categoría</th>
                                    <th className="py-3 px-4">Descripción</th>
                                    <th className="py-3 px-4">Método</th>
                                    <th className="py-3 px-4">Monto USD</th>
                                    <th className="py-3 px-4">Equiv. Bs.</th>
                                    <th className="py-3 px-4 text-right">Acción</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                {expenses.map((exp) => (
                                    <tr key={exp.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30">
                                        <td className="py-3 px-4 text-xs text-gray-500">{exp.expense_date}</td>
                                        <td className="py-3 px-4">
                                            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                                                {exp.category}
                                            </span>
                                        </td>
                                        <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">
                                            {exp.description}
                                        </td>
                                        <td className="py-3 px-4 text-gray-600 dark:text-gray-300">
                                            {exp.payment_method}
                                        </td>
                                        <td className="py-3 px-4 font-bold text-rose-600 dark:text-rose-400">
                                            -${exp.amount_usd.toFixed(2)}
                                        </td>
                                        <td className="py-3 px-4 text-gray-500 text-xs">
                                            Bs. {exp.amount_bs.toLocaleString("es-VE", { minimumFractionDigits: 2 })}
                                        </td>
                                        <td className="py-3 px-4 text-right">
                                            <button
                                                type="button"
                                                onClick={() => deleteMutation.mutate(exp.id)}
                                                className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg dark:hover:bg-rose-950/40 cursor-pointer"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}

            {/* Modal Nuevo Gasto */}
            <Modal
                isOpen={isAddOpen}
                onClose={() => setIsAddOpen(false)}
                title="Registrar Gasto Operativo"
            >
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        createMutation.mutate();
                    }}
                    className="space-y-4"
                >
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1">Descripción</label>
                        <input
                            type="text"
                            required
                            placeholder="Ej: Pago factura electricidad del local"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-1">Categoría</label>
                            <Select value={category} onValueChange={setCategory}>
                                <SelectTrigger className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white">
                                    <SelectValue placeholder="Seleccionar categoría" />
                                </SelectTrigger>
                                <SelectContent position="popper">
                                    {EXPENSE_CATEGORIES.map((c) => (
                                        <SelectItem key={c} value={c}>
                                            {c}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-1">Fecha</label>
                            <input
                                type="date"
                                required
                                value={expenseDate}
                                onChange={(e) => setExpenseDate(e.target.value)}
                                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-1">Moneda</label>
                            <Select
                                value={currency}
                                onValueChange={(v) => setCurrency(v as "USD" | "VES")}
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
                                Monto ({currency === "USD" ? "$" : "Bs."})
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                min="0.01"
                                required
                                value={amountInput}
                                onChange={(e) => setAmountInput(e.target.value)}
                                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm font-bold dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1">Método de Pago</label>
                        <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                            <SelectTrigger className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white">
                                <SelectValue placeholder="Seleccionar método" />
                            </SelectTrigger>
                            <SelectContent position="popper">
                                {EXPENSE_PAYMENT_METHODS.map((m) => (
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
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={createMutation.isPending}
                        className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                    >
                        {createMutation.isPending ? "Guardando..." : "Guardar Gasto"}
                    </button>
                </form>
            </Modal>
        </div>
    );
}
