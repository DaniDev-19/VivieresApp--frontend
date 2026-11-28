"use client";

import React, { useEffect, useState } from "react";
import { Download, X, Smartphone } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

interface BeforeInstallPromptEvent extends Event {
    readonly platforms: string[];
    readonly userChoice: Promise<{
        outcome: "accepted" | "dismissed";
        platform: string;
    }>;
    prompt(): Promise<void>;
}

const DISMISS_STORAGE_KEY = "pwa_install_banner_dismissed";

export function PwaManager() {
    const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
    const [isInstalled, setIsInstalled] = useState(true);
    const [isDismissed, setIsDismissed] = useState(false);
    const [isInstalling, setIsInstalling] = useState(false);

    useEffect(() => {
        if (typeof window === "undefined") return;

        // 1. Registrar Service Worker y limpiar caché vieja si existe
        if ("caches" in window) {
            caches.keys().then((keys) => {
                keys.forEach((key) => {
                    if (key === "viveresapp-pwa-v1") {
                        caches.delete(key);
                    }
                });
            }).catch(() => {});
        }
        if ("serviceWorker" in navigator) {
            navigator.serviceWorker
                .register("/sw.js", { scope: "/" })
                .then((reg) => {
                    reg.update().catch(() => {});
                })
                .catch((err) => console.error("Error registrando Service Worker:", err));
        }

        // 2. Detectar si la app ya está instalada (modo standalone)
        const checkIfInstalled = (): boolean => {
            const isStandaloneMatch = window.matchMedia("(display-mode: standalone)").matches;
            const isIosStandalone = (window.navigator as unknown as { standalone?: boolean }).standalone === true;
            return isStandaloneMatch || isIosStandalone;
        };

        const alreadyInstalled = checkIfInstalled();
        setIsInstalled(alreadyInstalled);

        if (sessionStorage.getItem(DISMISS_STORAGE_KEY) === "1") {
            setIsDismissed(true);
        }

        if (alreadyInstalled) return;

        // 3. Escuchar evento beforeinstallprompt
        const handleBeforeInstallPrompt = (e: Event) => {
            e.preventDefault();
            if (checkIfInstalled()) {
                setIsInstalled(true);
                return;
            }
            setDeferredPrompt(e as BeforeInstallPromptEvent);
        };

        // 4. Escuchar cuando la PWA se instala para ocultar el banner
        const handleAppInstalled = () => {
            setIsInstalled(true);
            setDeferredPrompt(null);
        };

        const mediaQuery = window.matchMedia("(display-mode: standalone)");
        const handleDisplayModeChange = (e: MediaQueryListEvent) => {
            if (e.matches) {
                setIsInstalled(true);
                setDeferredPrompt(null);
            }
        };

        window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
        window.addEventListener("appinstalled", handleAppInstalled);
        mediaQuery.addEventListener("change", handleDisplayModeChange);

        return () => {
            window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
            window.removeEventListener("appinstalled", handleAppInstalled);
            mediaQuery.removeEventListener("change", handleDisplayModeChange);
        };
    }, []);

    const handleInstallClick = async () => {
        if (!deferredPrompt) return;
        setIsInstalling(true);
        try {
            await deferredPrompt.prompt();
            const { outcome } = await deferredPrompt.userChoice;
            if (outcome === "accepted") {
                setIsInstalled(true);
            }
            setDeferredPrompt(null);
        } catch (err) {
            console.error("Error al intentar instalar la PWA:", err);
        } finally {
            setIsInstalling(false);
        }
    };

    const handleDismiss = () => {
        setIsDismissed(true);
        if (typeof window !== "undefined") {
            sessionStorage.setItem(DISMISS_STORAGE_KEY, "1");
        }
    };

    const showBanner = !isInstalled && !isDismissed && deferredPrompt !== null;
    const businessName = process.env.NEXT_PUBLIC_BUSINESS_NAME || "ViveresApp";

    return (
        <AnimatePresence>
            {showBanner && (
                <motion.div
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 24 }}
                    transition={{ duration: 0.25 }}
                    className="fixed inset-x-3 bottom-20 z-50 mx-auto max-w-md sm:inset-x-auto lg:bottom-5 sm:left-5"
                >
                    <div className="flex items-center gap-3 rounded-2xl border border-indigo-200/80 bg-white/95 p-3.5 shadow-2xl backdrop-blur-xl dark:border-indigo-900/60 dark:bg-gray-900/95">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-indigo-100 bg-indigo-50 dark:border-indigo-900/50 dark:bg-indigo-950/50">
                            <img
                                src="/icons/icon-192x192.png"
                                alt={businessName}
                                className="h-10 w-10 object-contain"
                            />
                        </div>

                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                                <Smartphone className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                                <h4 className="truncate text-sm font-bold text-gray-900 dark:text-white">
                                    Instalar {businessName}
                                </h4>
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-xs text-gray-500 dark:text-gray-400">
                                Úsala como app en tu dispositivo con acceso rápido y pantalla completa.
                            </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                            <button
                                type="button"
                                onClick={handleInstallClick}
                                disabled={isInstalling}
                                className="cursor-pointer flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white shadow-md shadow-indigo-500/20 transition-all hover:bg-indigo-700 active:scale-95 disabled:opacity-50"
                            >
                                <Download className="h-3.5 w-3.5" />
                                <span>{isInstalling ? "Instalando..." : "Instalar"}</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleDismiss}
                                aria-label="Cerrar banner de instalación"
                                className="cursor-pointer rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-300"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
