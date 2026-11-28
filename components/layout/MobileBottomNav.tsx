"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutGrid, LogOut, X } from "lucide-react";
import { clsx } from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { useAuthStore } from "@/store/authStore";
import { ROLE_PERMISSIONS, UserRole } from "@/config/roles";

export function MobileBottomNav() {
    const pathname = usePathname();
    const router = useRouter();
    const user = useAuthStore((state) => state.user);
    const logout = useAuthStore((state) => state.logout);
    const [isMoreOpen, setIsMoreOpen] = useState(false);

    const userRole = (user?.role || "worker") as UserRole;
    const allowedItems = ROLE_PERMISSIONS.filter((item) => item.roles.includes(userRole));

    // Primeros 4 accesos directos en la barra inferior; el resto va al menú "Más"
    const primaryItems = allowedItems.slice(0, 4);
    const secondaryItems = allowedItems.slice(4);
    const isSecondaryActive = secondaryItems.some((item) => item.href === pathname);

    const handleLogout = () => {
        setIsMoreOpen(false);
        logout();
        router.push("/login");
    };

    return (
        <>
            {/* Menú desplegable "Más" (Bottom Sheet) */}
            <AnimatePresence>
                {isMoreOpen && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsMoreOpen(false)}
                            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden"
                        />
                        <motion.div
                            initial={{ y: "100%" }}
                            animate={{ y: 0 }}
                            exit={{ y: "100%" }}
                            transition={{ type: "spring", damping: 28, stiffness: 300 }}
                            className="fixed inset-x-0 bottom-16 z-50 rounded-t-3xl border-t border-gray-200 bg-white p-4 pb-6 shadow-2xl dark:border-gray-800 dark:bg-gray-950 lg:hidden"
                        >
                            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-gray-300 dark:bg-gray-700" />
                            <div className="mb-3 flex items-center justify-between px-1">
                                <span className="text-sm font-bold text-gray-900 dark:text-white">
                                    Menú Completo
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setIsMoreOpen(false)}
                                    className="cursor-pointer rounded-full p-1.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                                    aria-label="Cerrar menú"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="grid grid-cols-3 gap-2 max-h-[55dvh] overflow-y-auto custom-scrollbar">
                                {secondaryItems.map((item) => {
                                    const isActive = pathname === item.href;
                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            onClick={() => setIsMoreOpen(false)}
                                            className={clsx(
                                                "flex flex-col items-center justify-center gap-1.5 rounded-2xl border p-3 text-center transition-all active:scale-95",
                                                isActive
                                                    ? "border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-400"
                                                    : "border-gray-100 bg-gray-50/70 text-gray-700 hover:bg-gray-100 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"
                                            )}
                                        >
                                            <item.icon className="h-5 w-5 shrink-0" />
                                            <span className="line-clamp-2 text-[11px] font-semibold leading-tight">
                                                {item.name}
                                            </span>
                                        </Link>
                                    );
                                })}

                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="cursor-pointer flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-red-100 bg-red-50/70 p-3 text-center text-red-600 transition-all hover:bg-red-100 active:scale-95 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-400"
                                >
                                    <LogOut className="h-5 w-5 shrink-0" />
                                    <span className="text-[11px] font-semibold leading-tight">
                                        Cerrar Sesión
                                    </span>
                                </button>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            {/* Barra de navegación inferior fija en móvil */}
            <nav
                aria-label="Navegación móvil"
                className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 backdrop-blur-xl dark:border-gray-800 dark:bg-gray-950/95 lg:hidden pb-[env(safe-area-inset-bottom)]"
            >
                <div className="grid h-16 grid-cols-5 items-center px-1">
                    {primaryItems.map((item) => {
                        const isActive = pathname === item.href;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={() => setIsMoreOpen(false)}
                                className={clsx(
                                    "flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[10px] font-semibold transition-colors active:scale-95",
                                    isActive
                                        ? "text-indigo-600 dark:text-indigo-400"
                                        : "text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"
                                )}
                            >
                                <div
                                    className={clsx(
                                        "flex h-7 w-11 items-center justify-center rounded-full transition-colors",
                                        isActive && "bg-indigo-100 dark:bg-indigo-950/70"
                                    )}
                                >
                                    <item.icon className="h-4.5 w-4.5" />
                                </div>
                                <span className="max-w-full truncate px-1">{item.name.replace(" (Venta)", "")}</span>
                            </Link>
                        );
                    })}

                    <button
                        type="button"
                        onClick={() => setIsMoreOpen((prev) => !prev)}
                        className={clsx(
                            "cursor-pointer flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[10px] font-semibold transition-colors active:scale-95",
                            isMoreOpen || isSecondaryActive
                                ? "text-indigo-600 dark:text-indigo-400"
                                : "text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"
                        )}
                    >
                        <div
                            className={clsx(
                                "flex h-7 w-11 items-center justify-center rounded-full transition-colors",
                                (isMoreOpen || isSecondaryActive) && "bg-indigo-100 dark:bg-indigo-950/70"
                            )}
                        >
                            <LayoutGrid className="h-4.5 w-4.5" />
                        </div>
                        <span>Más</span>
                    </button>
                </div>
            </nav>
        </>
    );
}
