import React from "react";

interface LogoProps {
  size?: number;
  showText?: boolean;
  className?: string;
}

export function QCTutorLogo({ size = 34, showText = true, className = "" }: LogoProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="QCTutor Quantum Symbol"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="qcLogoGrad" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="55%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
        </defs>
        <rect
          x="3"
          y="3"
          width="42"
          height="42"
          rx="12"
          className="fill-navy-900 dark:fill-navy-900"
          stroke="url(#qcLogoGrad)"
          strokeWidth="2"
        />
        {/* Quantum Bloch Orbitals */}
        <ellipse
          cx="24"
          cy="24"
          rx="14"
          ry="6"
          transform="rotate(-30 24 24)"
          stroke="#38BDF8"
          strokeWidth="1.8"
          strokeOpacity="0.85"
        />
        <ellipse
          cx="24"
          cy="24"
          rx="14"
          ry="6"
          transform="rotate(30 24 24)"
          stroke="#8B5CF6"
          strokeWidth="1.8"
          strokeOpacity="0.85"
        />
        <circle cx="24" cy="24" r="10.5" stroke="#3B82F6" strokeWidth="1.4" strokeDasharray="3 2.5" />
        {/* State Vector Arrow & Core Qubit Node */}
        <line x1="24" y1="24" x2="31" y2="15" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="31.5" cy="14.5" r="2.6" fill="#06B6D4" />
        <circle cx="24" cy="24" r="3.2" fill="url(#qcLogoGrad)" />
      </svg>
      {showText && (
        <div className="flex flex-col leading-none">
          <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
            QC<span className="text-sky-500">Tutor</span>
          </span>
          <span className="text-[10px] font-medium tracking-wider text-slate-500 dark:text-slate-400 uppercase">
            Quantum Studio
          </span>
        </div>
      )}
    </div>
  );
}
