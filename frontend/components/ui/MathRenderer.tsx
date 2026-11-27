"use client";

import React from "react";
import katex from "katex";

interface KatexBlockProps {
  tex: string;
  displayMode?: boolean;
  className?: string;
}

export function KatexMath({ tex, displayMode = false, className = "" }: KatexBlockProps) {
  let html = "";
  try {
    html = katex.renderToString(tex, {
      displayMode,
      throwOnError: false,
      strict: false,
    });
  } catch {
    html = tex;
  }
  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function renderInlineSegments(line: string): React.ReactNode[] {
  // Handle $$...$$ or $...$ and **bold** and `code`
  const parts = line.split(/(\$\$[^$]+\$\$|\$[^$\n]+\$|`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith("$$") && part.endsWith("$$")) {
      return <KatexMath key={idx} tex={part.slice(2, -2)} displayMode={true} className="my-2 block overflow-x-auto" />;
    }
    if (part.startsWith("$") && part.endsWith("$")) {
      return <KatexMath key={idx} tex={part.slice(1, -1)} displayMode={false} className="mx-0.5" />;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={idx}
          className="rounded bg-[#EEF2FF] px-1.5 py-0.5 font-mono text-[13px] text-[#4338CA] dark:bg-slate-800 dark:text-indigo-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-[#0F172A] dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function RichMarkdown({ content }: { content: string }) {
  // Split fenced code blocks first
  const segments = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-3 text-[15px] leading-7 text-[#0F172A] dark:text-slate-200">
      {segments.map((seg, sIdx) => {
        if (seg.startsWith("```") && seg.endsWith("```")) {
          const inner = seg.slice(3, -3);
          const nlIdx = inner.indexOf("\n");
          const lang = nlIdx !== -1 ? inner.slice(0, nlIdx).trim() : "";
          const code = nlIdx !== -1 ? inner.slice(nlIdx + 1) : inner;
          return (
            <div
              key={sIdx}
              className="overflow-x-auto rounded-lg border border-[#E2E8F0] bg-[#0F172A] p-3.5 font-mono text-[13px] text-slate-100 dark:border-slate-700"
            >
              {lang && (
                <div className="mb-1.5 text-[10px] uppercase tracking-wider text-slate-400">
                  {lang}
                </div>
              )}
              <pre className="whitespace-pre-wrap">{code.trim()}</pre>
            </div>
          );
        }

        const lines = seg.split("\n");
        return (
          <div key={sIdx} className="space-y-1.5">
            {lines.map((line, lIdx) => {
              const trimmed = line.trim();
              if (!trimmed) return <div key={lIdx} className="h-1" />;
              if (trimmed === "---") {
                return <hr key={lIdx} className="my-2 border-slate-200 dark:border-navy-700" />;
              }
              if (trimmed.startsWith("### ")) {
                return (
                  <h4 key={lIdx} className="pt-2 text-sm font-bold text-slate-900 dark:text-sky-300">
                    {renderInlineSegments(trimmed.slice(4))}
                  </h4>
                );
              }
              if (trimmed.startsWith("## ")) {
                return (
                  <h3 key={lIdx} className="pt-2 text-base font-bold text-slate-900 dark:text-white">
                    {renderInlineSegments(trimmed.slice(3))}
                  </h3>
                );
              }
              if (trimmed.startsWith("- ") || /^\d+\.\s/.test(trimmed)) {
                const textBody = trimmed.startsWith("- ")
                  ? trimmed.slice(2)
                  : trimmed.replace(/^\d+\.\s/, "");
                const prefix = trimmed.startsWith("- ") ? "•" : trimmed.match(/^\d+\./)?.[0] || "•";
                return (
                  <div key={lIdx} className="flex gap-2 pl-2">
                    <span className="font-semibold text-sky-500">{prefix}</span>
                    <div className="flex-1">{renderInlineSegments(textBody)}</div>
                  </div>
                );
              }
              return <p key={lIdx}>{renderInlineSegments(line)}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
}
