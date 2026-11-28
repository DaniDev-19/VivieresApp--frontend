"use client";

import React, { useEffect, useRef, useState } from "react";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { Camera, X, AlertCircle, ScanLine } from "lucide-react";

interface CameraScannerModalProps {
    isOpen: boolean;
    onClose: () => void;
    onScan: (code: string) => void;
    title?: string;
    subtitle?: string;
}

export function CameraScannerModal({
    isOpen,
    onClose,
    onScan,
    title = "Escanear Código de Barras / QR",
    subtitle = "Apunta la cámara hacia el código del producto",
}: CameraScannerModalProps) {
    const [error, setError] = useState<string | null>(null);
    const [isStarting, setIsStarting] = useState(false);
    const scannerRef = useRef<Html5Qrcode | null>(null);
    const hasScannedRef = useRef(false);

    useEffect(() => {
        if (!isOpen) return;

        hasScannedRef.current = false;
        setError(null);
        setIsStarting(true);

        const regionId = "viveres-camera-scanner-region";
        let html5QrCode: Html5Qrcode | null = null;
        let isMounted = true;

        const startScanner = async () => {
            try {
                // Esperar un tick para asegurar que el div esté montado en el DOM
                await new Promise((res) => setTimeout(res, 150));
                if (!isMounted) return;

                html5QrCode = new Html5Qrcode(regionId, {
                    formatsToSupport: [
                        Html5QrcodeSupportedFormats.QR_CODE,
                        Html5QrcodeSupportedFormats.EAN_13,
                        Html5QrcodeSupportedFormats.EAN_8,
                        Html5QrcodeSupportedFormats.UPC_A,
                        Html5QrcodeSupportedFormats.UPC_E,
                        Html5QrcodeSupportedFormats.CODE_128,
                        Html5QrcodeSupportedFormats.CODE_39,
                        Html5QrcodeSupportedFormats.ITF,
                    ],
                    verbose: false,
                });
                scannerRef.current = html5QrCode;

                await html5QrCode.start(
                    { facingMode: "environment" },
                    {
                        fps: 10,
                        qrbox: { width: 250, height: 180 },
                        aspectRatio: 1.0,
                    },
                    (decodedText) => {
                        if (hasScannedRef.current) return;
                        hasScannedRef.current = true;

                        if (typeof navigator !== "undefined" && navigator.vibrate) {
                            navigator.vibrate(100);
                        }

                        const cleanCode = decodedText.trim();
                        if (html5QrCode && html5QrCode.isScanning) {
                            html5QrCode
                                .stop()
                                .then(() => {
                                    onScan(cleanCode);
                                    onClose();
                                })
                                .catch(() => {
                                    onScan(cleanCode);
                                    onClose();
                                });
                        } else {
                            onScan(cleanCode);
                            onClose();
                        }
                    },
                    () => {
                        // Frame without code — ignore silently
                    }
                );
                if (isMounted) setIsStarting(false);
            } catch (err: any) {
                if (!isMounted) return;
                setIsStarting(false);
                const msg = err?.message || String(err);
                if (msg.toLowerCase().includes("permission") || msg.toLowerCase().includes("notallowed")) {
                    setError("Permiso de cámara denegado. Habilita el acceso a la cámara en tu navegador.");
                } else if (
                    typeof window !== "undefined" &&
                    window.location.protocol !== "https:" &&
                    window.location.hostname !== "localhost" &&
                    window.location.hostname !== "127.0.0.1"
                ) {
                    setError("Para usar la cámara desde el teléfono debes acceder mediante HTTPS (por ejemplo, usando el dominio con Cloudflare Tunnel o Vercel).");
                } else {
                    setError("No se pudo iniciar la cámara. Verifica que no esté siendo usada por otra aplicación.");
                }
            }
        };

        startScanner();

        return () => {
            isMounted = false;
            if (scannerRef.current) {
                try {
                    if (scannerRef.current.isScanning) {
                        scannerRef.current.stop().catch(() => {});
                    }
                } catch {
                    // ignore
                }
                scannerRef.current = null;
            }
        };
    }, [isOpen, onClose, onScan]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm">
            <div className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-gray-900 border border-gray-100 dark:border-gray-800">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3.5 dark:border-gray-800">
                    <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
                            <Camera className="h-5 w-5" />
                        </div>
                        <div>
                            <h3 className="text-sm font-bold text-gray-900 dark:text-white">{title}</h3>
                            <p className="text-[11px] text-gray-500 dark:text-gray-400">{subtitle}</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="cursor-pointer rounded-xl p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Camera Viewport */}
                <div className="relative bg-black p-4 flex flex-col items-center justify-center min-h-[280px]">
                    {isStarting && !error && (
                        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-black/80 text-white">
                            <ScanLine className="h-8 w-8 animate-pulse text-indigo-400" />
                            <p className="text-xs font-medium">Iniciando cámara...</p>
                        </div>
                    )}

                    {error ? (
                        <div className="flex flex-col items-center justify-center gap-3 p-4 text-center text-white">
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500/20 text-red-400">
                                <AlertCircle className="h-6 w-6" />
                            </div>
                            <p className="text-xs leading-relaxed text-gray-200">{error}</p>
                        </div>
                    ) : (
                        <div
                            id="viveres-camera-scanner-region"
                            className="w-full overflow-hidden rounded-2xl"
                        />
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between bg-gray-50 px-4 py-3 text-[11px] text-gray-500 dark:bg-gray-950 dark:text-gray-400">
                    <span>Soporta: EAN-13, Code-128, UPC y QR</span>
                    <button
                        type="button"
                        onClick={onClose}
                        className="cursor-pointer font-bold text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                        Cancelar
                    </button>
                </div>
            </div>
        </div>
    );
}
