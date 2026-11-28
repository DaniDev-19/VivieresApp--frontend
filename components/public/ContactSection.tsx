"use client";

import React from "react";
import {
    MessageCircle,
    Instagram,
    Twitter,
    Mail,
    MapPin,
    Clock,
    ExternalLink
} from "lucide-react";
import { motion } from "framer-motion";
import { formatWhatsAppLink } from "@/lib/utils";
import { useBusinessConfig } from "@/hooks/useBusinessConfig";

export function ContactSection() {
    const { config } = useBusinessConfig();
    const biz = config.business_info;

    const phone = biz?.phone || process.env.NEXT_PUBLIC_BUSINESS_PHONE || "+58 416-7659711";
    const address = biz?.address || process.env.NEXT_PUBLIC_BUSINESS_ADDRESS || "Ubicación de la tienda";
    const email = biz?.email || process.env.NEXT_PUBLIC_BUSINESS_EMAIL || "contacto@viveresapp.com";
    const ig = biz?.instagram || process.env.NEXT_PUBLIC_BUSINESS_IG || "";
    
    // Extraer URL limpia si el usuario guardó un <iframe src="...">
    const rawMapUrl = biz?.maps_embed_url || "https://www.google.com/maps/embed?pb=!1m13!1m8!1m3!1d3922.0117771239097!2d-71.6229949!3d10.5782509!3m2!1i1024!2i768!4f13.1!3m2!1m1!2zMTDCsDM0JzQxLjciTiA3McKwMzcnMjIuOCJX!5e0!3m2!1ses!2sve!4v1766962895880!5m2!1ses!2sve";
    const iframeSrcMatch = rawMapUrl.match(/src=["'](https:[^"']+)["']/i);
    const mapUrl = iframeSrcMatch ? iframeSrcMatch[1] : rawMapUrl;
    
    // Link directo a Google Maps para navegación GPS en móvil
    const googleMapsDirectUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${biz?.name || "Tienda"} ${address}`)}`;

    const socialLinks = [
        {
            name: "WhatsApp",
            icon: (props: React.SVGProps<SVGSVGElement>) => (
                <svg {...props} viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                </svg>
            ),
            href: formatWhatsAppLink(phone, "Hola, me gustaría obtener más información sobre sus productos."),
            color: "bg-[#25D366]",
            label: phone,
        },
        ...(ig ? [{
            name: "Instagram",
            icon: (props: React.SVGProps<SVGSVGElement>) => (
                <Instagram {...props} />
            ),
            href: `https://instagram.com/${ig.replace(/^@/, '')}`,
            color: "bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600",
            label: ig,
        }] : []),
        ...(email ? [{
            name: "Correo",
            icon: (props: React.SVGProps<SVGSVGElement>) => (
                <Mail {...props} />
            ),
            href: `mailto:${email}`,
            color: "bg-indigo-600",
            label: email,
        }] : []),
    ];
    return (
        <section className="bg-white dark:bg-gray-900 py-16 md:py-24 border-t border-gray-100 dark:border-gray-800">
            <div className="container mx-auto px-4">
                <div className="flex flex-col lg:flex-row gap-16">
                    {/* Contact Info */}
                    <div className="w-full lg:w-1/2 space-y-8">
                        <div className="space-y-4">
                            <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-white">
                                Contáctanos
                            </h2>
                            <p className="text-gray-500 dark:text-gray-400 text-lg max-w-md">
                                Estamos aquí para atenderte. Escríbenos por cualquiera de nuestros canales oficiales.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {socialLinks.map((link) => (
                                <motion.a
                                    key={link.name}
                                    href={link.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    whileHover={{ scale: 1.02, y: -2 }}
                                    className="flex items-center gap-4 p-4 rounded-2xl bg-gray-50 dark:bg-gray-800 hover:shadow-lg transition-all group"
                                >
                                    <div className={`p-3 rounded-xl text-white ${link.color} shadow-sm group-hover:shadow-md transition-shadow`}>
                                        <link.icon className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <span className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                                            {link.name}
                                        </span>
                                        <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                                            {link.label}
                                        </span>
                                    </div>
                                </motion.a>
                            ))}
                        </div>

                        <div className="space-y-4 p-6 rounded-3xl bg-indigo-50 dark:bg-indigo-900/10 border border-indigo-100 dark:border-indigo-900/30">
                            <div className="flex items-start gap-4">
                                <div className="p-2 bg-indigo-600 rounded-lg text-white">
                                    <MapPin className="w-5 h-5" />
                                </div>
                                <div>
                                    <h4 className="font-bold text-gray-900 dark:text-white">Ubicación Física</h4>
                                    <p className="text-sm text-gray-600 dark:text-gray-400">
                                        {address}<br />
                                        Venezuela.
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-start gap-4">
                                <div className="p-2 bg-indigo-600 rounded-lg text-white">
                                    <Clock className="w-5 h-5" />
                                </div>
                                <div>
                                    <h4 className="font-bold text-gray-900 dark:text-white">Horario de Atención</h4>
                                    <p className="text-sm text-gray-600 dark:text-gray-400">
                                        Lunes a Sábado: 7:00 AM - 9:00 PM <br />
                                        Domingos: 8:00 AM - 8:00 PM
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Map Integration */}
                    <div className="w-full lg:w-1/2">
                        <div className="relative aspect-[4/3] sm:aspect-video lg:aspect-auto lg:h-full min-h-[300px] sm:min-h-[380px] lg:min-h-[480px] w-full rounded-3xl sm:rounded-[2.5rem] overflow-hidden shadow-xl sm:shadow-2xl border-4 sm:border-8 border-white dark:border-gray-800 ring-1 ring-gray-100 dark:ring-gray-800">
                            {/* Mapa de Google Maps - Dinámico y Responsivo */}
                            <iframe
                                src={mapUrl}
                                width="100%"
                                height="100%"
                                style={{ border: 0, position: 'absolute', top: 0, left: 0 }}
                                allowFullScreen={true}
                                loading="lazy"
                                title="Ubicación de la tienda"
                                className="w-full h-full"
                            ></iframe>
                            
                            {/* Badges superiores flotantes */}
                            <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-10 flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 bg-white/95 dark:bg-gray-900/95 backdrop-blur-md px-3 py-1.5 sm:px-4 sm:py-2 rounded-full text-[11px] sm:text-xs font-bold text-indigo-600 dark:text-indigo-400 shadow-lg border border-indigo-50 dark:border-indigo-900/50">
                                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                                    ¡Abierto ahora mismo!
                                </span>
                            </div>

                            {/* Botón flotante para abrir ruta en Google Maps app (Móvil) */}
                            <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-10">
                                <a
                                    href={googleMapsDirectUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 bg-indigo-600/95 hover:bg-indigo-700 text-white backdrop-blur-md px-3.5 py-2 rounded-2xl text-xs font-bold shadow-xl transition-transform active:scale-95"
                                >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                    <span>Abrir en Maps</span>
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
