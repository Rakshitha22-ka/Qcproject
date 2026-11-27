"use client";

import React, { useState } from "react";
import { ExternalLink, Play, Video } from "lucide-react";
import { LessonVideo } from "@/types/quantum";

export function WatchAndLearnCard({ video }: { video: LessonVideo | null }) {
  const [loaded, setLoaded] = useState(false);

  if (!video) return null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
            <Video className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold">Watch & Learn (Optional Video Explainer)</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {video.creator} • {video.duration}
            </p>
          </div>
        </div>
        <a
          href={video.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:border-sky-500 dark:border-navy-700"
        >
          Open on YouTube <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      <div>
        <div className="text-sm font-bold text-sky-500">{video.title}</div>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{video.description}</p>
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
          <strong>Learning Objective:</strong> {video.objective}
        </p>
      </div>

      {/* Lazy click-to-load embed facade prevents unnecessary initial network/iframe overhead */}
      {!loaded ? (
        <button
          type="button"
          onClick={() => setLoaded(true)}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-navy-700 bg-navy-950 py-10 text-sm font-semibold text-white hover:border-sky-500 transition"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-600 text-white shadow-lg">
            <Play className="h-5 w-5 fill-current ml-0.5" />
          </span>
          <span>Load Educational Video Player</span>
        </button>
      ) : (
        <div className="aspect-video w-full overflow-hidden rounded-xl border border-slate-200 dark:border-navy-800 bg-black">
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
