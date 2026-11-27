"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Atom,
  BookOpen,
  Bot,
  Check,
  ChevronDown,
  Copy,
  MessageSquarePlus,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Send,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/components/ui/AuthProvider";
import { RichMarkdown } from "@/components/ui/MathRenderer";
import { apiRequest, apiStreamPost } from "@/lib/api";
import { CircuitDefinition, TutorMessage } from "@/types/quantum";

const STARTER_QUESTIONS = [
  "What is a qubit?",
  "How does superposition work?",
  "What is the difference between X and Z gates?",
  "How does Grover's algorithm work?",
];

const MODES = [
  { id: "simply", label: "Explain Simply" },
  { id: "step_by_step", label: "Step by Step" },
  { id: "example", label: "With Example" },
  { id: "mathematics", label: "With Math" },
  { id: "circuit", label: "Show Circuit" },
  { id: "practice_question", label: "Quiz Me" },
] as const;

type ModeId = (typeof MODES)[number]["id"];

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

  const [historyOpen, setHistoryOpen] = useState(true);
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
    llm_status_detail?: string | null;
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
    const streamMsgId = `asst-${Date.now() + 1}`;
    setMessages((prev) => [...prev, tempUserMsg]);
    setLoading(true);

    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    let insertedStreamMsg = false;
    try {
      await apiStreamPost(
        "/tutor/chat/stream",
        {
          conversation_id: activeConvId,
          message: content,
          mode: activeMode,
          context: contextBanner,
        },
        (evt) => {
          if (evt.type === "meta") {
            insertedStreamMsg = true;
            setMessages((prev) => [
              ...prev,
              {
                id: streamMsgId,
                role: "assistant",
                content: "",
                mode: activeMode,
                citations: evt.citations || [],
                generation_mode: evt.generation_mode,
                llm_provider: evt.llm_provider,
                llm_error: evt.llm_error,
              },
            ]);
          } else if (evt.type === "delta") {
            if (!insertedStreamMsg) {
              insertedStreamMsg = true;
              setMessages((prev) => [
                ...prev,
                {
                  id: streamMsgId,
                  role: "assistant",
                  content: evt.text,
                  mode: activeMode,
                  citations: [],
                },
              ]);
            } else {
              setMessages((prev) =>
                prev.map((m) => (m.id === streamMsgId ? { ...m, content: m.content + evt.text } : m))
              );
            }
          } else if (evt.type === "done") {
            if (evt.conversation_id && !activeConvId) {
              setActiveConvId(evt.conversation_id);
              loadConversations();
            }
            const finalized: TutorMessage = {
              id: streamMsgId,
              role: "assistant",
              content: evt.content,
              mode: activeMode,
              citations: evt.citations || [],
              suggested_circuit: evt.suggested_circuit,
              generation_mode: evt.generation_mode,
              llm_provider: evt.llm_provider,
              llm_error: evt.llm_error,
            };
            if (!insertedStreamMsg) {
              insertedStreamMsg = true;
              setMessages((prev) => [...prev, finalized]);
            } else {
              setMessages((prev) => prev.map((m) => (m.id === streamMsgId ? finalized : m)));
            }
          }
        },
        { signal: controller.signal, timeoutMs: 45000 }
      );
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
      }
      setLoading(false);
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
      subtitle="Ask questions in plain English—answers are grounded in QCTutor lessons and docs"
      fullBleed
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setHistoryOpen((o) => !o)}
            title={historyOpen ? "Hide chat history" : "Show chat history"}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-[12px] font-medium text-[#64748B] hover:text-[#0F172A] dark:border-slate-700 dark:text-slate-300"
          >
            {historyOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
            <span className="hidden sm:inline">History</span>
          </button>
          <span
            title={providerStatus?.llm_status_detail || undefined}
            className={`rounded-full px-2.5 py-1 text-[12px] font-medium ${
              providerStatus?.llm_configured && providerStatus.llm_provider === "gemini"
                ? "bg-[#16A34A]/10 text-[#16A34A]"
                : providerStatus?.llm_configured && providerStatus.llm_provider === "ollama"
                ? "bg-[#EEF2FF] text-[#4F46E5] dark:bg-indigo-500/20 dark:text-indigo-300"
                : "bg-amber-500/10 text-amber-700 dark:text-amber-300"
            }`}
          >
            {providerStatus?.llm_configured && providerStatus.llm_provider === "gemini"
              ? `Gemini AI (${providerStatus.llm_model})`
              : providerStatus?.llm_configured && providerStatus.llm_provider === "ollama"
              ? `Ollama Offline (${providerStatus.llm_model})`
              : "Gemini Key Needed"}
          </span>
        </div>
      }
    >
      <div className="flex h-[calc(100vh-4rem)] min-h-[600px] bg-[#F8FAFC] dark:bg-[#0B1120]">
        {/* Collapsible Chat History Sidebar */}
        {historyOpen && (
          <aside className="hidden sm:flex w-64 shrink-0 flex-col border-r border-[#E2E8F0] bg-[#FFFFFF] p-3 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={handleNewConversation}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#4F46E5] py-2.5 text-[13px] font-semibold text-white hover:bg-indigo-700"
            >
              <MessageSquarePlus className="h-4 w-4" /> New Chat
            </button>

            <div className="mt-4 px-1 text-[12px] font-semibold text-[#64748B] dark:text-slate-400">
              Recent Chats
            </div>
            <div className="mt-2 flex-1 space-y-1 overflow-y-auto">
              {!user ? (
                <p className="px-1 text-[13px] text-[#64748B]">Sign in to save your conversations.</p>
              ) : conversations.length === 0 ? (
                <p className="px-1 text-[13px] text-[#64748B]">No saved chats yet.</p>
              ) : (
                conversations.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => openConversation(c.id)}
                    className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[13px] cursor-pointer ${
                      activeConvId === c.id
                        ? "bg-[#EEF2FF] font-semibold text-[#4F46E5] dark:bg-indigo-500/15 dark:text-indigo-300"
                        : "text-[#0F172A] hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    }`}
                  >
                    <span className="truncate">{c.title}</span>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteConversation(c.id, e)}
                      aria-label="Delete conversation"
                      className="p-1 text-[#64748B] hover:text-[#DC2626] shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </aside>
        )}

        {/* Centered Conversation Column */}
        <section className="flex flex-1 flex-col min-w-0">
          {contextBanner && (
            <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#EEF2FF] px-4 py-2 text-[13px] text-[#4F46E5] dark:border-slate-800 dark:bg-indigo-500/15 dark:text-indigo-200">
              <span>
                Asking about: <strong>{contextBanner.lesson_title || contextBanner.challenge_title}</strong>
              </span>
              <button type="button" onClick={() => setContextBanner(null)} className="p-1">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
            <div className="mx-auto max-w-3xl space-y-5">
              {messages.length === 0 ? (
                <div className="py-12 text-center space-y-6">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4F46E5] dark:bg-indigo-500/20 dark:text-indigo-300">
                    <Bot className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="text-[22px] sm:text-[26px] font-semibold text-[#0F172A] dark:text-white">
                      How can I help you learn today?
                    </h2>
                    <p className="mt-1.5 text-[15px] text-[#64748B] dark:text-slate-400">
                      Ask any question about qubits, circuits, or quantum ideas.
                    </p>
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2 text-left">
                    {STARTER_QUESTIONS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => sendMessage(q)}
                        className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5 text-[14px] font-medium text-[#0F172A] hover:border-[#4F46E5] transition-colors dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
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
                      {m.role === "user" ? (
                        <div className="max-w-xl rounded-2xl bg-[#4F46E5] px-4 py-3 text-[15px] text-white">
                          {m.content}
                        </div>
                      ) : (
                        <div className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-slate-800 dark:bg-slate-900 space-y-3">
                          <div className="flex items-center justify-between text-[12px] text-[#64748B]">
                            <span className="font-semibold text-[#4F46E5] dark:text-indigo-400">
                              QCTutor
                              {m.generation_mode === "out_of_scope"
                                ? " • Outside Quantum Scope"
                                : m.generation_mode === "retrieval_only"
                                ? " • Retrieval-Only Mode"
                                : ""}
                            </span>
                            <button
                              type="button"
                              onClick={async () => {
                                await navigator.clipboard.writeText(m.content);
                                setCopiedId(m.id);
                                setTimeout(() => setCopiedId(null), 1500);
                              }}
                              className="inline-flex items-center gap-1 hover:text-[#0F172A] dark:hover:text-white"
                            >
                              {copiedId === m.id ? (
                                <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                              Copy
                            </button>
                          </div>

                          {m.llm_error && (
                            <div className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[12px] text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200">
                              <AlertCircle className="h-4 w-4 shrink-0" />
                              <span>LLM unavailable ({m.llm_error}). Showing verified excerpts below.</span>
                            </div>
                          )}

                          <RichMarkdown content={m.content} />

                          {m.suggested_circuit && (
                            <button
                              type="button"
                              onClick={() => handleOpenCircuit(m.suggested_circuit!)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-indigo-700"
                            >
                              <Atom className="h-4 w-4" /> Open Suggested Circuit in Studio
                            </button>
                          )}

                          {isLastAssistant && !loading && m.generation_mode !== "out_of_scope" && (
                            <div className="flex flex-wrap gap-1.5 pt-2">
                              <button
                                type="button"
                                onClick={() => sendMessage(`Explain this more simply: ${lastUserQuestion}`, "simply")}
                                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[12px] font-medium text-[#64748B] hover:border-[#4F46E5] hover:text-[#4F46E5] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                              >
                                Simpler
                              </button>
                              <button
                                type="button"
                                onClick={() => sendMessage(`Give an example for: ${lastUserQuestion}`, "example")}
                                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[12px] font-medium text-[#64748B] hover:border-[#4F46E5] hover:text-[#4F46E5] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                              >
                                Example
                              </button>
                              <button
                                type="button"
                                onClick={() => sendMessage(`Show the mathematics for: ${lastUserQuestion}`, "mathematics")}
                                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[12px] font-medium text-[#64748B] hover:border-[#4F46E5] hover:text-[#4F46E5] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                              >
                                Show Math
                              </button>
                            </div>
                          )}

                          {/* Clean Expandable Sources */}
                          {m.citations && m.citations.length > 0 && (
                            <details className="border-t border-[#E2E8F0] pt-2.5 dark:border-slate-800">
                              <summary className="flex cursor-pointer items-center gap-1.5 text-[12px] font-semibold text-[#64748B] hover:text-[#4F46E5]">
                                <BookOpen className="h-3.5 w-3.5" />
                                <span>Sources ({m.citations.length})</span>
                                <ChevronDown className="h-3.5 w-3.5" />
                              </summary>
                              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                                {m.citations.map((c, idx) => (
                                  <a
                                    key={c.chunk_id}
                                    href={c.source_url || "/learning"}
                                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-[12px] hover:border-[#4F46E5] dark:border-slate-800 dark:bg-slate-800/50"
                                  >
                                    <div className="flex items-center justify-between gap-2 font-semibold text-[#4F46E5] dark:text-indigo-300">
                                      <span className="truncate">
                                        [{c.index ?? idx + 1}] {c.heading}
                                      </span>
                                      <span className="font-mono text-[11px] text-[#64748B]">
                                        {(c.similarity * 100).toFixed(0)}%
                                      </span>
                                    </div>
                                    <div className="truncate text-[11px] text-[#64748B]">{c.source_title}</div>
                                  </a>
                                ))}
                              </div>
                            </details>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}

              {loading && (
                <div className="flex items-center gap-3 text-[13px] text-[#64748B]">
                  <span className="animate-pulse">Searching course materials & writing response...</span>
                  <button
                    type="button"
                    onClick={stopGeneration}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#DC2626]/40 px-2.5 py-1 text-[12px] font-medium text-[#DC2626]"
                  >
                    <Square className="h-3 w-3 fill-current" /> Stop
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Clean Single-Bar Composer */}
          <div className="border-t border-[#E2E8F0] bg-[#FFFFFF] px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="mx-auto flex max-w-3xl items-center gap-2"
            >
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleRetryLast}
                  disabled={loading}
                  title="Regenerate last answer"
                  className="rounded-lg border border-[#E2E8F0] p-2.5 text-[#64748B] hover:bg-slate-50 dark:border-slate-700"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
              )}

              <select
                aria-label="Explanation style"
                value={mode}
                onChange={(e) => setMode(e.target.value as ModeId)}
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2.5 text-[13px] font-medium text-[#0F172A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a question about quantum computing..."
                className="flex-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-[15px] text-[#0F172A] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />

              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </form>
          </div>
        </section>
      </div>
    </AppShell>
  );
}

export default function TutorPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-[14px] text-[#64748B]">Loading AI Tutor...</div>}>
      <TutorWorkspace />
    </Suspense>
  );
}
