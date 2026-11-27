import React from "react";

export function LearnQuantumIllustration({ className = "w-full h-24" }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 90" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="4" width="172" height="82" rx="12" fill="#F8FAFC" stroke="#E2E8F0" />
      <circle cx="52" cy="45" r="24" fill="#EEF2FF" stroke="#4F46E5" strokeWidth="1.6" />
      <ellipse cx="52" cy="45" rx="24" ry="8" stroke="#818CF8" strokeDasharray="3 3" strokeWidth="1.2" />
      <line x1="52" y1="45" x2="68" y2="27" stroke="#4F46E5" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="68" cy="27" r="3.5" fill="#4F46E5" />
      <text x="88" y="34" fill="#0F172A" fontSize="11" fontWeight="600" fontFamily="sans-serif">
        |0⟩ and |1⟩
      </text>
      <rect x="88" y="44" width="68" height="7" rx="3.5" fill="#E2E8F0" />
      <rect x="88" y="44" width="38" height="7" rx="3.5" fill="#4F46E5" />
      <rect x="88" y="57" width="68" height="7" rx="3.5" fill="#E2E8F0" />
      <rect x="88" y="57" width="30" height="7" rx="3.5" fill="#16A34A" />
    </svg>
  );
}

export function CircuitBuilderIllustration({ className = "w-full h-24" }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 90" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="4" width="172" height="82" rx="12" fill="#F8FAFC" stroke="#E2E8F0" />
      <line x1="22" y1="31" x2="158" y2="31" stroke="#CBD5E1" strokeWidth="2" />
      <line x1="22" y1="59" x2="158" y2="59" stroke="#CBD5E1" strokeWidth="2" />
      <rect x="42" y="19" width="24" height="24" rx="6" fill="#4F46E5" />
      <text x="54" y="35" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700" fontFamily="monospace">
        H
      </text>
      <line x1="100" y1="31" x2="100" y2="59" stroke="#4F46E5" strokeWidth="2" />
      <circle cx="100" cy="31" r="4.5" fill="#4F46E5" />
      <circle cx="100" cy="59" r="9" fill="#FFFFFF" stroke="#4F46E5" strokeWidth="2" />
      <line x1="100" y1="53" x2="100" y2="65" stroke="#4F46E5" strokeWidth="2" />
      <line x1="94" y1="59" x2="106" y2="59" stroke="#4F46E5" strokeWidth="2" />
      <rect x="132" y="21" width="20" height="20" rx="5" fill="#EEF2FF" stroke="#4F46E5" strokeWidth="1.5" />
      <path d="M136 35 a6 6 0 0 1 12 0" stroke="#4F46E5" strokeWidth="1.5" />
      <rect x="132" y="49" width="20" height="20" rx="5" fill="#EEF2FF" stroke="#4F46E5" strokeWidth="1.5" />
      <path d="M136 63 a6 6 0 0 1 12 0" stroke="#4F46E5" strokeWidth="1.5" />
    </svg>
  );
}

export function AITutorIllustration({ className = "w-full h-24" }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 90" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="4" width="172" height="82" rx="12" fill="#F8FAFC" stroke="#E2E8F0" />
      <rect x="64" y="15" width="96" height="20" rx="8" fill="#4F46E5" />
      <rect x="76" y="23" width="66" height="4" rx="2" fill="#FFFFFF" fillOpacity="0.9" />
      <rect x="20" y="42" width="118" height="32" rx="8" fill="#FFFFFF" stroke="#E2E8F0" />
      <rect x="30" y="50" width="84" height="4" rx="2" fill="#0F172A" fillOpacity="0.7" />
      <rect x="30" y="59" width="60" height="4" rx="2" fill="#64748B" fillOpacity="0.6" />
      <circle cx="152" cy="58" r="10" fill="#EEF2FF" stroke="#4F46E5" strokeWidth="1.5" />
      <text x="152" y="61" textAnchor="middle" fill="#4F46E5" fontSize="8" fontWeight="700" fontFamily="monospace">
        |ψ⟩
      </text>
    </svg>
  );
}

export function PracticeIllustration({ className = "w-full h-24" }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 90" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="4" width="172" height="82" rx="12" fill="#F8FAFC" stroke="#E2E8F0" />
      <circle cx="38" cy="30" r="9" fill="#16A34A" fillOpacity="0.15" stroke="#16A34A" strokeWidth="1.6" />
      <path d="M34 30 l3 3 l5 -6" stroke="#16A34A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="56" y="26" width="94" height="8" rx="4" fill="#E2E8F0" />
      <rect x="56" y="26" width="70" height="8" rx="4" fill="#4F46E5" />
      <circle cx="38" cy="58" r="9" fill="#EEF2FF" stroke="#4F46E5" strokeWidth="1.6" />
      <circle cx="38" cy="58" r="3" fill="#4F46E5" />
      <rect x="56" y="54" width="94" height="8" rx="4" fill="#E2E8F0" />
      <rect x="56" y="54" width="46" height="8" rx="4" fill="#818CF8" />
    </svg>
  );
}

export function TopicIllustration({ topicSlug, className = "w-full h-20" }: { topicSlug: string; className?: string }) {
  if (topicSlug.includes("gates") || topicSlug.includes("circuit")) {
    return <CircuitBuilderIllustration className={className} />;
  }
  if (topicSlug.includes("entanglement")) {
    return (
      <svg viewBox="0 0 180 80" fill="none" className={className} aria-hidden="true">
        <rect x="4" y="4" width="172" height="72" rx="10" fill="#F8FAFC" stroke="#E2E8F0" />
        <circle cx="62" cy="40" r="18" fill="#EEF2FF" stroke="#4F46E5" strokeWidth="1.6" />
        <circle cx="118" cy="40" r="18" fill="#EEF2FF" stroke="#4F46E5" strokeWidth="1.6" />
        <path d="M80 40 C90 26, 90 54, 100 40" stroke="#4F46E5" strokeWidth="2" />
        <circle cx="62" cy="40" r="4" fill="#4F46E5" />
        <circle cx="118" cy="40" r="4" fill="#4F46E5" />
      </svg>
    );
  }
  if (topicSlug.includes("interference") || topicSlug.includes("algorithm")) {
    return (
      <svg viewBox="0 0 180 80" fill="none" className={className} aria-hidden="true">
        <rect x="4" y="4" width="172" height="72" rx="10" fill="#F8FAFC" stroke="#E2E8F0" />
        <path d="M18 44 Q42 18 66 44 T114 44 T162 44" stroke="#94A3B8" strokeWidth="1.6" strokeDasharray="3 3" />
        <path d="M18 44 Q42 10 66 44 T114 44 T162 44" stroke="#4F46E5" strokeWidth="2.2" />
      </svg>
    );
  }
  return <LearnQuantumIllustration className={className} />;
}
