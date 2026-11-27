"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Atom,
  BookOpen,
  Bot,
  Check,
  Copy,
  MessageSquarePlus,
  RefreshCw,
  Send,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/components/ui/AuthProvider";
import { RichMarkdown } from "@/components/ui/MathRenderer";
import { apiRequest } from "@/lib/api";
import { CircuitDefinition, TutorCitation, TutorMessage } from "@/types/quantum";

const SUGGESTED_QUESTIONS = [
  "What is a qubit?",
  "What is quantum superposition?",
  "What is the difference between X and Z gates?",
  "How does a Hadamard gate followed by CNOT create a Bell state?",
  "Why does applying a Hadamard gate twice return the original state?",
  "How does Grover's algorithm work?",
];

const MODES = [
  { id: "simply", label: "Explain Simply" },
  { id: "step_by_step", label: "Explain Step by Step" },
  { id: "example", label: "Explain with an Example" },
  { id: "mathematics", label: "Explain with Mathematics" },
  { id: "circuit", label: "Show a Circuit" },
  { id: "practice_question", label: "Give Me a Practice Question" },
] as const;

type ModeId = (typeof MODES)[number]["id"];

const FOLLOW_UP_ACTIONS: { label: string; mode: ModeId; promptBuilder: (lastQ: string) => string }[] = [
  { label: "Explain More Simply", mode: "simply", promptBuilder: (q) => `Explain this even more simply with an everyday analogy: ${q}` },
  { label: "Give Another Example", mode: "example", promptBuilder: (q) => `Give another concrete worked qubit example for: ${q}` },
  { label: "Show a Circuit", mode: "circuit", promptBuilder: (q) => `Show me a valid runnable quantum circuit JSON and Qiskit explanation for: ${q}` },
  { label: "Explain the Mathematics", mode: "mathematics", promptBuilder: (q) => `Explain the step-by-step Dirac notation and matrix mathematics for: ${q}` },
  { label: "Test My Understanding", mode: "practice_question", promptBuilder: (q) => `Ask me one short practice check question about: ${q}` },
];

interface ConversationItem {
  id: string;
  title: string;
  mode: string;
  updated_at: string;
}

function TutorWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [mode, setMode] = useState<ModeId>("simply");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const [contextBanner, setContextBanner] = useState<Record<string, string> | null>(null);
  const [providerStatus, setProviderStatus] = useState<{
    llm_configured: boolean;
    llm_provider?: string;
    llm_model?: string | null;
    embedding_model?: string;
    rag_chunks_indexed?: number;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    apiRequest<typeof providerStatus>("/health")
      .then(setProviderStatus)
      .catch(() => {});
  }, []);

  useEffect(() => {
    const lessonParam = searchParams.get("lesson");
    const challengeParam = searchParams.get("challenge");
    const promptParam = searchParams.get("prompt");
    if (lessonParam || challengeParam) {
      const ctx: Record<string, string> = {};
      if (lessonParam) ctx.lesson_title = lessonParam;
      if (challengeParam) ctx.challenge_title = challengeParam;
      setContextBanner(ctx);
    }
    if (promptParam) {
      setInput(promptParam);
    }
  }, [searchParams]);

  const loadConversations = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiRequest<{ conversations: ConversationItem[] }>("/tutor/conversations");
      setConversations(res.conversations);
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      loadConversations();
    }
  }, [user, loadConversations]);

  const openConversation = async (id: string) => {
    setActiveConvId(id);
    try {
      const res = await apiRequest<{ conversation: ConversationItem; messages: TutorMessage[] }>(
        `/tutor/conversations/${id}`
      );
      setMessages(res.messages);
    } catch {
      // ignore
    }
  };

  const handleNewConversation = () => {
    setActiveConvId(null);
    setMessages([]);
  };

  const handleDeleteConversation = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await apiRequest(`/tutor/conversations/${id}`, { method: "DELETE" });
    if (activeConvId === id) {
      setActiveConvId(null);
      setMessages([]);
    }
    loadConversations();
  };

  const stopGeneration = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
      setLoading(false);
    }
  };

  const sendMessage = async (textToSend?: string, overrideMode?: ModeId) => {
    const content = (textToSend ?? input).trim();
    if (!content || loading) return;
    if (!textToSend) setInput("");

    const activeMode = overrideMode || mode;
    if (overrideMode) setMode(overrideMode);

    const tempUserMsg: TutorMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content,
      mode: activeMode,
      citations: [],
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    setLoading(true);

    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await apiRequest<{
        conversation_id: string | null;
        llm_configured: boolean;
        llm_provider?: string;
        llm_error?: string | null;
        generation_mode: string;
        content: string;
        citations: TutorCitation[];
        suggested_circuit?: CircuitDefinition | null;
      }>("/tutor/chat", {
        method: "POST",
        signal: controller.signal,
        body: JSON.stringify({
          conversation_id: activeConvId,
          message: content,
          mode: activeMode,
          context: contextBanner,
        }),
      });

      if (res.conversation_id && !activeConvId) {
        setActiveConvId(res.conversation_id);
        loadConversations();
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `asst-${Date.now()}`,
          role: "assistant",
          content: res.content,
          mode: activeMode,
          citations: res.citations,
          suggested_circuit: res.suggested_circuit,
          generation_mode: res.generation_mode,
          llm_provider: res.llm_provider,
          llm_error: res.llm_error,
        },
      ]);
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: "assistant",
            content: `Could not complete request: ${(err as Error).message}`,
            mode: activeMode,
            citations: [],
            generation_mode: "error",
          },
        ]);
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setLoading(false);
      }
    }
  };

  const handleRetryLast = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (lastUser) sendMessage(lastUser.content);
  };

  const handleOpenCircuit = (circuit: CircuitDefinition) => {
    window.sessionStorage.setItem("qctutor_studio_circuit", JSON.stringify(circuit));
    router.push("/studio?loadSession=1");
  };

  const lastUserQuestion = [...messages].reverse().find((m) => m.role === "user")?.content || "quantum computing";

  return (
    <AppShell
      title="AI Quantum Tutor"
      subtitle="FAISS + FastEmbed neural semantic retrieval grounded in verified quantum materials"
      actions={
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
              providerStatus?.llm_configured
                ? "bg-emerald-500/15 text-emerald-400"
                : "bg-amber-500/15 text-amber-400"
            }`}
          >
            {providerStatus?.llm_provider === "gemini"
              ? `Gemini RAG (${providerStatus.llm_model})`
              : providerStatus?.llm_provider === "ollama"
              ? `Local Ollama RAG (${providerStatus.llm_model})`
              : "Retrieval-Only Mode"}
          </span>
        </div>
      }
    >
      <div className="grid gap-4 lg:grid-cols-12 min-h-[680px]">
        {/* Sidebar */}
        <aside className="lg:col-span-3 flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-navy-800 dark:bg-navy-900">
          <button
            type="button"
            onClick={handleNewConversation}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 py-2.5 text-xs font-bold text-white hover:bg-sky-500"
          >
            <MessageSquarePlus className="h-4 w-4" /> New Chat
          </button>

          <div className="mt-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Teaching Mode
          </div>
          <div className="mt-2 grid grid-cols-1 gap-1.5">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                  mode === m.id
                    ? "bg-violet-600 text-white"
                    : "border border-slate-200 text-slate-600 hover:border-sky-400 dark:border-navy-700 dark:text-slate-300"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="mt-5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Chat History
          </div>
          <div className="mt-2 flex-1 space-y-1.5 overflow-y-auto max-h-80">
            {!user ? (
              <p className="text-xs text-slate-500">Sign in to save conversation history.</p>
            ) : conversations.length === 0 ? (
              <p className="text-xs text-slate-500">No saved conversations yet.</p>
            ) : (
              conversations.map((c) => (
                <div
                  key={c.id}
                  onClick={() => openConversation(c.id)}
                  className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs cursor-pointer ${
                    activeConvId === c.id
                      ? "bg-sky-500/15 text-sky-400 font-semibold"
                      : "hover:bg-slate-100 dark:hover:bg-navy-800"
                  }`}
                >
                  <span className="truncate">{c.title}</span>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteConversation(c.id, e)}
                    aria-label="Delete conversation"
                    className="p-1 text-slate-400 hover:text-rose-500 shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Main Chat Panel */}
        <section className="lg:col-span-9 flex flex-col rounded-2xl border border-slate-200 bg-white dark:border-navy-800 dark:bg-navy-900 overflow-hidden">
          {contextBanner && (
            <div className="flex items-center justify-between border-b border-sky-500/30 bg-sky-500/10 px-4 py-2 text-xs text-sky-400">
              <span>
                Context active:{" "}
                <strong>{contextBanner.lesson_title || contextBanner.challenge_title}</strong>
              </span>
              <button type="button" onClick={() => setContextBanner(null)} className="p-1">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {messages.length === 0 ? (
              <div className="mx-auto max-w-2xl py-8 text-center space-y-5">
                <Bot className="mx-auto h-12 w-12 text-sky-500" />
                <div>
                  <h2 className="text-lg font-bold">Ask Your Friendly Quantum Computing Teacher</h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Powered by persistent FAISS vector search ({providerStatus?.rag_chunks_indexed || 30} neural chunks) and live LLM synthesis.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-left hover:border-sky-500 dark:border-navy-800 dark:bg-navy-950"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, mIdx) => {
                const isLastAssistant = m.role === "assistant" && mIdx === messages.length - 1;
                return (
                  <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-3xl rounded-2xl p-4 ${
                        m.role === "user"
                          ? "bg-sky-600 text-white text-sm"
                          : "border border-slate-200 bg-slate-50 dark:border-navy-800 dark:bg-navy-950 w-full"
                      }`}
                    >
                      {m.role === "user" ? (
                        <p>{m.content}</p>
                      ) : (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span className="font-semibold text-sky-500">
                              QCTutor •{" "}
                              {m.generation_mode === "gemini_rag"
                                ? "Gemini RAG"
                                : m.generation_mode === "ollama_rag"
                                ? `Ollama RAG (${m.llm_provider || "llama3.2:1b"})`
                                : m.generation_mode === "out_of_scope"
                                ? "Out-of-Domain Guard"
                                : "Retrieval-Only"}
                            </span>
                            <button
                              type="button"
                              onClick={async () => {
                                await navigator.clipboard.writeText(m.content);
                                setCopiedId(m.id);
                                setTimeout(() => setCopiedId(null), 1500);
                              }}
                              className="inline-flex items-center gap-1 hover:text-white"
                            >
                              {copiedId === m.id ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                              Copy
                            </button>
                          </div>

                          {m.llm_error && (
                            <div className="flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-300">
                              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                              <span>LLM fallback triggered: {m.llm_error}</span>
                            </div>
                          )}

                          <RichMarkdown content={m.content} />

                          {m.suggested_circuit && (
                            <button
                              type="button"
                              onClick={() => handleOpenCircuit(m.suggested_circuit!)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-500"
                            >
                              <Atom className="h-4 w-4" /> Try Suggested Circuit in Studio
                            </button>
                          )}

                          {/* Functional Follow-Up Learning Actions on latest assistant reply */}
                          {isLastAssistant && !loading && m.generation_mode !== "out_of_scope" && (
                            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200 dark:border-navy-800">
                              {FOLLOW_UP_ACTIONS.map((act) => (
                                <button
                                  key={act.label}
                                  type="button"
                                  onClick={() => sendMessage(act.promptBuilder(lastUserQuestion), act.mode)}
                                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold hover:border-sky-500 hover:text-sky-500 dark:border-navy-700 dark:bg-navy-900"
                                >
                                  {act.label}
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() => router.push("/studio")}
                                className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-400"
                              >
                                Try in Circuit Studio
                              </button>
                            </div>
                          )}

                          {m.citations && m.citations.length > 0 && (
                            <div className="border-t border-slate-200 pt-2.5 dark:border-navy-800">
                              <div className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                                <BookOpen className="h-3.5 w-3.5" /> Grounded Sources ({m.citations.length})
                              </div>
                              <div className="grid gap-1.5 sm:grid-cols-2">
                                {m.citations.map((c, idx) => (
                                  <a
                                    key={c.chunk_id}
                                    href={c.source_url || "/learning"}
                                    className="rounded-lg border border-slate-200 bg-white p-2.5 text-[11px] hover:border-sky-500 transition dark:border-navy-800 dark:bg-navy-900"
                                  >
                                    <div className="flex items-center justify-between gap-2 font-semibold">
                                      <span className="truncate text-sky-500">
                                        [{c.index ?? idx + 1}] {c.heading}
                                      </span>
                                      <span className="font-mono text-[10px] text-slate-400 shrink-0">
                                        {(c.similarity * 100).toFixed(0)}%
                                      </span>
                                    </div>
                                    <div className="truncate text-[10px] text-slate-400">
                                      {c.source_title} • {c.source_path}
                                    </div>
                                    <div className="mt-1 line-clamp-2 text-[10px] text-slate-500 dark:text-slate-400">
                                      {c.excerpt}
                                    </div>
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
            {loading && (
              <div className="flex items-center gap-3 text-xs text-slate-400">
                <span className="animate-pulse">Embedding question, searching FAISS index & generating response...</span>
                <button
                  type="button"
                  onClick={stopGeneration}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 px-2 py-0.5 text-rose-400"
                >
                  <Square className="h-3 w-3 fill-current" /> Stop
                </button>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2 border-t border-slate-200 p-3 dark:border-navy-800"
          >
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleRetryLast}
                disabled={loading}
                title="Regenerate last answer"
                className="rounded-xl border border-slate-300 p-2.5 text-slate-500 hover:bg-slate-100 dark:border-navy-700 dark:hover:bg-navy-800"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            )}
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything about qubits, gates, superposition, entanglement, or Qiskit..."
              className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-navy-700 dark:bg-navy-950"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-sky-500 disabled:opacity-50"
            >
              <Send className="h-4 w-4" /> Send
            </button>
          </form>
        </section>
      </div>
    </AppShell>
  );
}

export default function TutorPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading AI Quantum Tutor...</div>}>
      <TutorWorkspace />
    </Suspense>
  );
}
