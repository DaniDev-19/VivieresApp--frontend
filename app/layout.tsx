import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ClientProviders } from "@/components/providers/ClientProviders";

const inter = Inter({ subsets: ["latin"] });

const businessName = process.env.NEXT_PUBLIC_BUSINESS_NAME || "ViveresApp";
const businessDescription =
  process.env.NEXT_PUBLIC_BUSINESS_DESCRIPTION ||
  "Sistema administrativo, punto de venta multimoneda (USD / Bs.), inventario con Kardex, caja, cuentas por cobrar y catálogo web desarrollado por Zymtaxis Tech Solutions.";

// Determinar la URL base dinámicamente para Vercel o local
const baseUrl = process.env.NEXT_PUBLIC_SITE_URL
  ? process.env.NEXT_PUBLIC_SITE_URL
  : process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#4f46e5" },
    { media: "(prefers-color-scheme: dark)", color: "#030712" },
  ],
};

export const metadata: Metadata = {
  title: {
    default: `${businessName} - Punto de Venta`,
    template: `%s | ${businessName}`
  },
  description: businessDescription,
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: businessName,
  },
  keywords: [
    "punto de venta",
    "POS multimoneda",
    "catálogo online",
    "inventario kardex",
    "ventas USD Bolívares",
    "control de caja",
    "cuentas por cobrar",
    "ViveresApp",
    "Zymtaxis Tech Solutions",
  ],
  authors: [
    { name: "DanijDev", url: "https://danijdev.zymtaxis.com" },
    { name: "Zymtaxis Tech Solutions", url: "https://zymtaxis.com" },
  ],
  creator: "Zymtaxis Tech Solutions",
  publisher: "Zymtaxis Tech Solutions",
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: "/",
  },
  metadataBase: new URL(baseUrl),
  openGraph: {
    type: "website",
    locale: "es_VE",
    url: baseUrl,
    title: `${businessName} - Catálogo y Pedidos Online`,
    description: businessDescription,
    siteName: businessName,
    images: [
      {
        url: "/logo.png",
        width: 1200,
        height: 630,
        alt: `${businessName} - Dashboard y Catálogo`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${businessName} - Tu Tienda en un Solo Lugar`,
    description: businessDescription,
    images: ["/logo.png"],
  },
  icons: {
    icon: [
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className={inter.className}>
        <ClientProviders>
          {children}
        </ClientProviders>
      </body>
    </html>
  );
}
