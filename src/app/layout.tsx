import type { Metadata } from "next";
import type { Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import GoogleAnalytics from "./components/GoogleAnalytics";
import { ogPath } from "@/lib/seo";
import { getLang } from "@/lib/i18n-server";
import { LangProvider } from "@/components/i18n/LangProvider";

const OG_DEFECTO = ogPath({
  titulo: "Apartaestudios en Chapinero, a pasos de la Zona T",
  etiqueta: "Apartaestudios en Bogotá",
  descripcion: "Lofts amoblados para 2 personas con cocina, zona de trabajo y wifi.",
  emoji: "🌇",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const grotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-grotesk",
});

export const viewport: Viewport = {
  themeColor: "#0e0f13",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL('https://cielocanto.com'),
  title: "Apartaestudios en Bogotá amoblados en Chapinero, Zona T | Cielocanto",
  description:
    "Apartaestudios amoblados en Bogotá para 2 personas, en Chapinero a pasos de la Zona T. Cocina, zona de trabajo y wifi. Por semanas o por meses.",
  manifest: "/manifest.webmanifest",
  icons: [
    {
      rel: 'icon',
      type: 'image/svg+xml',
      url: '/Cielocanto-favicon.svg',
    },
    {
      rel: 'shortcut icon',
      type: 'image/svg+xml',
      url: '/Cielocanto-favicon.svg',
    },
    {
      rel: 'apple-touch-icon',
      type: 'image/svg+xml',
      url: '/Cielocanto-favicon.svg',
    },
  ],
  // Valores por defecto. Cada página pública pone los suyos con seo() (src/lib/seo.ts),
  // incluida su miniatura contextual de /og.
  openGraph: {
    title: "Apartaestudios en Bogotá · Lofts en Chapinero",
    description: "Lofts amoblados para 2 personas a pasos de la Zona T. Por semanas o por meses.",
    siteName: "Cielocanto",
    locale: "es_CO",
    type: "website",
    images: [{ url: OG_DEFECTO, width: 1200, height: 630, alt: "Cielocanto" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Apartaestudios en Bogotá · Lofts en Chapinero",
    description: "Lofts amoblados para 2 personas a pasos de la Zona T. Por semanas o por meses.",
    images: [OG_DEFECTO],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const lang = getLang();
  return (
    <html lang={lang === "en" ? "en" : "es-CO"}>
      <head>
        <GoogleAnalytics />
        <link rel="icon" type="image/svg+xml" href="/Cielocanto-favicon.svg" />
        <link rel="shortcut icon" type="image/svg+xml" href="/Cielocanto-favicon.svg" />
      </head>
      <body className={`${inter.variable} ${grotesk.variable} font-sans antialiased bg-noche text-crema`}>
        <LangProvider lang={lang}>{children}</LangProvider>
      </body>
    </html>
  );
}
