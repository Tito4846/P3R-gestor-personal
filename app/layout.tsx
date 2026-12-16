import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Portafolio Persona",
  description: "Portafolio personal con estilo de menú de videojuego.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="h-full antialiased">
      <head>
        {/* In the App Router the root layout applies to every page, so this
            Pages-Router-only warning does not apply here. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Anton&family=Montserrat:ital,wght@0,300;0,800;1,600;1,800;1,900&family=Inter+Tight:ital,wght@1,800;1,900&family=Instrument+Serif&family=Barlow+Semi+Condensed:ital,wght@0,500;0,600;0,700;1,500;1,700;1,800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
