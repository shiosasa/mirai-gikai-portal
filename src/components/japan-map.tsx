"use client";

import React, { useState } from "react";
import {
  REGIONS,
  formatPrefectureCountLabel,
  formatShortPrefectureName,
  getPrefectureTileVisual,
} from "./japan-map-data";

type JapanMapProps = {
  selectedRegion: string;
  selectedPrefecture: string;
  onSelectRegion: (region: string) => void;
  onSelectPrefecture: (prefecture: string) => void;
  siteCounts: Record<string, number>;
  prefectureCounts: Record<string, number>;
};

export function JapanMap({
  selectedRegion,
  selectedPrefecture,
  onSelectRegion,
  onSelectPrefecture,
  siteCounts,
  prefectureCounts,
}: JapanMapProps) {
  const [hoveredPrefecture, setHoveredPrefecture] = useState<string | null>(
    null
  );

  // 凡例リスト（REGIONS の定義から色を取得して地図と必ず一致させる）
  const regionColorById = new Map(REGIONS.map((r) => [r.id, r.color]));
  const LEGEND_ITEMS = [
    { label: "北海道・東北", sub: "北海道・東北地方" },
    { label: "関東", sub: "東京・神奈川・千葉など" },
    { label: "中部", sub: "愛知・静岡・岐阜など" },
    { label: "近畿", sub: "大阪・兵庫・京都など" },
    { label: "中国・四国", sub: "広島・岡山・四国など" },
    { label: "九州・沖縄", sub: "福岡・大分・沖縄など" },
  ].map((item) => ({
    ...item,
    color: regionColorById.get(item.label as (typeof REGIONS)[number]["id"]) ?? "#cbd5e1",
  }));

  const isAllSelected =
    selectedRegion === "すべて" && selectedPrefecture === "すべて";

  const activeTooltipLabel = hoveredPrefecture
    ? formatPrefectureCountLabel(
        hoveredPrefecture,
        prefectureCounts[hoveredPrefecture] ?? 0
      )
    : selectedPrefecture !== "すべて"
      ? `選択中: ${formatPrefectureCountLabel(
          selectedPrefecture,
          prefectureCounts[selectedPrefecture] ?? 0
        )}`
      : selectedRegion !== "すべて"
        ? `地方選択中: ${selectedRegion}（${siteCounts[selectedRegion] ?? 0}件）`
        : "都道府県タイルにカーソルを合わせると件数を表示します";

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-4">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2">
            <span>🗾</span> 日本列島ブロックマップから探す
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            左の地図は都道府県単位、右のリストは地方ブロック単位で絞り込めます
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            onSelectRegion("すべて");
            onSelectPrefecture("すべて");
          }}
          className={`text-xs px-3.5 py-1.5 rounded-full border font-bold transition-all ${
            isAllSelected
              ? "bg-slate-800 text-white border-slate-800 shadow-sm"
              : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200"
          }`}
        >
          全国すべて ({siteCounts["すべて"] ?? 0}件)
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* SVG ブロック日本地図（47都道府県タイル単位） */}
        <div className="lg:col-span-8 w-full max-w-[540px] mx-auto bg-slate-50/50 rounded-xl p-3 border border-slate-100 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <span
              className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${
                hoveredPrefecture ||
                selectedPrefecture !== "すべて" ||
                selectedRegion !== "すべて"
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-500 border-slate-200"
              }`}
            >
              {activeTooltipLabel}
            </span>
            <span className="text-[11px] text-slate-400">
              薄い色: 0件 / 濃い色: サイトあり
            </span>
          </div>

          <svg
            viewBox="0 0 710 680"
            className="w-full h-auto select-none"
            style={{ filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.03))" }}
          >
            {/* 沖縄の区切り線（沖縄ブロックの下に水平線、右に斜め上） */}
            <path
              d="M 21 436 L 115 436 L 175 355"
              fill="none"
              stroke="#64748b"
              strokeWidth="2"
            />

            {REGIONS.map((region) => {
              const isRegionHighlighted =
                selectedPrefecture === "すべて" && selectedRegion === region.id;

              return region.rects.map((rect) => {
                const count = prefectureCounts[rect.prefecture] ?? 0;
                const isPrefSelected = selectedPrefecture === rect.prefecture;
                const isHovered = hoveredPrefecture === rect.prefecture;
                const visual = getPrefectureTileVisual({
                  count,
                  isSelected: isPrefSelected,
                  isRegionHighlighted,
                  isHovered,
                  region,
                });
                const label = formatPrefectureCountLabel(
                  rect.prefecture,
                  count
                );
                const shortName = formatShortPrefectureName(rect.prefecture);
                const fontSize =
                  rect.prefecture === "北海道"
                    ? "15px"
                    : shortName.length >= 3 && rect.w < 50
                      ? "9.5px"
                      : "11px";

                const handleTogglePref = () => {
                  onSelectPrefecture(isPrefSelected ? "すべて" : rect.prefecture);
                };

                return (
                  <g
                    key={rect.prefecture}
                    role="button"
                    tabIndex={0}
                    aria-label={label}
                    aria-pressed={isPrefSelected}
                    className="cursor-pointer focus:outline-none"
                    onClick={handleTogglePref}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleTogglePref();
                      }
                    }}
                    onMouseEnter={() => setHoveredPrefecture(rect.prefecture)}
                    onMouseLeave={() => setHoveredPrefecture(null)}
                    onFocus={() => setHoveredPrefecture(rect.prefecture)}
                    onBlur={() => setHoveredPrefecture(null)}
                  >
                    <title>{label}</title>
                    {/* 影 */}
                    <rect
                      x={rect.x + 3}
                      y={rect.y + 3}
                      width={rect.w}
                      height={rect.h}
                      rx={3}
                      fill="#64748b"
                      opacity={isPrefSelected || count > 0 ? 0.25 : 0.1}
                    />
                    {/* 都道府県タイル本体 */}
                    <rect
                      x={rect.x}
                      y={rect.y}
                      width={rect.w}
                      height={rect.h}
                      rx={5}
                      fill={visual.fill}
                      fillOpacity={visual.fillOpacity}
                      stroke={visual.stroke}
                      strokeWidth={visual.strokeWidth}
                      className="transition-all duration-150"
                    />
                    {/* タイル内の都道府県名 */}
                    <text
                      x={rect.x + rect.w / 2}
                      y={rect.y + rect.h / 2}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={isPrefSelected ? "#ffffff" : "#0f172a"}
                      fillOpacity={
                        isPrefSelected || count > 0 || isRegionHighlighted || isHovered
                          ? 1
                          : 0.6
                      }
                      className="font-bold pointer-events-none select-none"
                      style={{ fontSize }}
                    >
                      {shortName}
                    </text>
                  </g>
                );
              });
            })}
          </svg>
        </div>

        {/* 右側の凡例・地方別ボタンリスト */}
        <div className="lg:col-span-4 flex flex-col gap-2">
          <div className="text-xs font-bold text-slate-500 mb-1">
            地方別リスト:
          </div>
          {LEGEND_ITEMS.map((item) => {
            const isSelected =
              selectedPrefecture === "すべて" && selectedRegion === item.label;
            const count = siteCounts[item.label] ?? 0;

            return (
              <button
                type="button"
                key={item.label}
                onClick={() => onSelectRegion(isSelected ? "すべて" : item.label)}
                className={`flex items-center justify-between p-2.5 rounded-xl border text-xs font-bold transition-all ${
                  isSelected
                    ? "bg-slate-900 text-white border-slate-900 shadow-sm scale-102"
                    : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="w-3.5 h-3.5 rounded-sm border border-slate-900 shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span>{item.label}</span>
                </div>
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-full ${
                    isSelected
                      ? "bg-white/20 text-white"
                      : "bg-white text-slate-600 border border-slate-200"
                  }`}
                >
                  {count}件
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

