import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/ui/ThemeProvider";
import { AuthProvider } from "@/components/ui/AuthProvider";

export const metadata: Metadata = {
  title: "QCTutor — AI-Powered Quantum Computing Learning & Simulation Platform",
  description:
    "Learn Quantum Computing. Build Circuits. Think Quantum. Interactive IBM-inspired Quantum Circuit Studio backed by real Qiskit simulation, RAG AI tutoring, quizzes, and challenges.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="font-sans min-h-screen">
        <ThemeProvider>
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
