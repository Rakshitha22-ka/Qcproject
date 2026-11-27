"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, Clock } from "lucide-react";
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

  return (
    <AppShell
      title="Quantum Learning Center"
      subtitle="18 structured interactive lessons with KaTeX derivations and runnable Circuit Studio examples"
    >
      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading quantum curriculum...</div>
      ) : (
        <div className="space-y-8">
          {/* Course Progress Bar */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <div className="flex items-center gap-2 font-bold">
                <BookOpen className="h-4 w-4 text-sky-500" />
                Curriculum Progress
              </div>
              <span className="font-mono text-xs font-semibold text-sky-500">
                {completedCount} / {lessons.length} lessons completed ({pct}%)
              </span>
            </div>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-navy-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-400 transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {topics.map((topic) => {
            const topicLessons = lessons.filter((l) => l.topic_id === topic.id);
            return (
              <section key={topic.id} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold">{topic.title}</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{topic.description}</p>
                  </div>
                  <Link
                    href={`/quizzes/${topic.slug}`}
                    className="rounded-xl border border-violet-500/40 bg-violet-500/10 px-3 py-1.5 text-xs font-semibold text-violet-400 hover:bg-violet-500/20"
                  >
                    Take Topic Quiz
                  </Link>
                </div>

                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {topicLessons.map((lesson) => (
                    <Link
                      key={lesson.id}
                      href={`/learning/${lesson.slug}`}
                      className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 hover:border-sky-500 transition dark:border-navy-800 dark:bg-navy-900"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono uppercase dark:bg-navy-850">
                            Lesson {lesson.order_index} • {lesson.difficulty}
                          </span>
                          {lesson.completed && (
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-500">
                              <CheckCircle2 className="h-3.5 w-3.5" /> Done
                            </span>
                          )}
                        </div>
                        <h3 className="mt-2.5 text-sm font-bold group-hover:text-sky-500 transition">
                          {lesson.title}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                          {lesson.summary}
                        </p>
                      </div>
                      <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" /> {lesson.estimated_minutes} min
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-sky-500">
                          Read <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
