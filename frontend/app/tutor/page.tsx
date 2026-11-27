"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Atom,
  BookOpen,
  Bot,
  Check,
  Copy,
  MessageSquarePlus,
  RefreshCw,
  Send,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/components/ui/AuthProvider";
import { RichMarkdown } from "@/components/ui/MathRenderer";
import { apiRequest } from "@/lib/api";
import { CircuitDefinition, TutorCitation, TutorMessage } from "@/types/quantum";

const SUGGESTED_QUESTIONS = [
  "What is the difference between a classical bit and a qubit?",
  "How does a Hadamard gate followed by CNOT create a Bell state?",
  "Why does an entangled qubit have length 0 on the Bloch sphere?",
  "How does quantum teleportation work without violating no-cloning?",
  "How does Grover's algorithm amplify target amplitudes?",
];

const MODES = [
  { id: "beginner", label: "Beginner" },
  { id: "intermediate", label: "Intermediate" },
  { id: "advanced", label: "Advanced" },
  { id: "mathematical", label: "Mathematical" },
  { id: "examples", label: "Explain with Examples" },
] as const;

interface ConversationItem {
  id: string;
  title: string;
  mode: string;
  updated_at: string;
}

export default function TutorPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [mode, setMode] = useState<"beginner" | "intermediate" | "advanced" | "mathematical" | "examples">("beginner");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [llmConfigured, setLlmConfigured] = useState<boolean | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ llm_configured: boolean }>("/health")
      .then((h) => setLlmConfigured(h.llm_configured))
      .catch(() => {});
  }, []);

  const loadConversations = async () => {
    if (!user) return;
    try {
      const res = await apiRequest<{ conversations: ConversationItem[] }>("/tutor/conversations");
      setConversations(res.conversations);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (user) {
      loadConversations();
      if (user.preferred_tutor_mode) setMode(user.preferred_tutor_mode);
    }
  }, [user]);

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

  const sendMessage = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || loading) return;
    if (!textToSend) setInput("");

    const tempUserMsg: TutorMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content,
      mode,
      citations: [],
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    setLoading(true);

    try {
      const res = await apiRequest<{
        conversation_id: string | null;
        llm_configured: boolean;
        generation_mode: string;
        content: string;
        citations: TutorCitation[];
        suggested_circuit?: CircuitDefinition | null;
      }>("/tutor/chat", {
        method: "POST",
        body: JSON.stringify({
          conversation_id: activeConvId,
          message: content,
          mode,
        }),
      });
      setLlmConfigured(res.llm_configured);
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
          mode,
          citations: res.citations,
          suggested_circuit: res.suggested_circuit,
          generation_mode: res.generation_mode,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content: `Request error: ${(err as Error).message}`,
          mode,
          citations: [],
        },
      ]);
    } finally {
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

  return (
    <AppShell
      title="AI Quantum Tutor"
      subtitle="Retrieval-Augmented Generation over quantum computing knowledge base"
      actions={
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              llmConfigured
                ? "bg-emerald-500/15 text-emerald-400"
                : "bg-amber-500/15 text-amber-400"
            }`}
          >
            {llmConfigured ? "Gemini RAG Active" : "Retrieval-Only Mode (No GEMINI_API_KEY)"}
          </span>
        </div>
      }
    >
      <div className="grid gap-4 lg:grid-cols-12 min-h-[680px]">
        {/* Chat History Sidebar */}
        <aside className="lg:col-span-3 flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-navy-800 dark:bg-navy-900">
          <button
            type="button"
            onClick={handleNewConversation}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 py-2 text-xs font-semibold text-white hover:bg-sky-500"
          >
            <MessageSquarePlus className="h-4 w-4" /> New Conversation
          </button>

          <div className="mt-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Explanation Mode
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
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
            Conversation History
          </div>
          <div className="mt-2 flex-1 space-y-1.5 overflow-y-auto max-h-96">
            {!user ? (
              <p className="text-xs text-slate-500">Sign in to persist chat history across sessions.</p>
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
                    className="p-1 text-slate-400 hover:text-rose-500 shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Main Chat Thread */}
        <section className="lg:col-span-9 flex flex-col rounded-2xl border border-slate-200 bg-white dark:border-navy-800 dark:bg-navy-900 overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.length === 0 ? (
              <div className="mx-auto max-w-2xl py-8 text-center space-y-5">
                <Bot className="mx-auto h-12 w-12 text-sky-500" />
                <div>
                  <h2 className="text-lg font-bold">Ask the QCTutor Quantum Assistant</h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Every answer searches our vector-indexed quantum computing knowledge base and cites exact source sections.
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
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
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
                            QCTutor ({m.generation_mode === "gemini_rag" ? "Gemini + RAG" : "Retrieval-Only RAG"})
                          </span>
                          <div className="flex items-center gap-2">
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
                        </div>

                        <RichMarkdown content={m.content} />

                        {m.suggested_circuit && (
                          <button
                            type="button"
                            onClick={() => handleOpenCircuit(m.suggested_circuit!)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-500"
                          >
                            <Atom className="h-4 w-4" /> Open Circuit in Studio
                          </button>
                        )}

                        {m.citations && m.citations.length > 0 && (
                          <div className="border-t border-slate-200 pt-2.5 dark:border-navy-800">
                            <div className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                              <BookOpen className="h-3.5 w-3.5" /> Retrieved Sources
                            </div>
                            <div className="grid gap-1.5 sm:grid-cols-2">
                              {m.citations.map((c) => (
                                <div
                                  key={c.chunk_id}
                                  className="rounded-lg border border-slate-200 bg-white p-2 text-[11px] dark:border-navy-800 dark:bg-navy-900"
                                >
                                  <div className="flex items-center justify-between font-semibold">
                                    <span className="truncate text-sky-500">{c.heading}</span>
                                    <span className="font-mono text-[10px] text-slate-400">
                                      {(c.similarity * 100).toFixed(0)}%
                                    </span>
                                  </div>
                                  <div className="truncate text-[10px] text-slate-400">{c.source_path}</div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
            {loading && (
              <div className="text-xs text-slate-400 animate-pulse">
                Retrieving vector chunks & generating response...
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
              placeholder="Ask about Bell states, Grover's search, Bloch spheres, Qiskit..."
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
