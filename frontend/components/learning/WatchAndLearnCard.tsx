"use client";

import React, { useState } from "react";
import { ExternalLink, Play, Video } from "lucide-react";
import { LessonVideo } from "@/types/quantum";

export function WatchAndLearnCard({ video }: { video: LessonVideo | null }) {
  const [loaded, setLoaded] = useState(false);

  if (!video) return null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#4F46E5] dark:bg-indigo-500/20 dark:text-indigo-300">
            <Video className="h-4 w-4" />
          </div>
          <div>
            <div className="text-[14px] font-semibold text-[#0F172A] dark:text-white">{video.title}</div>
            <p className="text-[12px] text-[#64748B] dark:text-slate-400">
              {video.creator} • {video.duration}
            </p>
          </div>
        </div>
        <a
          href={video.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-[12px] font-medium text-[#0F172A] hover:border-[#4F46E5] dark:border-slate-700 dark:text-slate-200"
        >
          Open on YouTube <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      <p className="text-[13px] text-[#64748B] dark:text-slate-300">{video.description}</p>

      {!loaded ? (
        <button
          type="button"
          onClick={() => setLoaded(true)}
          className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-8 text-[14px] font-semibold text-[#0F172A] hover:border-[#4F46E5] dark:border-slate-700 dark:bg-slate-800 dark:text-white transition-colors"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#4F46E5] text-white">
            <Play className="h-4 w-4 fill-current ml-0.5" />
          </span>
          <span>Load Video Player</span>
        </button>
      ) : (
        <div className="aspect-video w-full overflow-hidden rounded-lg border border-[#E2E8F0] bg-black dark:border-slate-800">
          <iframe
            className="h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${video.youtube_id}?rel=0`}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
          />
        </div>
      )}
    </div>
  );
}
