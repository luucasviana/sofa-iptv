import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import "./globals.css";

const plexSans = localFont({
  variable: "--fonte-plex-sans",
  display: "swap",
  src: [
    {
      path: "../../node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff2",
      weight: "400",
    },
    {
      path: "../../node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-600-normal.woff2",
      weight: "600",
    },
    {
      path: "../../node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-700-normal.woff2",
      weight: "700",
    },
  ],
});

const plexMono = localFont({
  variable: "--fonte-plex-mono",
  display: "swap",
  preload: false,
  src: "../../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2",
});

const gasoek = localFont({
  variable: "--fonte-gasoek",
  display: "swap",
  src: "../../node_modules/@fontsource/gasoek-one/files/gasoek-one-latin-400-normal.woff2",
});

export const metadata: Metadata = {
  title: { default: "SofáIPTV: player de IPTV para a TV", template: "%s · SofáIPTV" },
  description:
    "SofáIPTV, um player de IPTV para Roku, Android TV, Google TV e TV Box. Teste a demonstração do site e dos painéis e veja todas as telas.",
  openGraph: { type: "website", locale: "pt_BR", siteName: "SofáIPTV" },
};

export const viewport: Viewport = { themeColor: "#1e1f23", colorScheme: "dark" };

export default function Raiz({ children }: { children: ReactNode }) {
  return (
    <html
      lang="pt-BR"
      data-scroll-behavior="smooth"
      className={`${plexSans.variable} ${plexMono.variable} ${gasoek.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
