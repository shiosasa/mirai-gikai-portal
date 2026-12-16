import React from "react";
import { CheckCircle2, ExternalLink, GitFork } from "lucide-react";
import { CONTACT_INFO, LISTING_GUIDELINES } from "@/constants/guidelines";

export function ListingGuidelines({ className = "" }: { className?: string }) {
  return (
    <div className={`space-y-4 text-xs sm:text-sm ${className}`}>
      {/* 必須条件 */}
      <div className="space-y-2">
        <h3 className="font-bold text-emerald-900 flex items-center gap-1.5 text-sm sm:text-base">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          掲載対象（2つの基準をすべて満たすことが必須）
        </h3>
        <ol className="list-decimal pl-5 space-y-2 text-slate-700 leading-relaxed">
          {LISTING_GUIDELINES.mustConditions.map((cond) => (
            <li key={cond.id} className="pl-1">
              <span>{cond.text}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* 対応機能タグ */}
      <div className="space-y-2 pt-3 border-t border-emerald-200/50">
        <h3 className="font-bold text-emerald-900 flex items-center gap-1.5 text-sm sm:text-base">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          {LISTING_GUIDELINES.optionalConditions.title}
        </h3>
        <p className="text-xs text-slate-600 leading-relaxed">
          {LISTING_GUIDELINES.optionalConditions.items[0].text}
        </p>

        {/* 特徴タグバッジ一覧 */}
        <div className="pt-1 flex flex-wrap gap-1.5">
          {LISTING_GUIDELINES.optionalConditions.tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-white border border-emerald-300 text-emerald-800 shadow-2xs"
            >
              ✓ {tag}
            </span>
          ))}
        </div>
      </div>

      {/* 収集方法・基準 */}
      <div className="space-y-2 pt-3 border-t border-emerald-200/50">
        <h3 className="font-bold text-emerald-900 flex items-center gap-1.5 text-sm sm:text-base">
          <GitFork className="w-4 h-4 text-emerald-600 shrink-0" />
          {LISTING_GUIDELINES.discoveryMethod.title}
        </h3>
        <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600 leading-relaxed">
          {LISTING_GUIDELINES.discoveryMethod.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </div>

      {/* お問い合わせ導線 */}
      <div className="pt-3 border-t border-emerald-200/50 text-xs text-slate-600">
        <span>お問い合わせは「</span>
        <a
          href={CONTACT_INFO.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-emerald-800 underline hover:text-emerald-600"
        >
          {CONTACT_INFO.label}
          <ExternalLink className="w-3 h-3" />
        </a>
        <span>」へお願いいたします。</span>
      </div>
    </div>
  );
}
