"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Atom,
  BookOpen,
  Bot,
  CheckCircle2,
  Cpu,
  GraduationCap,
  Layers,
  Moon,
  Sparkles,
  Sun,
  Trophy,
  Zap,
} from "lucide-react";
import { QCTutorLogo } from "@/components/ui/QCTutorLogo";
import { useTheme } from "@/components/ui/ThemeProvider";

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-navy-950 dark:text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-navy-800/90 dark:bg-navy-950/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/">
            <QCTutorLogo size={34} />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <Link href="/studio" className="hover:text-sky-500 transition">
              Circuit Studio
            </Link>
            <Link href="/learning" className="hover:text-sky-500 transition">
              Learning Center
            </Link>
            <Link href="/tutor" className="hover:text-sky-500 transition">
              AI Tutor
            </Link>
            <Link href="/challenges" className="hover:text-sky-500 transition">
              Challenge Arena
            </Link>
            <Link href="/quizzes" className="hover:text-sky-500 transition">
              Quizzes
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-navy-700 dark:text-slate-300 dark:hover:bg-navy-800"
            >
              {theme === "dark" ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              href="/login"
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold hover:bg-slate-100 dark:border-navy-700 dark:hover:bg-navy-800"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-sky-500"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 dark:border-navy-800/80">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(56,189,248,0.16),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(139,92,246,0.14),_transparent_55%)]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24 lg:px-8">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3.5 py-1 text-xs font-semibold text-sky-600 dark:text-sky-300">
              <Sparkles className="h-3.5 w-3.5" />
              Powered by Real Qiskit Aer Simulation & RAG AI Tutoring
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl lg:text-[54px] lg:leading-[1.1]">
              Learn Quantum Computing.{" "}
              <span className="bg-gradient-to-r from-sky-400 via-cyan-300 to-violet-400 bg-clip-text text-transparent">
                Build Circuits.
              </span>{" "}
              Think Quantum.
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
              Design multi-qubit quantum circuits in an IBM Quantum Composer-inspired studio,
              simulate exact statevectors and reduced Bloch spheres with Qiskit, solve challenge
              problems, and learn with a grounded AI Quantum Tutor.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-sky-600/25 hover:bg-sky-500 transition"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/studio"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-800 hover:bg-slate-100 dark:border-navy-700 dark:bg-navy-900 dark:text-white dark:hover:bg-navy-800 transition"
              >
                <Atom className="h-4 w-4 text-cyan-400" />
                Explore Simulator
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 max-w-lg text-xs">
              <div className="rounded-xl border border-slate-200 bg-white/80 p-3 dark:border-navy-800 dark:bg-navy-900/70">
                <div className="font-mono text-lg font-bold text-sky-500">23 Gates</div>
                <div className="text-slate-500 dark:text-slate-400">Single, Rotation & Multi-Qubit</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white/80 p-3 dark:border-navy-800 dark:bg-navy-900/70">
                <div className="font-mono text-lg font-bold text-cyan-400">18 Lessons</div>
                <div className="text-slate-500 dark:text-slate-400">Interactive KaTeX Curriculum</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white/80 p-3 dark:border-navy-800 dark:bg-navy-900/70">
                <div className="font-mono text-lg font-bold text-violet-400">8 Arenas</div>
                <div className="text-slate-500 dark:text-slate-400">Qiskit Fidelity Grading</div>
              </div>
            </div>
          </div>

          {/* Animated Quantum Circuit + Bloch Hero Illustration */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-navy-900 p-5 text-white shadow-2xl dark:border-navy-700">
              <div className="flex items-center justify-between border-b border-navy-800 pb-3 text-xs">
                <span className="font-mono font-semibold text-sky-300">Bell State |Φ+⟩ = (|00⟩+|11⟩)/√2</span>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[10px] text-emerald-300">
                  Live Qiskit Aer
                </span>
              </div>

              {/* Clean SVG Quantum Circuit Diagram */}
              <svg viewBox="0 0 380 155" className="my-4 w-full">
                {/* Wires */}
                <text x="12" y="45" fill="#94A3B8" fontSize="12" fontFamily="monospace">q0 |0⟩</text>
                <line x1="65" y1="41" x2="355" y2="41" stroke="#38BDF8" strokeOpacity="0.55" strokeWidth="2" />
                <text x="12" y="103" fill="#94A3B8" fontSize="12" fontFamily="monospace">q1 |0⟩</text>
                <line x1="65" y1="99" x2="355" y2="99" stroke="#38BDF8" strokeOpacity="0.55" strokeWidth="2" />

                {/* Hadamard Gate */}
                <rect x="102" y="23" width="36" height="36" rx="8" fill="#0891B2" stroke="#67E8F9" strokeWidth="1.5" />
                <text x="120" y="46" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="700">H</text>

                {/* CNOT Gate */}
                <line x1="196" y1="41" x2="196" y2="99" stroke="#10B981" strokeWidth="2.5" />
                <circle cx="196" cy="41" r="6" fill="#34D399" />
                <circle cx="196" cy="99" r="14" fill="#091024" stroke="#34D399" strokeWidth="2.2" />
                <line x1="196" y1="89" x2="196" y2="109" stroke="#34D399" strokeWidth="2.2" />
                <line x1="186" y1="99" x2="206" y2="99" stroke="#34D399" strokeWidth="2.2" />

                {/* Measurement Boxes */}
                <rect x="266" y="24" width="34" height="34" rx="7" fill="#E11D48" stroke="#FDA4AF" strokeWidth="1.2" />
                <path d="M273 48 a10 10 0 0 1 20 0" fill="none" stroke="#FFF" strokeWidth="1.6" />
                <line x1="283" y1="48" x2="290" y2="33" stroke="#FFF" strokeWidth="1.6" />

                <rect x="266" y="82" width="34" height="34" rx="7" fill="#E11D48" stroke="#FDA4AF" strokeWidth="1.2" />
                <path d="M273 106 a10 10 0 0 1 20 0" fill="none" stroke="#FFF" strokeWidth="1.6" />
                <line x1="283" y1="106" x2="290" y2="91" stroke="#FFF" strokeWidth="1.6" />

                {/* Entanglement Pulse */}
                <circle cx="196" cy="70" r="3.5" fill="#38BDF8">
                  <animate attributeName="opacity" values="0.3;1;0.3" dur="2.2s" repeatCount="indefinite" />
                </circle>
              </svg>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-navy-700 bg-navy-950 p-3">
                  <div className="text-[11px] text-slate-400">Statevector Amplitudes</div>
                  <div className="mt-1 font-mono text-cyan-300">
                    |00⟩: 0.707 • |11⟩: 0.707
                  </div>
                </div>
                <div className="rounded-xl border border-navy-700 bg-navy-950 p-3">
                  <div className="text-[11px] text-slate-400">Partial Trace Purity</div>
                  <div className="mt-1 font-mono text-purple-300">
                    0.500 (Entangled)
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Feature Pillars */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Everything Required to Master Quantum Circuits
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Built for engineering students, researchers, and hands-on learners—combining real Qiskit simulation with structured pedagogy.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: Atom,
              title: "Interactive Quantum Circuit Studio",
              desc: "Drag-and-drop single, parameterized, and multi-qubit gates onto horizontal wires with undo/redo, zoom, and live Qiskit Python & OpenQASM generation.",
              href: "/studio",
            },
            {
              icon: Cpu,
              title: "Authentic Qiskit Aer Visualizations",
              desc: "Inspect exact theoretical vs. shot-sampled probabilities, complex statevector amplitudes, 3D partial-trace Bloch spheres, and the Q-Sphere.",
              href: "/studio",
            },
            {
              icon: Bot,
              title: "RAG-Grounded AI Quantum Tutor",
              desc: "Ask questions in Beginner, Mathematical, or Example mode with cosine vector retrieval over curated quantum notes and circuit-aware telemetry.",
              href: "/tutor",
            },
            {
              icon: BookOpen,
              title: "18 Structured KaTeX Lessons",
              desc: "Progress from classical vs. quantum bits and Dirac notation through Bell states, teleportation, Deutsch–Jozsa, Grover, and QFT.",
              href: "/learning",
            },
            {
              icon: Trophy,
              title: "Challenge Arena (Fidelity Graded)",
              desc: "Solve hands-on circuit challenges validated via quantum state fidelity—every mathematically equivalent circuit decomposition succeeds.",
              href: "/challenges",
            },
            {
              icon: Layers,
              title: "Personalized Mastery Engine",
              desc: "Track real quiz accuracy, lesson completions, and challenge passes with explainable topic mastery scores and targeted study recommendations.",
              href: "/dashboard",
            },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <Link
                key={f.title}
                href={f.href}
                className="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-sky-500/50 hover:shadow-lg dark:border-navy-800 dark:bg-navy-900/75"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-500">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold group-hover:text-sky-500 transition">
                  {f.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {f.desc}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Studio Preview & AI Tutor Intro */}
      <section className="border-y border-slate-200 bg-white/60 py-14 dark:border-navy-800 dark:bg-navy-900/40">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-navy-800 dark:bg-navy-900">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-500">
              <Zap className="h-4 w-4" /> Circuit Studio Preview
            </div>
            <h3 className="mt-2 text-xl font-bold">From Visual Wires to Executable Qiskit</h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Place Hadamard, rotation, CNOT, SWAP, Toffoli, or classically conditioned gates—every edit updates your Qiskit Python script and launches real Aer simulations automatically.
            </p>
            <ul className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              {[
                "11 built-in examples from Pauli-X to Teleportation, Grover & QFT",
                "Safe expression parser supporting π/2, π/4, and degree units",
                "Honest partial-trace Bloch vectors showing entanglement purity",
              ].map((line) => (
                <li key={line} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/studio"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500"
            >
              Launch Circuit Studio <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-navy-800 dark:bg-navy-900">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-violet-400">
              <GraduationCap className="h-4 w-4" /> AI Tutor & Personalized Learning
            </div>
            <h3 className="mt-2 text-xl font-bold">Adaptive Guidance Grounded in Real Telemetry</h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Our RAG pipeline retrieves vector-indexed quantum textbooks and pairs them with your actual circuit results and quiz performance to close conceptual gaps immediately.
            </p>
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-navy-800 dark:bg-navy-950">
              <div className="font-semibold text-sky-500">Example Personalized Recommendation</div>
              <p className="mt-1 text-slate-600 dark:text-slate-300">
                &ldquo;Your Entanglement quiz score is 40%. Review Bell States and solve Challenge 4 using H + CX.&rdquo;
              </p>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/tutor"
                className="inline-flex items-center gap-2 rounded-xl border border-violet-500/40 bg-violet-500/10 px-4 py-2 text-xs font-semibold text-violet-400 hover:bg-violet-500/20"
              >
                Open AI Tutor <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/learning"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold hover:bg-slate-100 dark:border-navy-700 dark:hover:bg-navy-800"
              >
                Browse Curriculum
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:px-6 lg:px-8">
        <QCTutorLogo size={26} />
        <p>QCTutor — Interactive Quantum Computing Learning & Qiskit Simulation Platform.</p>
        <div className="flex gap-4">
          <Link href="/studio" className="hover:text-sky-500">Simulator</Link>
          <Link href="/learning" className="hover:text-sky-500">Curriculum</Link>
          <Link href="/challenges" className="hover:text-sky-500">Arena</Link>
          <Link href="/login" className="hover:text-sky-500">Sign In</Link>
        </div>
      </footer>
    </div>
  );
}
