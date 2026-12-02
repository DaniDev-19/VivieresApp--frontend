"use client";

import React, { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Building2, CreditCard, Truck, Save, Loader2, ImagePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";
import { getImageUrl } from "@/lib/utils";
import { BusinessConfig, useBusinessConfig } from "@/hooks/useBusinessConfig";
import { useAuthStore } from "@/store/authStore";

export function BusinessConfigForm() {
    const user = useAuthStore((s) => s.user);
    const isAdmin = user?.role === "admin";
    const queryClient = useQueryClient();
    const { config } = useBusinessConfig();

    const [form, setForm] = useState<BusinessConfig>(config);
    const [isUploadingLogo, setIsUploadingLogo] = useState(false);
    const isDirtyRef = useRef(false);

    useEffect(() => {
        if (!isDirtyRef.current) {
            setForm(config);
        }
    }, [config]);

    const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        try {
            setIsUploadingLogo(true);
            isDirtyRef.current = true;
            const fd = new FormData();
            fd.append("file", file);
            const { data } = await api.post("/uploads/image", fd, {
                headers: { "Content-Type": "multipart/form-data" },
            });
            const nextForm: BusinessConfig = {
                ...form,
                business_info: { ...form.business_info, logo_url: data.url },
            };
            setForm(nextForm);
            const saved = (await api.put("/settings/business-config", nextForm)).data as BusinessConfig;
            isDirtyRef.current = false;
            setForm(saved);
            queryClient.setQueryData(["public-config"], saved);
            queryClient.invalidateQueries({ queryKey: ["public-config"] });
            toast.success("Logo subido y guardado correctamente");
        } catch (err: any) {
            toast.error(err?.response?.data?.detail || "Error al subir logo");
        } finally {
            setIsUploadingLogo(false);
        }
    };

    const handleRemoveLogo = async () => {
        try {
            isDirtyRef.current = true;
            const nextForm: BusinessConfig = {
                ...form,
                business_info: { ...form.business_info, logo_url: "" },
            };
            setForm(nextForm);
            const saved = (await api.put("/settings/business-config", nextForm)).data as BusinessConfig;
            isDirtyRef.current = false;
            setForm(saved);
            queryClient.setQueryData(["public-config"], saved);
            queryClient.invalidateQueries({ queryKey: ["public-config"] });
            toast.success("Logo eliminado correctamente");
        } catch (err: any) {
            toast.error(err?.response?.data?.detail || "Error al eliminar logo");
        }
    };

    const saveMutation = useMutation({
        mutationFn: async (payload: BusinessConfig) => {
            const { data } = await api.put("/settings/business-config", payload);
            return data as BusinessConfig;
        },
        onSuccess: (data) => {
            isDirtyRef.current = false;
            setForm(data);
            queryClient.setQueryData(["public-config"], data);
            queryClient.invalidateQueries({ queryKey: ["public-config"] });
            toast.success("Configuración del negocio guardada en base de datos");
        },
        onError: (err: any) => {
            toast.error(err?.response?.data?.detail || "Error al guardar configuración");
        },
    });

    if (!isAdmin) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        saveMutation.mutate(form);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            {/* Datos del Negocio */}
            <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-6">
                <div className="mb-4 flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-indigo-600" />
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        Datos del Negocio
                    </h3>
                </div>
                <p className="mb-5 text-xs text-gray-500 sm:text-sm">
                    Esta información se muestra en tus tickets, comprobantes, reportes PDF y tienda web.
                </p>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-300">Nombre Comercial</label>
                        <input
                            type="text"
                            value={form.business_info.name}
                            onChange={(e) => setForm({ ...form, business_info: { ...form.business_info, name: e.target.value } })}
                            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                            required
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-300">RIF</label>
                        <input
                            type="text"
                            value={form.business_info.rif}
                            onChange={(e) => setForm({ ...form, business_info: { ...form.business_info, rif: e.target.value } })}
                            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-300">Teléfono / WhatsApp</label>
                        <input
                            type="text"
                            value={form.business_info.phone}
                            onChange={(e) => setForm({ ...form, business_info: { ...form.business_info, phone: e.target.value } })}
                            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-300">Correo Electrónico</label>
                        <input
                            type="email"
                            value={form.business_info.email}
                            onChange={(e) => setForm({ ...form, business_info: { ...form.business_info, email: e.target.value } })}
                            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                        />
                    </div>
                    <div className="sm:col-span-2">
                        <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-300">Dirección Fiscal</label>
                        <input
                            type="text"
                            value={form.business_info.address}
                            onChange={(e) => setForm({ ...form, business_info: { ...form.business_info, address: e.target.value } })}
                            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-300">Eslogan / Descripción</label>
                        <input
                            type="text"
                            value={form.business_info.description}
                            onChange={(e) => setForm({ ...form, business_info: { ...form.business_info, description: e.target.value } })}
                            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-300">Instagram</label>
                        <input
                            type="text"
                            value={form.business_info.instagram}
                            onChange={(e) => setForm({ ...form, business_info: { ...form.business_info, instagram: e.target.value } })}
                            placeholder="@tu_negocio"
                            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                        />
                    </div>
                    <div className="sm:col-span-2">
                        <label className="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-gray-300">
                            Logo de la Tienda (Aparece en el Afiche QR y Tickets)
                        </label>
                        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-gray-300 bg-gray-50/70 p-3 dark:border-gray-700 dark:bg-gray-800/40">
                            {form.business_info.logo_url ? (
                                <img
                                    src={getImageUrl(form.business_info.logo_url) || ""}
                                    alt="Logo tienda"
                                    className="h-14 w-14 rounded-xl border border-gray-200 bg-white object-contain p-1 dark:border-gray-700"
                                />
                            ) : (
                                <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-400 dark:border-gray-700 dark:bg-gray-800">
                                    <ImagePlus className="h-5 w-5" />
                                </div>
                            )}
                            <div className="flex flex-wrap items-center gap-2">
                                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 transition-colors">
                                    {isUploadingLogo ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />}
                                    {isUploadingLogo ? "Subiendo..." : "Subir Logo"}
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleLogoUpload}
                                        className="hidden"
                                        disabled={isUploadingLogo}
                                    />
                                </label>
                                {form.business_info.logo_url && (
                                    <button
                                        type="button"
                                        onClick={handleRemoveLogo}
                                        className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-100 cursor-pointer dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                        Quitar
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                    <div className="sm:col-span-2">
                        <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-300">
                            Ubicación en Google Maps (Enlace de inserción / Embed o código Iframe)
                        </label>
                        <input
                            type="text"
                            value={form.business_info.maps_embed_url || ""}
                            onChange={(e) => {
                                let val = e.target.value.trim();
                                const iframeMatch = val.match(/src=["'](https:[^"']+)["']/i);
                                if (iframeMatch && iframeMatch[1]) {
                                    val = iframeMatch[1];
                                }
                                setForm({ ...form, business_info: { ...form.business_info, maps_embed_url: val } });
                            }}
                            placeholder="https://www.google.com/maps/embed?pb=... o pega el código <iframe> completo"
                            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2  outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white font-mono text-xs"
                        />
                        <p className="mt-1 text-[11px] text-gray-400">
                            En Google Maps, busca tu tienda, haz clic en <strong>Compartir &gt; Insertar un mapa</strong> y pega el código o URL aquí. Tus clientes podrán ver el mapa y tocar para abrir la ruta directamente en su GPS.
                        </p>
                    </div>
                </div>
            </div>

            {/* Métodos de Pago (Autopago Web y QR) */}
            <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-6">
                <div className="mb-4 flex items-center gap-2">
                    <CreditCard className="h-5 w-5 text-indigo-600" />
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        Métodos de Pago (Autopago Web y Fichas QR)
                    </h3>
                </div>
                <p className="mb-5 text-xs text-gray-500 sm:text-sm">
                    Deja vacío el campo &quot;Info visible en autopago&quot; de cualquier método si deseas ocultarlo en la tienda web.
                </p>

                <div className="grid gap-4 md:grid-cols-2">
                    {/* Pago Móvil */}
                    <div className="space-y-2.5 rounded-xl border border-gray-100 bg-gray-50/70 p-4 dark:border-gray-800 dark:bg-gray-800/40">
                        <h4 className="text-sm font-bold text-gray-800 dark:text-gray-100">Pago Móvil</h4>
                        <div className="grid grid-cols-2 gap-2">
                            <input
                                type="text"
                                placeholder="Código Banco (0102)"
                                value={form.payment_methods.pago_movil.banco}
                                onChange={(e) => setForm({ ...form, payment_methods: { ...form.payment_methods, pago_movil: { ...form.payment_methods.pago_movil, banco: e.target.value } } })}
                                className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                            />
                            <input
                                type="text"
                                placeholder="Teléfono QR"
                                value={form.payment_methods.pago_movil.telefono}
                                onChange={(e) => setForm({ ...form, payment_methods: { ...form.payment_methods, pago_movil: { ...form.payment_methods.pago_movil, telefono: e.target.value } } })}
                                className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                            />
                            <input
                                type="text"
                                placeholder="C.I. / RIF QR"
                                value={form.payment_methods.pago_movil.rif_ci}
                                onChange={(e) => setForm({ ...form, payment_methods: { ...form.payment_methods, pago_movil: { ...form.payment_methods.pago_movil, rif_ci: e.target.value } } })}
                                className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                            />
                            <input
                                type="text"
                                placeholder="Titular QR"
                                value={form.payment_methods.pago_movil.nombre}
                                onChange={(e) => setForm({ ...form, payment_methods: { ...form.payment_methods, pago_movil: { ...form.payment_methods.pago_movil, nombre: e.target.value } } })}
                                className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                            />
                        </div>
                        <input
                            type="text"
                            placeholder="Info visible en autopago (ej. 0414-0000000 • Banesco)"
                            value={form.payment_methods.pago_movil.info}
                            onChange={(e) => setForm({ ...form, payment_methods: { ...form.payment_methods, pago_movil: { ...form.payment_methods.pago_movil, info: e.target.value } } })}
                            className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                        />
                        <input
                            type="text"
                            placeholder="Dato extra autopago (ej. RIF: J-00000000-0)"
                            value={form.payment_methods.pago_movil.extra}
                            onChange={(e) => setForm({ ...form, payment_methods: { ...form.payment_methods, pago_movil: { ...form.payment_methods.pago_movil, extra: e.target.value } } })}
                            className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                        />
                    </div>

                    {/* Binance */}
                    <div className="space-y-2.5 rounded-xl border border-gray-100 bg-gray-50/70 p-4 dark:border-gray-800 dark:bg-gray-800/40">
                        <h4 className="text-sm font-bold text-gray-800 dark:text-gray-100">Binance Pay</h4>
                        <input
                            type="text"
                            placeholder="Binance Pay ID (para QR)"
                            value={form.payment_methods.binance.pay_id}
                            onChange={(e) => setForm({ ...form, payment_methods: { ...form.payment_methods, binance: { ...form.payment_methods.binance, pay_id: e.target.value } } })}
                            className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                        />
                        <input
                            type="text"
                            placeholder="Info visible en autopago (ej. ID: 12345678)"
                            value={form.payment_methods.binance.info}
                            onChange={(e) => setForm({ ...form, payment_methods: { ...form.payment_methods, binance: { ...form.payment_methods.binance, info: e.target.value } } })}
                            className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                        />
                        <input
                            type="text"
                            placeholder="Dato extra autopago (ej. Correo: usuario@binance.com)"
                            value={form.payment_methods.binance.extra}
                            onChange={(e) => setForm({ ...form, payment_methods: { ...form.payment_methods, binance: { ...form.payment_methods.binance, extra: e.target.value } } })}
                            className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                        />
                    </div>

                    {/* Zelle */}
                    <div className="space-y-2.5 rounded-xl border border-gray-100 bg-gray-50/70 p-4 dark:border-gray-800 dark:bg-gray-800/40">
                        <h4 className="text-sm font-bold text-gray-800 dark:text-gray-100">Zelle</h4>
                        <input
                            type="text"
                            placeholder="Info visible en autopago (correo o teléfono)"
                            value={form.payment_methods.zelle.info}
                            onChange={(e) => setForm({ ...form, payment_methods: { ...form.payment_methods, zelle: { ...form.payment_methods.zelle, info: e.target.value } } })}
                            className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                        />
                        <input
                            type="text"
                            placeholder="Beneficiario (Dato extra)"
                            value={form.payment_methods.zelle.extra}
                            onChange={(e) => setForm({ ...form, payment_methods: { ...form.payment_methods, zelle: { ...form.payment_methods.zelle, extra: e.target.value } } })}
                            className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                        />
                    </div>

                    {/* Zinli / PayPal / AirTM */}
                    <div className="space-y-2.5 rounded-xl border border-gray-100 bg-gray-50/70 p-4 dark:border-gray-800 dark:bg-gray-800/40">
                        <h4 className="text-sm font-bold text-gray-800 dark:text-gray-100">Zinli / PayPal / AirTM</h4>
                        <input
                            type="text"
                            placeholder="Info Zinli autopago (correo)"
                            value={form.payment_methods.zinli.info}
                            onChange={(e) => setForm({ ...form, payment_methods: { ...form.payment_methods, zinli: { ...form.payment_methods.zinli, info: e.target.value, correo: e.target.value } } })}
                            className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                        />
                        <div className="grid grid-cols-2 gap-2">
                            <input
                                type="text"
                                placeholder="Correo PayPal (QR)"
                                value={form.payment_methods.paypal.correo}
                                onChange={(e) => setForm({ ...form, payment_methods: { ...form.payment_methods, paypal: { correo: e.target.value } } })}
                                className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                            />
                            <input
                                type="text"
                                placeholder="Correo AirTM (QR)"
                                value={form.payment_methods.airtm.correo}
                                onChange={(e) => setForm({ ...form, payment_methods: { ...form.payment_methods, airtm: { correo: e.target.value } } })}
                                className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Tarifas de Delivery */}
            <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-6">
                <div className="mb-4 flex items-center gap-2">
                    <Truck className="h-5 w-5 text-indigo-600" />
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        Tarifas de Delivery (Autopago Web)
                    </h3>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-300">Delivery Estándar (USD)</label>
                        <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={form.delivery_fees.std_fee}
                            onChange={(e) => setForm({ ...form, delivery_fees: { ...form.delivery_fees, std_fee: parseFloat(e.target.value) || 0 } })}
                            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-300">Delivery Nocturno / Lejano (USD)</label>
                        <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={form.delivery_fees.ext_fee}
                            onChange={(e) => setForm({ ...form, delivery_fees: { ...form.delivery_fees, ext_fee: parseFloat(e.target.value) || 0 } })}
                            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                        />
                    </div>
                </div>
            </div>

            <div className="flex justify-end">
                <button
                    type="submit"
                    disabled={saveMutation.isPending}
                    className="cursor-pointer flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/20 hover:bg-indigo-700 disabled:opacity-50 transition-all"
                >
                    {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    <span>{saveMutation.isPending ? "Guardando..." : "Guardar Configuración del Negocio"}</span>
                </button>
            </div>
        </form>
    );
}
