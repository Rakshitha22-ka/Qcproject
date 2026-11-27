import type { Metadata } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/600.css";
import "katex/dist/katex.min.css";
import "./globals.css";
import { ThemeProvider } from "@/components/ui/ThemeProvider";
import { AuthProvider } from "@/components/ui/AuthProvider";

export const metadata: Metadata = {
  title: "QCTutor — Interactive Quantum Computing Learning Platform",
  description:
    "Learn Quantum Computing step by step with visual experiments, an interactive Circuit Studio powered by Qiskit, guided practice, and a helpful AI Quantum Tutor.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans min-h-screen bg-[#F8FAFC] text-[15px] leading-relaxed text-[#0F172A] antialiased dark:bg-[#0B1120] dark:text-slate-100">
        <ThemeProvider>
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
