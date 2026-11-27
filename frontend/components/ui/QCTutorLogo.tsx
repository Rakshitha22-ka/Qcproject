import React from "react";

interface LogoProps {
  size?: number;
  showText?: boolean;
  className?: string;
}

export function QCTutorLogo({ size = 32, showText = true, className = "" }: LogoProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="QCTutor Logo"
        className="shrink-0"
      >
        <rect x="2" y="2" width="36" height="36" rx="10" fill="#4F46E5" />
        <ellipse
          cx="20"
          cy="20"
          rx="11.5"
          ry="4.8"
          transform="rotate(-32 20 20)"
          stroke="#FFFFFF"
          strokeOpacity="0.88"
          strokeWidth="1.6"
        />
        <ellipse
          cx="20"
          cy="20"
          rx="11.5"
          ry="4.8"
          transform="rotate(32 20 20)"
          stroke="#C7D2FE"
          strokeWidth="1.6"
        />
        <circle cx="20" cy="20" r="2.6" fill="#FFFFFF" />
      </svg>
      {showText && (
        <div className="flex flex-col leading-none">
          <span className="text-[16px] font-bold tracking-tight text-[#0F172A] dark:text-white">
            QC<span className="text-[#4F46E5] dark:text-indigo-400">Tutor</span>
          </span>
          <span className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">
            Learn Quantum Computing
          </span>
        </div>
      )}
    </div>
  );
}
