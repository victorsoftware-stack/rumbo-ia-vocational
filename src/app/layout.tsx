import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RumboIA · Orientación Vocacional Inteligente",
  description:
    "Sistema de detección de la mejor carrera para estudiar basado en el modelo RIASEC de Holland con motor explicable, radar interactivo y reporte PDF.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased transition-colors duration-200 dark:bg-slate-950 dark:text-slate-100">
        {children}
      </body>
    </html>
  );
}
