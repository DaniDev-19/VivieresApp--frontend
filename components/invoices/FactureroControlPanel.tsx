"use client";

import React, { useState, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import { InvoiceConfig, InvoiceItem, InvoiceTheme, PaperFormat } from "@/types/facturero";
import {
    Building2,
    Palette,
    Droplets,
    UserCheck,
    PackagePlus,
    FileText,
    Trash2,
    Plus,
    Upload,
    RotateCcw,
    Sparkles,
    RefreshCw,
    Search,
    X,
    Check
} from "lucide-react";

interface FactureroControlPanelProps {
    config: InvoiceConfig;
    onChange: (newConfig: InvoiceConfig) => void;
    onResetEnvDefaults: () => void;
}

export function FactureroControlPanel({ config, onChange, onResetEnvDefaults }: FactureroControlPanelProps) {
    const [activeTab, setActiveTab] = useState<'business' | 'style' | 'watermark' | 'customer' | 'items' | 'notes'>('style');

    // Combobox search states for high-UX customer and product selection
    const [customerSearch, setCustomerSearch] = useState('');
    const [isCustomerOpen, setIsCustomerOpen] = useState(false);
    const customerDropdownRef = useRef<HTMLDivElement>(null);

    const [productSearch, setProductSearch] = useState('');
    const [isProductOpen, setIsProductOpen] = useState(false);
    const productDropdownRef = useRef<HTMLDivElement>(null);

    // Close dropdowns when clicking outside
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (customerDropdownRef.current && !customerDropdownRef.current.contains(e.target as Node)) {
                setIsCustomerOpen(false);
            }
            if (productDropdownRef.current && !productDropdownRef.current.contains(e.target as Node)) {
                setIsProductOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Fetch exchange rates from DB
    const { data: ratesData, isFetching: isFetchingRates, refetch: refetchRates } = useQuery({
        queryKey: ["rates-facturero"],
        queryFn: async () => {
            try {
                const res = await api.get("/rates/");
                return res.data;
            } catch (e) {
                return [];
            }
        },
        staleTime: 1000 * 60 * 5,
    });

    // Fetch registered customers from DB (endpoint /all trae todos los clientes sin limite de paginacion)
    const { data: customersList } = useQuery({
        queryKey: ["customers-facturero"],
        queryFn: async () => {
            try {
                const res = await api.get("/customers/all");
                return res.data;
            } catch (e) {
                return [];
            }
        },
        staleTime: 1000 * 60 * 5,
    });

    // Fetch inventory products from DB (envía el término de búsqueda al backend para buscar entre TODOS los miles de productos registrados)
    const { data: productsList } = useQuery({
        queryKey: ["products-facturero", productSearch],
        queryFn: async () => {
            try {
                const res = await api.get("/products/", {
                    params: {
                        limit: 200,
                        search: productSearch.trim() || undefined
                    }
                });
                return res.data;
            } catch (e) {
                return [];
            }
        },
        staleTime: 1000 * 60 * 2,
    });

    const bcvRateVal = ratesData?.find((r: any) => r.currency === "BCV")?.rate;
    const usdtRateVal = ratesData?.find((r: any) => r.currency === "USDT")?.rate;

    // Filter customers by name, cedula/RIF or phone
    const filteredCustomers = customersList?.filter((c: any) => {
        if (!customerSearch.trim()) return true;
        const q = customerSearch.toLowerCase();
        const name = (c.name || '').toLowerCase();
        const cedula = (c.cedula?.toString() || '').toLowerCase();
        const phone = (c.phone || '').toLowerCase();
        return name.includes(q) || cedula.includes(q) || phone.includes(q);
    });

    // Filter products by name or barcode/code
    const filteredProducts = productsList?.filter((p: any) => {
        if (!productSearch.trim()) return true;
        const q = productSearch.toLowerCase();
        const name = (p.name || '').toLowerCase();
        const code = (p.barcode || p.code || '').toLowerCase();
        return name.includes(q) || code.includes(q);
    });

    // New item draft state
    const [newItem, setNewItem] = useState<{ code: string; description: string; quantity: number; unitPriceUsd: number }>({
        code: '',
        description: '',
        quantity: 1,
        unitPriceUsd: 0
    });

    const handleBusinessChange = (field: keyof typeof config.business, value: string) => {
        onChange({
            ...config,
            business: {
                ...config.business,
                [field]: value
            }
        });
    };

    const handleCustomerChange = (field: keyof typeof config.customer, value: string) => {
        onChange({
            ...config,
            customer: {
                ...config.customer,
                [field]: value
            }
        });
    };

    const handleWatermarkChange = (field: keyof typeof config.watermark, value: any) => {
        onChange({
            ...config,
            watermark: {
                ...config.watermark,
                [field]: value
            }
        });
    };

    const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                handleBusinessChange('logoUrl', reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleAddItem = () => {
        if (!newItem.description.trim()) return;
        const item: InvoiceItem = {
            id: Date.now().toString(),
            code: newItem.code,
            description: newItem.description,
            quantity: Math.max(1, Number(newItem.quantity) || 1),
            unitPriceUsd: Math.max(0, Number(newItem.unitPriceUsd) || 0)
        };
        onChange({
            ...config,
            items: [...config.items, item]
        });
        setNewItem({ code: '', description: '', quantity: 1, unitPriceUsd: 0 });
    };

    const handleRemoveItem = (id: string) => {
        onChange({
            ...config,
            items: config.items.filter(item => item.id !== id)
        });
    };

    const colorPresets = [
        { name: "Índigo", hex: "#4f46e5" },
        { name: "Azul Marino", hex: "#1e3a8a" },
        { name: "Esmeralda", hex: "#059669" },
        { name: "Rojo", hex: "#dc2626" },
        { name: "Púrpura", hex: "#7c3aed" },
        { name: "Oscuro", hex: "#1e293b" }
    ];

    const watermarkPresets = ["PAGADO", "ANULADO", "COPIA", "BORRADOR", "ORIGINAL", "FACTURA FISCAL"];

    return (
        <div className="w-full bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl shadow-sm flex flex-col overflow-hidden">
            {/* Tabs Header */}
            <div className="flex border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/50 overflow-x-auto custom-scrollbar p-1.5 gap-1">
                <button
                    onClick={() => setActiveTab('style')}
                    className={`cursor-pointer flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl whitespace-nowrap transition-all ${activeTab === 'style'
                        ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                        : 'text-gray-500 hover:text-gray-700 dark:text-slate-400'
                        }`}
                >
                    <Palette className="w-3.5 h-3.5" /> Motivo & Papel
                </button>
                <button
                    onClick={() => setActiveTab('watermark')}
                    className={`cursor-pointer flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl whitespace-nowrap transition-all ${activeTab === 'watermark'
                        ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                        : 'text-gray-500 hover:text-gray-700 dark:text-slate-400'
                        }`}
                >
                    <Droplets className="w-3.5 h-3.5" /> Marca de Agua
                </button>
                <button
                    onClick={() => setActiveTab('business')}
                    className={`cursor-pointer flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl whitespace-nowrap transition-all ${activeTab === 'business'
                        ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                        : 'text-gray-500 hover:text-gray-700 dark:text-slate-400'
                        }`}
                >
                    <Building2 className="w-3.5 h-3.5" /> Mi Empresa (.env)
                </button>
                <button
                    onClick={() => setActiveTab('customer')}
                    className={`cursor-pointer flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl whitespace-nowrap transition-all ${activeTab === 'customer'
                        ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                        : 'text-gray-500 hover:text-gray-700 dark:text-slate-400'
                        }`}
                >
                    <UserCheck className="w-3.5 h-3.5" /> Cliente & Factura
                </button>
                <button
                    onClick={() => setActiveTab('items')}
                    className={`cursor-pointer flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl whitespace-nowrap transition-all ${activeTab === 'items'
                        ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                        : 'text-gray-500 hover:text-gray-700 dark:text-slate-400'
                        }`}
                >
                    <PackagePlus className="w-3.5 h-3.5" /> Productos ({config.items.length})
                </button>
                <button
                    onClick={() => setActiveTab('notes')}
                    className={`cursor-pointer flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl whitespace-nowrap transition-all ${activeTab === 'notes'
                        ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                        : 'text-gray-500 hover:text-gray-700 dark:text-slate-400'
                        }`}
                >
                    <FileText className="w-3.5 h-3.5" /> Notas & Firmas
                </button>
            </div>

            {/* Rates Bar Banner */}
            <div className="mx-5 mt-4 p-3 bg-white-900 text-slate-100 rounded-2xl border border-gray-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs shadow-md">
                <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-indigo-400">Tasas del Día:</span>
                    <span className="bg-slate-800 px-2 py-0.5 rounded text-[11px] font-mono">
                        BCV: <strong className="text-emerald-400">Bs. {bcvRateVal ? bcvRateVal.toFixed(2) : config.bcvRate.toFixed(2)}</strong>
                    </span>
                    {usdtRateVal && (
                        <span className="bg-slate-800 px-2 py-0.5 rounded text-[11px] font-mono">
                            USDT: <strong className="text-amber-400">Bs. {usdtRateVal.toFixed(2)}</strong>
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-1.5">
                    {bcvRateVal && (
                        <button
                            onClick={() => onChange({ ...config, bcvRate: bcvRateVal })}
                            title="BCV"
                            className="cursor-pointer px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-bold transition-all shadow-sm"
                        >
                            Usar BCV
                        </button>
                    )}
                    {usdtRateVal && (
                        <button
                            onClick={() => onChange({ ...config, bcvRate: usdtRateVal })}
                            title="USDT"
                            className="cursor-pointer px-2 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[10px] font-bold transition-all shadow-sm"
                        >
                            Usar USDT
                        </button>
                    )}
                    <button
                        onClick={() => refetchRates()}
                        className={`cursor-pointer p-1 text-indigo-400 hover:text-indigo-600 transition-colors ${isFetchingRates ? 'animate-spin' : ''}`}
                        title="Refrescar tasas"
                    >
                        <RefreshCw className="w-4.5 h-4.5" />
                    </button>
                </div>
            </div>

            {/* Tab Body */}
            <div className="p-5 max-h-[75vh] overflow-y-auto custom-scrollbar space-y-5 text-sm">
                {/* --- TAB 1: MOTIVO & PAPEL --- */}
                {activeTab === 'style' && (
                    <div className="space-y-5">
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Formato de Papel</label>
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    onClick={() => onChange({ ...config, paperFormat: 'letter' })}
                                    className={`cursor-pointer p-3 rounded-xl border font-bold text-xs flex flex-col items-center gap-1 transition-all ${config.paperFormat === 'letter'
                                        ? 'border-indigo-600 bg-indigo-50/50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 ring-2 ring-indigo-500/20'
                                        : 'border-gray-200 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800/50'
                                        }`}
                                >
                                    <span>Formato Carta (Letter)</span>
                                    <span className="text-[10px] font-normal text-gray-400">215.9 x 279.4 mm</span>
                                </button>
                                <button
                                    onClick={() => onChange({ ...config, paperFormat: 'a4' })}
                                    className={`cursor-pointer p-3 rounded-xl border font-bold text-xs flex flex-col items-center gap-1 transition-all ${config.paperFormat === 'a4'
                                        ? 'border-indigo-600 bg-indigo-50/50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 ring-2 ring-indigo-500/20'
                                        : 'border-gray-200 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800/50'
                                        }`}
                                >
                                    <span>Formato A4</span>
                                    <span className="text-[10px] font-normal text-gray-400">210 x 297 mm</span>
                                </button>
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Motivo / Tema Visual</label>
                            <div className="grid grid-cols-2 gap-3">
                                {[
                                    { id: 'corporate', label: ' Corporativo', desc: 'Encabezado elegante con color sólido' },
                                    { id: 'modern', label: ' Moderno Minimal', desc: 'Bloques de contraste oscuro y líneas finas' },
                                    { id: 'classic', label: ' Talonario Clásico', desc: 'Bordes dobles tradicionales tipo talonario' },
                                    { id: 'creative', label: ' Branding Creativo', desc: 'Colores de marca y encabezado flexible' },
                                    { id: 'executive', label: 'Ejecutivo / Slate', desc: 'Encabezado sofisticado en pizarra oscura con acentos' },
                                    { id: 'fiscal', label: 'Comprobante Fiscal', desc: 'Cuadrícula formal SENIAT con cajas para emisor y receptor' }
                                ].map(theme => (
                                    <button
                                        key={theme.id}
                                        onClick={() => onChange({ ...config, theme: theme.id as InvoiceTheme })}
                                        className={`cursor-pointer p-3 rounded-xl border text-left transition-all ${config.theme === theme.id
                                            ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 ring-2 ring-indigo-500/20'
                                            : 'border-gray-200 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800/50 text-gray-700 dark:text-slate-300'
                                            }`}
                                    >
                                        <p className="font-bold text-xs">{theme.label}</p>
                                        <p className="text-[10px] text-gray-400 mt-1">{theme.desc}</p>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Color Principal de Marca</label>
                            <div className="flex items-center gap-2 flex-wrap mb-3">
                                {colorPresets.map(c => (
                                    <button
                                        key={c.hex}
                                        onClick={() => onChange({ ...config, primaryColor: c.hex })}
                                        className={`cursor-pointer w-7 h-7 rounded-full transition-transform ${config.primaryColor === c.hex ? 'scale-125 ring-2 ring-offset-2 ring-indigo-500' : 'hover:scale-110'
                                            }`}
                                        style={{ backgroundColor: c.hex }}
                                        title={c.name}
                                    />
                                ))}
                                <input
                                    type="color"
                                    value={config.primaryColor}
                                    onChange={(e) => onChange({ ...config, primaryColor: e.target.value })}
                                    className="w-8 h-8 rounded-lg cursor-pointer border border-gray-200"
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* --- TAB 2: MARCA DE AGUA --- */}
                {activeTab === 'watermark' && (
                    <div className="space-y-5">
                        <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-slate-800/50 rounded-xl border border-gray-200 dark:border-slate-800">
                            <div>
                                <p className="font-bold text-xs text-gray-900 dark:text-slate-100">Activar Marca de Agua</p>
                                <p className="text-[11px] text-gray-500">Muestra un texto de estado transparente al fondo</p>
                            </div>
                            <input
                                type="checkbox"
                                checked={config.watermark.enabled}
                                onChange={(e) => handleWatermarkChange('enabled', e.target.checked)}
                                className="w-5 h-5 accent-indigo-600 rounded cursor-pointer"
                            />
                        </div>

                        {config.watermark.enabled && (
                            <>
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Texto de la Marca de Agua</label>
                                    <input
                                        type="text"
                                        value={config.watermark.text}
                                        onChange={(e) => handleWatermarkChange('text', e.target.value.toUpperCase())}
                                        placeholder="Ej: PAGADO, ANULADO..."
                                        className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 font-bold uppercase"
                                    />
                                    <div className="flex gap-1.5 flex-wrap mt-2">
                                        {watermarkPresets.map(preset => (
                                            <button
                                                key={preset}
                                                onClick={() => handleWatermarkChange('text', preset)}
                                                className={`cursor-pointer px-2.5 py-1 text-[10px] font-bold rounded-lg border transition-colors ${config.watermark.text === preset
                                                    ? 'bg-indigo-600 text-white border-indigo-600'
                                                    : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200'
                                                    }`}
                                            >
                                                {preset}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">
                                            Opacidad ({(config.watermark.opacity * 100).toFixed(0)}%)
                                        </label>
                                        <input
                                            type="range"
                                            min="0.05"
                                            max="0.4"
                                            step="0.01"
                                            value={config.watermark.opacity}
                                            onChange={(e) => handleWatermarkChange('opacity', parseFloat(e.target.value))}
                                            className="cursor-pointer w-full accent-indigo-600"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">
                                            Ángulo ({config.watermark.angle}°)
                                        </label>
                                        <input
                                            type="range"
                                            min="-90"
                                            max="90"
                                            step="5"
                                            value={config.watermark.angle}
                                            onChange={(e) => handleWatermarkChange('angle', parseInt(e.target.value))}
                                            className="cursor-pointer w-full accent-indigo-600"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Color de Marca de Agua</label>
                                    <div className="flex items-center gap-2">
                                        {['#ef4444', '#3b82f6', '#10b981', '#6b7280', '#f59e0b', '#8b5cf6'].map(color => (
                                            <button
                                                key={color}
                                                onClick={() => handleWatermarkChange('color', color)}
                                                className={`cursor-pointer w-6 h-6 rounded-full border ${config.watermark.color === color ? 'ring-2 ring-offset-2 ring-indigo-500' : ''
                                                    }`}
                                                style={{ backgroundColor: color }}
                                            />
                                        ))}
                                        <input
                                            type="color"
                                            value={config.watermark.color}
                                            onChange={(e) => handleWatermarkChange('color', e.target.value)}
                                            className="w-7 h-7 rounded border cursor-pointer"
                                        />
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                )}

                {/* --- TAB 3: DATOS EMPRESA --- */}
                {activeTab === 'business' && (
                    <div className="space-y-4">
                        <div className="flex justify-between items-center bg-indigo-50/70 dark:bg-indigo-950/40 p-3 rounded-xl border border-indigo-100 dark:border-indigo-900">
                            <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-300">
                                <Sparkles className="w-4 h-4" />
                                <span className="text-xs font-bold">Datos cargados desde .env</span>
                            </div>
                            <button
                                onClick={onResetEnvDefaults}
                                className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-indigo-600 bg-white dark:bg-slate-800 rounded-lg shadow-sm border hover:bg-indigo-50"
                            >
                                <RotateCcw className="w-3 h-3" /> Restablecer .env
                            </button>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-600 dark:text-slate-400 mb-1">Nombre / Razón Social</label>
                            <input
                                type="text"
                                value={config.business.name}
                                onChange={(e) => handleBusinessChange('name', e.target.value)}
                                className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 font-medium"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-semibold text-gray-600 dark:text-slate-400 mb-1">RIF / Identificación</label>
                                <input
                                    type="text"
                                    value={config.business.rif}
                                    onChange={(e) => handleBusinessChange('rif', e.target.value)}
                                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 font-medium"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-gray-600 dark:text-slate-400 mb-1">Teléfono</label>
                                <input
                                    type="text"
                                    value={config.business.phone}
                                    onChange={(e) => handleBusinessChange('phone', e.target.value)}
                                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 font-medium"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-600 dark:text-slate-400 mb-1">Correo Electrónico</label>
                            <input
                                type="email"
                                value={config.business.email}
                                onChange={(e) => handleBusinessChange('email', e.target.value)}
                                className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 font-medium"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-600 dark:text-slate-400 mb-1">Dirección Física</label>
                            <textarea
                                rows={2}
                                value={config.business.address}
                                onChange={(e) => handleBusinessChange('address', e.target.value)}
                                className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 font-medium text-xs"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-600 dark:text-slate-400 mb-1">Logo de la Empresa</label>
                            <div className="flex items-center gap-3">
                                {config.business.logoUrl && (
                                    <img src={config.business.logoUrl} alt="Logo" className="h-10 w-auto object-contain rounded border p-1" />
                                )}
                                <label className="flex items-center gap-1.5 px-3 py-2 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 text-xs font-bold rounded-xl cursor-pointer">
                                    <Upload className="w-3.5 h-3.5" /> Subir Imagen Logo
                                    <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                                </label>
                            </div>
                        </div>
                    </div>
                )}

                {/* --- TAB 4: CLIENTE & FACTURA --- */}
                {activeTab === 'customer' && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-semibold text-gray-600 dark:text-slate-400 mb-1">N° de Factura</label>
                                <input
                                    type="text"
                                    value={config.invoiceNumber}
                                    onChange={(e) => onChange({ ...config, invoiceNumber: e.target.value })}
                                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 font-bold"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-gray-600 dark:text-slate-400 mb-1">N° de Control (Opcional)</label>
                                <input
                                    type="text"
                                    value={config.controlNumber || ''}
                                    onChange={(e) => onChange({ ...config, controlNumber: e.target.value })}
                                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-semibold text-gray-600 dark:text-slate-400 mb-1">Fecha Emisión</label>
                                <input
                                    type="date"
                                    value={config.issueDate}
                                    onChange={(e) => onChange({ ...config, issueDate: e.target.value })}
                                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-gray-600 dark:text-slate-400 mb-1">Vencimiento (Opcional)</label>
                                <input
                                    type="date"
                                    value={config.dueDate || ''}
                                    onChange={(e) => onChange({ ...config, dueDate: e.target.value })}
                                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700"
                                />
                            </div>
                        </div>

                        <hr className="border-gray-200 dark:border-slate-800 my-2" />

                        {/* Buscador / Selector de Cliente de Alta UX */}
                        <div ref={customerDropdownRef} className="relative bg-indigo-50/70 dark:bg-slate-800/80 p-3 rounded-xl border border-indigo-100 dark:border-slate-700 space-y-1.5 shadow-sm">
                            <div className="flex items-center justify-between text-xs font-bold text-indigo-700 dark:text-indigo-300">
                                <span className="flex items-center gap-1.5">
                                    <Search className="w-3.5 h-3.5" /> Buscar Cliente en Base de Datos
                                </span>
                                {config.customer.name && (
                                    <span className="text-[10px] text-emerald-700 dark:text-emerald-300 font-extrabold bg-emerald-100 dark:bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-800 flex items-center gap-1">
                                        <Check className="w-3 h-3" /> Cargado
                                    </span>
                                )}
                            </div>

                            <div className="relative">
                                <input
                                    type="text"
                                    placeholder="Escribe cédula, RIF, nombre o teléfono para buscar..."
                                    value={customerSearch}
                                    onFocus={() => { if (customerSearch.trim()) setIsCustomerOpen(true); }}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setCustomerSearch(val);
                                        setIsCustomerOpen(val.trim().length > 0);
                                    }}
                                    className="w-full pl-9 pr-8 py-2 border rounded-xl dark:bg-slate-900 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-inner"
                                />
                                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                {customerSearch && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setCustomerSearch('');
                                            setIsCustomerOpen(false);
                                        }}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                    </button>
                                )}
                            </div>

                            {/* Dropdown flotante con resultados */}
                            {isCustomerOpen && (
                                <div className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl max-h-56 overflow-y-auto custom-scrollbar p-1.5">
                                    <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 mb-1">
                                        Clientes Encontrados ({filteredCustomers?.length || 0})
                                    </div>
                                    {filteredCustomers && filteredCustomers.length > 0 ? (
                                        filteredCustomers.map((cust: any) => (
                                            <button
                                                key={cust.id}
                                                type="button"
                                                onClick={() => {
                                                    onChange({
                                                        ...config,
                                                        customer: {
                                                            name: cust.name || '',
                                                            cedula: cust.cedula?.toString() || '',
                                                            phone: cust.phone || '',
                                                            address: cust.address || '',
                                                            email: cust.email || ''
                                                        }
                                                    });
                                                    setCustomerSearch(`${cust.name} (${cust.cedula ? `CI: ${cust.cedula}` : 'Sin CI'})`);
                                                    setIsCustomerOpen(false);
                                                }}
                                                className="cursor-pointer w-full text-left px-3 py-2 hover:bg-indigo-50 dark:hover:bg-slate-800 rounded-lg text-xs transition-colors flex justify-between items-center group border-b border-gray-50 dark:border-slate-800/40 last:border-none"
                                            >
                                                <div>
                                                    <p className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                                                        {cust.name}
                                                    </p>
                                                    <p className="text-[10px] text-slate-500 font-mono">
                                                        {cust.cedula ? `CI/RIF: ${cust.cedula}` : 'Sin CI'} • Tel: {cust.phone || 'N/A'}
                                                    </p>
                                                </div>
                                                <span className="text-[10px] text-indigo-600 font-bold bg-indigo-100 dark:bg-indigo-950 px-2 py-0.5 rounded group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                                                    Seleccionar
                                                </span>
                                            </button>
                                        ))
                                    ) : (
                                        <div className="p-3 text-center text-xs text-slate-400 italic">
                                            No se encontraron clientes que coincidan con "{customerSearch}"
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-600 dark:text-slate-400 mb-1">Nombre / Razón Social Cliente</label>
                            <input
                                type="text"
                                value={config.customer.name}
                                onChange={(e) => handleCustomerChange('name', e.target.value)}
                                className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 font-medium"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-semibold text-gray-600 dark:text-slate-400 mb-1">CI / RIF Cliente</label>
                                <input
                                    type="text"
                                    value={config.customer.cedula}
                                    onChange={(e) => handleCustomerChange('cedula', e.target.value)}
                                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-gray-600 dark:text-slate-400 mb-1">Teléfono Cliente</label>
                                <input
                                    type="text"
                                    value={config.customer.phone}
                                    onChange={(e) => handleCustomerChange('phone', e.target.value)}
                                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-600 dark:text-slate-400 mb-1">Dirección Cliente</label>
                            <input
                                type="text"
                                value={config.customer.address}
                                onChange={(e) => handleCustomerChange('address', e.target.value)}
                                className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700"
                            />
                        </div>
                    </div>
                )}

                {/* --- TAB 5: PRODUCTOS --- */}
                {activeTab === 'items' && (
                    <div className="space-y-4">
                        {/* Buscador / Selector de Producto de Alta UX */}
                        <div ref={productDropdownRef} className="relative bg-indigo-50/70 dark:bg-slate-800/80 p-3 rounded-xl border border-indigo-100 dark:border-slate-700 space-y-1.5 shadow-sm">
                            <div className="flex items-center justify-between text-xs font-bold text-indigo-700 dark:text-indigo-300">
                                <span className="flex items-center gap-1.5">
                                    <Search className="w-3.5 h-3.5" /> Buscar Producto en Inventario
                                </span>
                                {newItem.description && (
                                    <span className="text-[10px] text-indigo-700 dark:text-indigo-300 font-extrabold bg-indigo-100 dark:bg-indigo-950 px-2 py-0.5 rounded-full border border-indigo-300 dark:border-indigo-800 flex items-center gap-1">
                                        <Check className="w-3 h-3" /> Producto Seleccionado
                                    </span>
                                )}
                            </div>

                            <div className="relative">
                                <input
                                    type="text"
                                    placeholder="Escribe nombre de producto o código de barras..."
                                    value={productSearch}
                                    onFocus={() => { if (productSearch.trim()) setIsProductOpen(true); }}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setProductSearch(val);
                                        setIsProductOpen(val.trim().length > 0);
                                    }}
                                    className="w-full pl-9 pr-8 py-2 border rounded-xl dark:bg-slate-900 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-inner"
                                />
                                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                {productSearch && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setProductSearch('');
                                            setIsProductOpen(false);
                                        }}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                    </button>
                                )}
                            </div>

                            {/* Dropdown flotante con resultados */}
                            {isProductOpen && (
                                <div className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl max-h-56 overflow-y-auto custom-scrollbar p-1.5">
                                    <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 mb-1">
                                        Productos Encontrados ({filteredProducts?.length || 0})
                                    </div>
                                    {filteredProducts && filteredProducts.length > 0 ? (
                                        filteredProducts.map((prod: any) => {
                                            const priceNormal = Number(prod.price_usd || prod.price || 0);
                                            const priceOffer = Number(prod.offer_price_usd || 0);
                                            const hasOffer = priceOffer > 0 && priceOffer < priceNormal;

                                            const selectProduct = (price: number) => {
                                                setNewItem({
                                                    code: prod.barcode || prod.code || `PROD-${prod.id}`,
                                                    description: prod.name || '',
                                                    quantity: 1,
                                                    unitPriceUsd: price
                                                });
                                                setProductSearch(prod.name);
                                                setIsProductOpen(false);
                                            };

                                            return (
                                                <div
                                                    key={prod.id}
                                                    className="px-3 py-2 hover:bg-indigo-50/60 dark:hover:bg-slate-800 rounded-lg text-xs transition-colors border-b border-gray-50 dark:border-slate-800/40 last:border-none"
                                                >
                                                    <p className="font-bold text-slate-900 dark:text-slate-100 mb-0.5">
                                                        {prod.name}
                                                    </p>
                                                    <p className="text-[10px] text-slate-500 font-mono mb-1.5">
                                                        Cód: {prod.barcode || prod.code || 'N/A'} • Stock: {prod.stock_quantity ?? 'N/A'}
                                                    </p>
                                                    <div className="flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => selectProduct(priceNormal)}
                                                            className="cursor-pointer text-[11px] font-black text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950 px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-all"
                                                            title="Usar precio normal"
                                                        >
                                                            Precio: ${priceNormal.toFixed(2)}
                                                        </button>
                                                        {hasOffer && (
                                                            <button
                                                                type="button"
                                                                onClick={() => selectProduct(priceOffer)}
                                                                className="cursor-pointer text-[11px] font-black text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950 px-2.5 py-1 rounded-lg border border-amber-200 dark:border-amber-800 hover:bg-amber-500 hover:text-white hover:border-amber-500 transition-all"
                                                                title="Usar precio oferta"
                                                            >
                                                                Oferta: ${priceOffer.toFixed(2)}
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })
                                    ) : (
                                        <div className="p-3 text-center text-xs text-slate-400 italic">
                                            No se encontraron productos que coincidan con "{productSearch}"
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* New Item Form */}
                        <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-slate-700 space-y-2">
                            <p className="text-xs font-bold text-gray-700 dark:text-slate-300">Añadir Renglón a la Factura</p>
                            <div className="grid grid-cols-3 gap-2">
                                <input
                                    type="text"
                                    placeholder="Código"
                                    value={newItem.code}
                                    onChange={(e) => setNewItem({ ...newItem, code: e.target.value })}
                                    className="px-2.5 py-1.5 border rounded-lg text-xs dark:bg-slate-900"
                                />
                                <input
                                    type="text"
                                    placeholder="Descripción del producto *"
                                    value={newItem.description}
                                    onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                                    className="col-span-2 px-2.5 py-1.5 border rounded-lg text-xs dark:bg-slate-900"
                                />
                            </div>
                            <div className="grid grid-cols-3 gap-2 items-center">
                                <div>
                                    <span className="text-[10px] text-gray-400 font-bold uppercase">Cant</span>
                                    <input
                                        type="number"
                                        min="1"
                                        value={newItem.quantity}
                                        onChange={(e) => setNewItem({ ...newItem, quantity: parseInt(e.target.value) || 1 })}
                                        className="w-full px-2.5 py-1.5 border rounded-lg text-xs dark:bg-slate-900"
                                    />
                                </div>
                                <div>
                                    <span className="text-[10px] text-gray-400 font-bold uppercase">Precio ($)</span>
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={newItem.unitPriceUsd}
                                        onChange={(e) => setNewItem({ ...newItem, unitPriceUsd: parseFloat(e.target.value) || 0 })}
                                        className="w-full px-2.5 py-1.5 border rounded-lg text-xs dark:bg-slate-900 font-bold"
                                    />
                                </div>
                                <div className="pt-4">
                                    <button
                                        onClick={handleAddItem}
                                        title="Agregar a la Factura"
                                        className="w-full flex items-center justify-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow transition-all cursor-pointer"
                                    >
                                        <Plus className="w-3.5 h-3.5" /> Agregar
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Items Table */}
                        <div className="space-y-2">
                            <label className="block text-xs font-bold uppercase text-gray-500">Renglones ({config.items.length})</label>
                            {config.items.length === 0 ? (
                                <p className="text-xs text-gray-400 italic text-center py-4">No hay ítems agregados aún</p>
                            ) : (
                                <div className="space-y-1.5 max-h-48 overflow-y-auto custom-scrollbar">
                                    {config.items.map((item) => (
                                        <div key={item.id} className="flex items-center justify-between p-2.5 bg-white dark:bg-slate-800 border rounded-xl text-xs">
                                            <div className="flex-1 pr-2">
                                                <p className="font-bold text-gray-800 dark:text-slate-200">{item.description}</p>
                                                <p className="text-[10px] text-gray-400">
                                                    {item.quantity} x ${item.unitPriceUsd.toFixed(2)} = <span className="font-bold text-indigo-600">${(item.quantity * item.unitPriceUsd).toFixed(2)}</span>
                                                </p>
                                            </div>
                                            <button
                                                onClick={() => handleRemoveItem(item.id)}
                                                className="cursor-pointer p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Rates & Taxes */}
                        <div className="space-y-3 pt-3 border-t border-gray-200 dark:border-slate-800">
                            <div>
                                <div className="flex items-center justify-between mb-1.5">
                                    <label className="block text-[11px] font-bold text-gray-700 dark:text-slate-300 uppercase">
                                        Impuesto al Valor Agregado (IVA)
                                    </label>
                                    <span className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400">
                                        {config.taxRatePercent}%
                                    </span>
                                </div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                    <button
                                        type="button"
                                        onClick={() => onChange({ ...config, taxRatePercent: 16 })}
                                        className={`cursor-pointer px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${config.taxRatePercent === 16
                                                ? 'bg-indigo-600 text-white shadow-sm'
                                                : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-gray-200'
                                            }`}
                                    >
                                        IVA 16% (General)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onChange({ ...config, taxRatePercent: 8 })}
                                        className={`cursor-pointer px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${config.taxRatePercent === 8
                                                ? 'bg-indigo-600 text-white shadow-sm'
                                                : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-gray-200'
                                            }`}
                                    >
                                        IVA 8% (Reducido)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onChange({ ...config, taxRatePercent: 0 })}
                                        className={`cursor-pointer px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${config.taxRatePercent === 0
                                                ? 'bg-emerald-600 text-white shadow-sm'
                                                : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-gray-200'
                                            }`}
                                    >
                                        Exento (0%)
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-2.5 pt-1">
                                <div>
                                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">% IVA Libre</label>
                                    <input
                                        type="number"
                                        min="0"
                                        max="100"
                                        value={config.taxRatePercent}
                                        onChange={(e) => onChange({ ...config, taxRatePercent: parseFloat(e.target.value) || 0 })}
                                        className="w-full px-2.5 py-1.5 border rounded-lg text-xs font-bold dark:bg-slate-900"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Delivery ($)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.5"
                                        value={config.deliveryFeeUsd}
                                        onChange={(e) => onChange({ ...config, deliveryFeeUsd: parseFloat(e.target.value) || 0 })}
                                        className="w-full px-2.5 py-1.5 border rounded-lg text-xs font-bold dark:bg-slate-900"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Tasa BCV</label>
                                    <input
                                        type="number"
                                        min="1"
                                        step="0.01"
                                        value={config.bcvRate}
                                        onChange={(e) => onChange({ ...config, bcvRate: parseFloat(e.target.value) || 1 })}
                                        className="w-full px-2.5 py-1.5 border rounded-lg text-xs font-bold text-emerald-600 dark:bg-slate-900"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* --- TAB 6: NOTAS & FIRMAS --- */}
                {activeTab === 'notes' && (
                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs font-semibold text-gray-600 dark:text-slate-400 mb-1">Datos de Pago / Cuentas Bancarias</label>
                            <textarea
                                rows={2}
                                value={config.paymentMethodInfo || ''}
                                onChange={(e) => onChange({ ...config, paymentMethodInfo: e.target.value })}
                                placeholder="Ej: Pago Móvil: Banesco 0414-0000000 RIF: J-00000000-0"
                                className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 text-xs"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-600 dark:text-slate-400 mb-1">Observaciones / Notas de la Factura</label>
                            <textarea
                                rows={2}
                                value={config.notes || ''}
                                onChange={(e) => onChange({ ...config, notes: e.target.value })}
                                placeholder="Ej: Mercancía revisada en buen estado."
                                className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 text-xs"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-600 dark:text-slate-400 mb-1">Pie de Página / Términos</label>
                            <input
                                type="text"
                                value={config.terms || ''}
                                onChange={(e) => onChange({ ...config, terms: e.target.value })}
                                placeholder="Ej: Gracias por su preferencia"
                                className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 text-xs"
                            />
                        </div>

                        <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-slate-800/50 rounded-xl border border-gray-200 dark:border-slate-800">
                            <div>
                                <p className="font-bold text-xs text-gray-900 dark:text-slate-100">Mostrar Renglones de Firma</p>
                                <p className="text-[11px] text-gray-500">Añade líneas de "Emisor" y "Cliente"</p>
                            </div>
                            <input
                                type="checkbox"
                                checked={config.showSignatures}
                                onChange={(e) => onChange({ ...config, showSignatures: e.target.checked })}
                                className="w-5 h-5 accent-indigo-600 rounded cursor-pointer"
                            />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
