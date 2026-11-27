"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Atom, CheckCircle2, Moon, Sun } from "lucide-react";
import { QCTutorLogo } from "@/components/ui/QCTutorLogo";
import {
  AITutorIllustration,
  CircuitBuilderIllustration,
  LearnQuantumIllustration,
  PracticeIllustration,
} from "@/components/ui/QuantumIllustrations";
import { useTheme } from "@/components/ui/ThemeProvider";

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] dark:bg-[#0B1120] dark:text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-[#FFFFFF]/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/">
            <QCTutorLogo size={32} />
          </Link>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-6 text-[14px] font-medium text-[#64748B] dark:text-slate-300">
            <Link href="/learning" className="hover:text-[#4F46E5] transition-colors">
              Learn
            </Link>
            <Link href="/studio" className="hover:text-[#4F46E5] transition-colors">
              Circuit Studio
            </Link>
            <Link href="/tutor" className="hover:text-[#4F46E5] transition-colors">
              AI Tutor
            </Link>
            <Link href="/practice" className="hover:text-[#4F46E5] transition-colors">
              Practice
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-lg border border-[#E2E8F0] p-2 text-[#64748B] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === "dark" ? <Sun className="h-4 w-4 text-amber-500" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              href="/login"
              className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2 text-[14px] font-medium text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              Sign In
            </Link>
            <Link
              href="/dashboard"
              className="rounded-lg bg-[#4F46E5] px-4 py-2 text-[14px] font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Clean Hero Section */}
      <section className="border-b border-[#E2E8F0] bg-[#FFFFFF] dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-7 space-y-5">
            <p className="inline-flex items-center rounded-full bg-[#EEF2FF] px-3 py-1 text-[13px] font-semibold text-[#4F46E5] dark:bg-indigo-500/15 dark:text-indigo-300">
              Beginner-friendly & backed by Qiskit
            </p>
            <h1 className="text-[32px] font-bold tracking-tight text-[#0F172A] dark:text-white sm:text-[42px] leading-[1.15]">
              Learn Quantum Computing Step by Step.
            </h1>
            <p className="max-w-xl text-[16px] leading-relaxed text-[#64748B] dark:text-slate-300">
              Simple visual lessons, hands-on quantum circuits powered by real Qiskit simulation,
              bite-sized practice, and an AI tutor that explains concepts in plain English.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/learning"
                className="inline-flex items-center gap-2 rounded-lg bg-[#4F46E5] px-5 py-3 text-[15px] font-semibold text-white hover:bg-indigo-700 transition-colors"
              >
                Start Learning
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/studio"
                className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-5 py-3 text-[15px] font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white transition-colors"
              >
                <Atom className="h-4 w-4 text-[#4F46E5] dark:text-indigo-400" />
                Open Circuit Studio
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 dark:border-slate-800 dark:bg-slate-950 space-y-4">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-semibold text-[#0F172A] dark:text-white">
                  Example: Bell Entanglement Circuit
                </span>
                <span className="rounded-full bg-[#16A34A]/10 px-2.5 py-0.5 text-[12px] font-semibold text-[#16A34A]">
                  Live Qiskit
                </span>
              </div>
              <CircuitBuilderIllustration className="w-full h-32" />
              <div className="grid grid-cols-2 gap-3 text-[13px]">
                <div className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-3 dark:border-slate-800 dark:bg-slate-900">
                  <div className="text-[#64748B] dark:text-slate-400">Outcome |00⟩</div>
                  <div className="mt-0.5 font-mono text-[16px] font-bold text-[#4F46E5] dark:text-indigo-400">
                    50%
                  </div>
                </div>
                <div className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-3 dark:border-slate-800 dark:bg-slate-900">
                  <div className="text-[#64748B] dark:text-slate-400">Outcome |11⟩</div>
                  <div className="mt-0.5 font-mono text-[16px] font-bold text-[#16A34A]">
                    50%
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Four Learning Pillars */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="max-w-xl">
          <h2 className="text-[24px] font-semibold text-[#0F172A] dark:text-white">
            Simple on the outside, powerful on the inside
          </h2>
          <p className="mt-2 text-[15px] text-[#64748B] dark:text-slate-400">
            Start with clear analogies and experiments, then unlock advanced mathematics and Qiskit controls whenever you are ready.
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: "Visual Lessons",
              desc: "Five-step guided lessons designed for complete beginners.",
              href: "/learning",
              img: <LearnQuantumIllustration className="w-full h-24" />,
            },
            {
              title: "Circuit Studio",
              desc: "Drag-and-drop quantum composer backed by Qiskit Aer.",
              href: "/studio",
              img: <CircuitBuilderIllustration className="w-full h-24" />,
            },
            {
              title: "AI Quantum Tutor",
              desc: "Conversational explanations grounded in course materials.",
              href: "/tutor",
              img: <AITutorIllustration className="w-full h-24" />,
            },
            {
              title: "Practice & Challenges",
              desc: "Short quizzes and fidelity-checked circuit puzzles.",
              href: "/practice",
              img: <PracticeIllustration className="w-full h-24" />,
            },
          ].map((card) => (
            <Link
              key={card.title}
              href={card.href}
              className="group rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 hover:border-[#4F46E5] transition-colors dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="mb-3">{card.img}</div>
              <h3 className="text-[16px] font-semibold text-[#0F172A] group-hover:text-[#4F46E5] dark:text-white dark:group-hover:text-indigo-400">
                {card.title}
              </h3>
              <p className="mt-1 text-[14px] text-[#64748B] dark:text-slate-400">{card.desc}</p>
            </Link>
          ))}
        </div>

        <div className="mt-10 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 dark:border-slate-800 dark:bg-slate-900 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <h3 className="text-[18px] font-semibold text-[#0F172A] dark:text-white">
              Ready to explore?
            </h3>
            <ul className="flex flex-wrap gap-x-6 gap-y-1 text-[14px] text-[#64748B] dark:text-slate-300">
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#16A34A]" /> Beginner & Advanced Studio modes
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#16A34A]" /> Genuine Qiskit Aer physics
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#16A34A]" /> Saved progress & personalized guidance
              </li>
            </ul>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-lg bg-[#4F46E5] px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-indigo-700"
          >
            Go to Student Home <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E2E8F0] bg-[#FFFFFF] dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-6 text-[13px] text-[#64748B] dark:text-slate-400 sm:flex-row sm:px-6">
          <QCTutorLogo size={24} />
          <div className="flex gap-5">
            <Link href="/learning" className="hover:text-[#4F46E5]">Learn</Link>
            <Link href="/studio" className="hover:text-[#4F46E5]">Circuit Studio</Link>
            <Link href="/tutor" className="hover:text-[#4F46E5]">AI Tutor</Link>
            <Link href="/practice" className="hover:text-[#4F46E5]">Practice</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
