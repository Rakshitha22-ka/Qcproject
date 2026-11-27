"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Atom, BookOpen, CheckCircle2, Clock, Search, Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { apiRequest } from "@/lib/api";
import { LessonSummary } from "@/types/quantum";

interface TopicGroup {
  id: string;
  slug: string;
  title: string;
  description: string;
  order_index: number;
  difficulty: string;
}

export default function LearningCenterPage() {
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [topics, setTopics] = useState<TopicGroup[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [pathFilter, setPathFilter] = useState<"all" | "beginner" | "intermediate" | "advanced">("all");
  const [topicFilter, setTopicFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "completed" | "incomplete">("all");

  useEffect(() => {
    apiRequest<{ lessons: LessonSummary[]; topics: TopicGroup[] }>("/learning/lessons")
      .then((res) => {
        setLessons(res.lessons);
        setTopics(res.topics);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const completedCount = lessons.filter((l) => l.completed).length;
  const pct = lessons.length ? Math.round((completedCount / lessons.length) * 100) : 0;
  const continueLesson = lessons.find((l) => !l.completed) || lessons[0];

  const filteredLessons = useMemo(() => {
    return lessons.filter((l) => {
      if (pathFilter !== "all" && l.difficulty !== pathFilter) return false;
      if (topicFilter !== "all" && l.topic_slug !== topicFilter) return false;
      if (statusFilter === "completed" && !l.completed) return false;
      if (statusFilter === "incomplete" && l.completed) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !l.title.toLowerCase().includes(q) &&
          !l.summary.toLowerCase().includes(q) &&
          !l.topic_title.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [lessons, pathFilter, topicFilter, statusFilter, search]);

  return (
    <AppShell
      title="Quantum Learning Center"
      subtitle="Start from zero with intuitive analogies, interactive experiments, verified videos, and step-by-step math"
    >
      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading quantum curriculum...</div>
      ) : (
        <div className="space-y-6">
          {/* Continue Learning + Curriculum Progress */}
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <div className="flex items-center gap-2 font-bold">
                  <BookOpen className="h-4 w-4 text-sky-500" />
                  Your Curriculum Progress
                </div>
                <span className="font-mono text-xs font-semibold text-sky-500">
                  {completedCount} / {lessons.length} lessons completed ({pct}%)
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-navy-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-400 transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex flex-wrap gap-2 pt-1 text-xs text-slate-500 dark:text-slate-400">
                <span>1. Foundations</span> → <span>2. Superposition</span> → <span>3. Gates</span> → <span>4. Entanglement</span> → <span>5. Interference</span> → <span>6. Algorithms</span>
              </div>
            </div>

            {continueLesson && (
              <div className="lg:col-span-5 flex items-center justify-between gap-4 rounded-2xl border border-sky-500/35 bg-sky-500/10 p-5">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                    {completedCount > 0 ? "Continue Where You Left Off" : "Start Here (Recommended)"}
                  </div>
                  <div className="mt-1 truncate text-base font-bold">{continueLesson.title}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-300">
                    Lesson {continueLesson.order_index} • {continueLesson.estimated_minutes} min
                  </div>
                </div>
                <Link
                  href={`/learning/${continueLesson.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-sky-500 shrink-0"
                >
                  {completedCount > 0 ? "Continue" : "Start"} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </div>

          {/* Learning Path Tabs + Search & Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-navy-800 dark:bg-navy-900">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: "All Paths" },
                  { id: "beginner", label: "Beginner Path" },
                  { id: "intermediate", label: "Intermediate Path" },
                  { id: "advanced", label: "Advanced Path" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPathFilter(tab.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    pathFilter === tab.id
                      ? "bg-sky-600 text-white"
                      : "border border-slate-200 hover:border-sky-400 dark:border-navy-700"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search lessons..."
                  className="rounded-xl border border-slate-300 bg-slate-50 py-1.5 pl-8 pr-3 text-xs dark:border-navy-700 dark:bg-navy-950"
                />
              </div>
              <select
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
                aria-label="Filter by topic"
                className="rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-navy-700 dark:bg-navy-950"
              >
                <option value="all">All Topics</option>
                {topics.map((t) => (
                  <option key={t.id} value={t.slug}>{t.title}</option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as "all" | "completed" | "incomplete")}
                aria-label="Filter by completion"
                className="rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-navy-700 dark:bg-navy-950"
              >
                <option value="all">All Status</option>
                <option value="incomplete">Unfinished</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          {/* Filtered Course Cards */}
          {filteredLessons.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-navy-800 dark:bg-navy-900">
              No lessons match your current search or filters.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredLessons.map((lesson) => (
                <Link
                  key={lesson.id}
                  href={`/learning/${lesson.slug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 hover:border-sky-500 hover:shadow-md transition dark:border-navy-800 dark:bg-navy-900"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-0.5 font-semibold text-sky-500">
                        <Atom className="h-3 w-3" /> {lesson.topic_title}
                      </span>
                      {lesson.completed ? (
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Done
                        </span>
                      ) : (
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono uppercase dark:bg-navy-850">
                          {lesson.difficulty}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3 text-base font-bold group-hover:text-sky-500 transition">
                      {lesson.order_index}. {lesson.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {lesson.summary}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 text-xs dark:border-navy-800">
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <Clock className="h-3.5 w-3.5" /> {lesson.estimated_minutes} min
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-sky-500">
                      <Sparkles className="h-3.5 w-3.5" /> {lesson.completed ? "Review" : "Start Learning"}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
