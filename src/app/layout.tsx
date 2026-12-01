import type { Metadata } from "next";
import type { Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import GoogleAnalytics from "./components/GoogleAnalytics";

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
  title: "Cielocanto | Apartaestudios en Bogotá",
  description: "Lofts en Chapinero, Bogotá, a pasos de la Zona T. Reserva de lavadoras y checklist de limpieza.",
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
  openGraph: {
    title: "Cielocanto | Apartaestudios en Bogotá",
    description: "Apartaestudios en Bogotá, sector de Chapinero. Reserva de lavadoras disponible.",
    url: "https://cielocanto.com",
    siteName: "Cielocanto",
    images: [
      {
        url: "https://cielocanto.com/Logo_Cielocanto_cielocanto-16.png",
        width: 1200,
        height: 630,
        alt: "Cielocanto Logo",
      },
    ],
    locale: "es_CO",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Cielocanto | Apartaestudios en Bogotá",
    description: "Apartaestudios en Bogotá, sector de Chapinero. Reserva de lavadoras disponible.",
    images: ["https://cielocanto.com/Logo_Cielocanto_cielocanto-16.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <head>
        <GoogleAnalytics />
        <link rel="icon" type="image/svg+xml" href="/Cielocanto-favicon.svg" />
        <link rel="shortcut icon" type="image/svg+xml" href="/Cielocanto-favicon.svg" />
      </head>
      <body className={`${inter.variable} ${grotesk.variable} font-sans antialiased bg-noche text-crema`}>
        {children}
      </body>
    </html>
  );
}
