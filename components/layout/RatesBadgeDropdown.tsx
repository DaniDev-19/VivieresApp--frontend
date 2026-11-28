"use client";

import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, RefreshCw, TrendingUp } from "lucide-react";
import api from "@/lib/api";
import { formatBsNumber } from "@/lib/ticketFormat";
import { toast } from "sonner";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface RateItem {
    id: number;
    currency: string;
    rate: number;
    fetched_at?: string;
}

export function RatesBadgeDropdown() {
    const queryClient = useQueryClient();

    const { data: rates = [], isFetching } = useQuery<RateItem[]>({
        queryKey: ["rates"],
        queryFn: async () => (await api.get("/rates/")).data,
        staleTime: 60_000,
    });

    const refreshMutation = useMutation({
        mutationFn: async () => (await api.post("/rates/refresh")).data,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["rates"] });
            queryClient.invalidateQueries({ queryKey: ["latest-rates"] });
            toast.success("Tasas actualizadas correctamente");
        },
        onError: () => {
            toast.error("No se pudieron sincronizar las tasas");
        },
    });

    const bcvItem = rates.find((r) => r.currency === "BCV");
    const usdtItem = rates.find((r) => r.currency === "USDT");

    const bcvRate = bcvItem?.rate || 0;
    const usdtRate = usdtItem?.rate || 0;

    const latestFetchedAt = bcvItem?.fetched_at || usdtItem?.fetched_at;
    const isSyncing = refreshMutation.isPending || isFetching;

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button
                    type="button"
                    className="cursor-pointer flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/80 px-2.5 py-1.5 text-xs font-medium text-emerald-900 shadow-xs transition-all hover:bg-emerald-100/80 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:bg-emerald-900/50"
                    title="Ver tasas de cambio actualizadas"
                >
                    <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="hidden md:inline font-semibold">
                        BCV: <span className="font-mono font-bold">{bcvRate > 0 ? `Bs. ${formatBsNumber(bcvRate)}` : "--"}</span>
                    </span>
                    <span className="hidden md:inline text-emerald-400 dark:text-emerald-700">|</span>
                    <span className="hidden sm:inline font-semibold">
                        Paralelo: <span className="font-mono font-bold">{usdtRate > 0 ? `Bs. ${formatBsNumber(usdtRate)}` : "--"}</span>
                    </span>
                    <span className="sm:hidden font-mono font-bold">
                        {bcvRate > 0 ? `Bs. ${formatBsNumber(bcvRate)}` : "Tasas"}
                    </span>
                    {isSyncing ? (
                        <RefreshCw className="h-3.5 w-3.5 animate-spin text-emerald-600 dark:text-emerald-400" />
                    ) : (
                        <ChevronDown className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    )}
                </button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-72 p-0 shadow-2xl border-gray-100 dark:border-gray-800">
                <DropdownMenuLabel className="flex items-center justify-between px-4 py-3 bg-gray-50/70 dark:bg-gray-900/70">
                    <div className="flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        <span className="font-bold text-sm">Tasas del Día</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => refreshMutation.mutate()}
                        disabled={isSyncing}
                        className="cursor-pointer flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/50 disabled:opacity-50 transition-colors"
                        title="Sincronizar tasas ahora"
                    >
                        <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin" : ""}`} />
                        <span>Sincronizar</span>
                    </button>
                </DropdownMenuLabel>

                <DropdownMenuSeparator className="m-0" />

                <div className="p-3 space-y-2">
                    <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50/60 px-3 py-2.5 dark:border-gray-800 dark:bg-gray-900/50">
                        <div>
                            <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-gray-800 dark:text-gray-100">Dólar BCV</span>
                                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
                                    Oficial
                                </span>
                            </div>
                            <span className="text-[11px] text-gray-500 dark:text-gray-400">Banco Central de Venezuela</span>
                        </div>
                        <span className="font-mono text-sm font-extrabold text-gray-900 dark:text-white">
                            {bcvRate > 0 ? `Bs. ${formatBsNumber(bcvRate)}` : "--"}
                        </span>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50/60 px-3 py-2.5 dark:border-gray-800 dark:bg-gray-900/50">
                        <div>
                            <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-gray-800 dark:text-gray-100">Dólar Paralelo</span>
                                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">
                                    USDT
                                </span>
                            </div>
                            <span className="text-[11px] text-gray-500 dark:text-gray-400">Referencia mercado paralelo</span>
                        </div>
                        <span className="font-mono text-sm font-extrabold text-gray-900 dark:text-white">
                            {usdtRate > 0 ? `Bs. ${formatBsNumber(usdtRate)}` : "--"}
                        </span>
                    </div>
                </div>

                {latestFetchedAt && (
                    <div className="border-t border-gray-100 px-4 py-2 text-center text-[11px] text-gray-400 dark:border-gray-800">
                        Última actualización:{" "}
                        {new Date(latestFetchedAt).toLocaleString("es-VE", {
                            day: "2-digit",
                            month: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit",
                        })}
                    </div>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
