"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, FlaskConical, Search } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { TopicIllustration } from "@/components/ui/QuantumIllustrations";
import { apiRequest } from "@/lib/api";
import { getSimpleLessonSummary, getSimpleLessonTitle } from "@/lib/lessonDisplay";
import { LessonSummary } from "@/types/quantum";

export default function LearningCenterPage() {
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [pathFilter, setPathFilter] = useState<"all" | "beginner" | "intermediate" | "advanced">("all");

  useEffect(() => {
    apiRequest<{ lessons: LessonSummary[] }>("/learning/lessons")
      .then((res) => setLessons(res.lessons))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const completedCount = lessons.filter((l) => l.completed).length;
  const pct = lessons.length ? Math.round((completedCount / lessons.length) * 100) : 0;
  const nextLesson = lessons.find((l) => !l.completed) || lessons[0];

  const filteredLessons = useMemo(() => {
    return lessons.filter((l) => {
      if (pathFilter !== "all" && l.difficulty !== pathFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const simpleTitle = getSimpleLessonTitle(l.slug, l.title).toLowerCase();
        const simpleDesc = getSimpleLessonSummary(l.slug, l.summary).toLowerCase();
        if (!simpleTitle.includes(q) && !simpleDesc.includes(q) && !l.topic_title.toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [lessons, pathFilter, search]);

  return (
    <AppShell
      title="Learn"
      subtitle="Follow a guided beginner-to-advanced path or explore hands-on experiments"
      actions={
        <div className="flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1 dark:border-slate-700 dark:bg-slate-800">
          <Link
            href="/learning"
            className="rounded-md bg-[#4F46E5] px-3 py-1.5 text-[13px] font-semibold text-white"
          >
            Lessons
          </Link>
          <Link
            href="/playground"
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium text-[#64748B] hover:text-[#0F172A] dark:text-slate-300 dark:hover:text-white"
          >
            <FlaskConical className="h-3.5 w-3.5" /> Playground
          </Link>
        </div>
      }
    >
      {loading ? (
        <div className="py-12 text-center text-[15px] text-[#64748B]">Loading lessons...</div>
      ) : (
        <div className="space-y-6">
          {/* Progress Bar + Next Up */}
          <div className="flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
            <div className="flex-1 space-y-2">
              <div className="flex items-center justify-between text-[14px]">
                <span className="font-semibold text-[#0F172A] dark:text-white">
                  Curriculum Progress
                </span>
                <span className="font-medium text-[#4F46E5] dark:text-indigo-400">
                  {completedCount} of {lessons.length} completed ({pct}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-[#4F46E5] transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            {nextLesson && (
              <Link
                href={`/learning/${nextLesson.slug}`}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#4F46E5] px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-indigo-700 shrink-0"
              >
                {completedCount > 0 ? "Continue Next Lesson" : "Start Lesson 1"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: "All Levels" },
                  { id: "beginner", label: "Beginner" },
                  { id: "intermediate", label: "Intermediate" },
                  { id: "advanced", label: "Advanced" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPathFilter(tab.id)}
                  className={`rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                    pathFilter === tab.id
                      ? "bg-[#4F46E5] text-white"
                      : "border border-[#E2E8F0] bg-[#FFFFFF] text-[#64748B] hover:border-[#4F46E5] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search lessons..."
                aria-label="Search lessons"
                className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] py-1.5 pl-9 pr-3 text-[14px] text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Clean Lesson Cards */}
          {filteredLessons.length === 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-10 text-center text-[15px] text-[#64748B] dark:border-slate-800 dark:bg-slate-900">
              No lessons match your filter.
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredLessons.map((lesson) => {
                const simpleTitle = getSimpleLessonTitle(lesson.slug, lesson.title);
                const shortDesc = getSimpleLessonSummary(lesson.slug, lesson.summary);
                return (
                  <div
                    key={lesson.id}
                    className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 hover:border-[#4F46E5] transition-colors dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div>
                      <div className="mb-3 overflow-hidden rounded-lg">
                        <TopicIllustration topicSlug={lesson.topic_slug} className="w-full h-20" />
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[12px]">
                        <span className="inline-flex items-center gap-1 text-[#64748B] dark:text-slate-400">
                          <Clock className="h-3.5 w-3.5" /> {lesson.estimated_minutes} min
                        </span>
                        {lesson.completed ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#16A34A]">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                          </span>
                        ) : (
                          <span className="rounded-full bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 font-medium capitalize text-[#64748B] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            {lesson.difficulty}
                          </span>
                        )}
                      </div>

                      <h2 className="mt-2.5 text-[18px] font-semibold text-[#0F172A] dark:text-white leading-snug">
                        {lesson.order_index}. {simpleTitle}
                      </h2>
                      <p className="mt-1.5 text-[14px] leading-relaxed text-[#64748B] dark:text-slate-400 line-clamp-2">
                        {shortDesc}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
                      <Link
                        href={`/learning/${lesson.slug}`}
                        className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-[14px] font-semibold transition-colors ${
                          lesson.completed
                            ? "border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                            : "bg-[#4F46E5] text-white hover:bg-indigo-700"
                        }`}
                      >
                        {lesson.completed ? "Continue / Review" : "Start Lesson"}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
