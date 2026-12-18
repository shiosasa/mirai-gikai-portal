import type { RegionCategory } from "../types/portal.ts";

export type PrefectureRect = {
  prefecture: string;
  x: number;
  y: number;
  w: number;
  h: number;
};

export type RegionDef = {
  id: RegionCategory;
  name: string;
  color: string;
  hoverColor: string;
  selectedColor: string;
  borderColor: string;
  textColor: string;
  rects: PrefectureRect[];
  center: { x: number; y: number };
};

/**
 * 都道府県ごとの登録サイト数を集計する純粋関数。
 */
export function countSitesByPrefecture(
  sites: ReadonlyArray<{ prefecture?: string | null }>
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const site of sites) {
    const pref = site.prefecture?.trim();
    if (!pref) continue;
    counts[pref] = (counts[pref] ?? 0) + 1;
  }
  return counts;
}

/**
 * タイル内表示向けに末尾の「都・府・県」を除いた短縮名を生成する。
 */
export function formatShortPrefectureName(prefecture: string): string {
  if (prefecture === "北海道") return "北海道";
  return prefecture.replace(/[都府県]$/, "");
}

/**
 * ツールチップやラベル向けの「都道府県名（〇件）」文字列を生成する。
 */
export function formatPrefectureCountLabel(
  prefecture: string,
  count: number
): string {
  return `${prefecture}（${count}件）`;
}

/**
 * サイト数と選択状態に応じた都道府県タイルの塗り・透明度・枠線を計算する。
 */
export function getPrefectureTileVisual({
  count,
  isSelected,
  isRegionHighlighted,
  isHovered,
  region,
}: {
  count: number;
  isSelected: boolean;
  isRegionHighlighted: boolean;
  isHovered: boolean;
  region: Pick<RegionDef, "color" | "hoverColor" | "selectedColor">;
}): {
  fill: string;
  fillOpacity: number;
  stroke: string;
  strokeWidth: number;
} {
  if (isSelected) {
    return {
      fill: region.selectedColor,
      fillOpacity: 1,
      stroke: "#0f172a",
      strokeWidth: 2.8,
    };
  }

  let baseOpacity = 0.22;
  if (count === 1) {
    baseOpacity = 0.68;
  } else if (count === 2) {
    baseOpacity = 0.85;
  } else if (count >= 3) {
    baseOpacity = 1;
  }

  if (isRegionHighlighted) {
    baseOpacity = Math.max(baseOpacity, count > 0 ? 0.85 : 0.45);
  }
  if (isHovered) {
    baseOpacity = Math.max(baseOpacity, count > 0 ? 0.95 : 0.55);
  }

  const fill =
    isHovered || count >= 3
      ? region.hoverColor
      : region.color;

  return {
    fill,
    fillOpacity: baseOpacity,
    stroke: isRegionHighlighted || isHovered ? "#0f172a" : "#334155",
    strokeWidth: isRegionHighlighted ? 2.2 : isHovered ? 2 : count > 0 ? 1.5 : 1,
  };
}

// 添付画像（シンプル日本地図・47都道府県）に基づいたブロック日本地図の座標定義
export const REGIONS: RegionDef[] = [
  {
    id: "北海道・東北", // 北海道
    name: "北海道",
    color: "#7dd3fc",        // 水色
    hoverColor: "#38bdf8",
    selectedColor: "#0284c7",
    borderColor: "#0369a1",
    textColor: "#082f49",
    rects: [
      { prefecture: "北海道", x: 552, y: 19, w: 128, h: 131 }, // 北海道大ブロック
    ],
    center: { x: 616, y: 84 },
  },
  {
    id: "北海道・東北", // 東北 (6県)
    name: "東北",
    color: "#7dd3fc",        // 水色（北海道・東北と統一）
    hoverColor: "#38bdf8",
    selectedColor: "#0284c7",
    borderColor: "#0369a1",
    textColor: "#082f49",
    rects: [
      { prefecture: "青森県", x: 552, y: 181, w: 86, h: 40 }, // 青森（横長2マス分）
      { prefecture: "秋田県", x: 552, y: 227, w: 40, h: 40 }, // 秋田
      { prefecture: "岩手県", x: 598, y: 227, w: 40, h: 40 }, // 岩手
      { prefecture: "山形県", x: 552, y: 272, w: 40, h: 41 }, // 山形
      { prefecture: "宮城県", x: 598, y: 272, w: 40, h: 41 }, // 宮城
      { prefecture: "福島県", x: 552, y: 318, w: 86, h: 41 }, // 福島（横長2マス分）
    ],
    center: { x: 595, y: 270 },
  },
  {
    id: "関東", // 関東 (7都県)
    name: "関東",
    color: "#fca5a5",        // サーモンピンク
    hoverColor: "#f87171",
    selectedColor: "#dc2626",
    borderColor: "#b91c1c",
    textColor: "#7f1d1d",
    rects: [
      { prefecture: "群馬県", x: 553, y: 365, w: 39, h: 39 }, // 群馬
      { prefecture: "栃木県", x: 598, y: 365, w: 39, h: 39 }, // 栃木
      { prefecture: "埼玉県", x: 553, y: 411, w: 39, h: 38 }, // 埼玉
      { prefecture: "茨城県", x: 598, y: 411, w: 39, h: 38 }, // 茨城
      { prefecture: "東京都", x: 553, y: 456, w: 39, h: 39 }, // 東京
      { prefecture: "千葉県", x: 598, y: 456, w: 39, h: 85 }, // 千葉（縦長2マス分）
      { prefecture: "神奈川県", x: 553, y: 502, w: 39, h: 39 }, // 神奈川
    ],
    center: { x: 591, y: 446 },
  },
  {
    id: "中部", // 中部 (9県)
    name: "中部",
    color: "#fde047",        // 黄色
    hoverColor: "#facc15",
    selectedColor: "#ca8a04",
    borderColor: "#a16207",
    textColor: "#713f12",
    rects: [
      { prefecture: "石川県", x: 416, y: 364, w: 40, h: 40 }, // 石川
      { prefecture: "富山県", x: 462, y: 364, w: 39, h: 40 }, // 富山
      { prefecture: "新潟県", x: 507, y: 364, w: 40, h: 40 }, // 新潟
      { prefecture: "福井県", x: 416, y: 410, w: 40, h: 40 }, // 福井
      { prefecture: "岐阜県", x: 462, y: 410, w: 39, h: 85 }, // 岐阜（縦長2マス分）
      { prefecture: "長野県", x: 507, y: 410, w: 40, h: 85 }, // 長野（縦長2マス分）
      { prefecture: "愛知県", x: 462, y: 501, w: 39, h: 40 }, // 愛知
      { prefecture: "山梨県", x: 507, y: 501, w: 40, h: 40 }, // 山梨
      { prefecture: "静岡県", x: 507, y: 547, w: 40, h: 37 }, // 静岡
    ],
    center: { x: 491, y: 455 },
  },
  {
    id: "近畿", // 近畿 (7府県)
    name: "近畿",
    color: "#f472b6",        // ピンク
    hoverColor: "#ec4899",
    selectedColor: "#db2777",
    borderColor: "#be185d",
    textColor: "#831843",
    rects: [
      { prefecture: "兵庫県", x: 324, y: 457, w: 38, h: 39 }, // 兵庫（北西・中国地方隣）
      { prefecture: "京都府", x: 371, y: 458, w: 38, h: 38 }, // 京都（北中央）
      { prefecture: "滋賀県", x: 417, y: 457, w: 37, h: 39 }, // 滋賀（北東・福井の下）
      { prefecture: "大阪府", x: 324, y: 503, w: 37, h: 37 }, // 大阪（南西）
      { prefecture: "奈良県", x: 371, y: 503, w: 37, h: 36 }, // 奈良（南中央）
      { prefecture: "三重県", x: 418, y: 503, w: 36, h: 36 }, // 三重（南東・愛知の西）
      { prefecture: "和歌山県", x: 326, y: 548, w: 80, h: 36 }, // 和歌山（横長2マス分）
    ],
    center: { x: 371, y: 503 },
  },
  {
    id: "中国・四国", // 中国 (5県)
    name: "中国",
    color: "#86efac",        // 緑
    hoverColor: "#4ade80",
    selectedColor: "#16a34a",
    borderColor: "#15803d",
    textColor: "#14532d",
    rects: [
      { prefecture: "山口県", x: 187, y: 456, w: 40, h: 85 }, // 山口（縦長2マス分）
      { prefecture: "島根県", x: 233, y: 456, w: 39, h: 40 }, // 島根
      { prefecture: "鳥取県", x: 278, y: 456, w: 40, h: 40 }, // 鳥取
      { prefecture: "広島県", x: 233, y: 501, w: 39, h: 40 }, // 広島
      { prefecture: "岡山県", x: 278, y: 501, w: 40, h: 40 }, // 岡山
    ],
    center: { x: 255, y: 498 },
  },
  {
    id: "中国・四国", // 四国 (4県)
    name: "四国",
    color: "#86efac",        // 緑（中国・四国と統一）
    hoverColor: "#4ade80",
    selectedColor: "#16a34a",
    borderColor: "#15803d",
    textColor: "#14532d",
    rects: [
      { prefecture: "愛媛県", x: 207, y: 572, w: 40, h: 40 }, // 愛媛
      { prefecture: "香川県", x: 253, y: 572, w: 40, h: 40 }, // 香川
      { prefecture: "高知県", x: 207, y: 618, w: 40, h: 39 }, // 高知
      { prefecture: "徳島県", x: 253, y: 618, w: 40, h: 40 }, // 徳島
    ],
    center: { x: 250, y: 615 },
  },
  {
    id: "九州・沖縄", // 九州 (7県)
    name: "九州",
    color: "#d8b4fe",        // 紫
    hoverColor: "#c084fc",
    selectedColor: "#9333ea",
    borderColor: "#7e22ce",
    textColor: "#581c87",
    rects: [
      { prefecture: "佐賀県", x: 26, y: 501, w: 40, h: 40 },  // 佐賀（北西）
      { prefecture: "福岡県", x: 72, y: 501, w: 39, h: 40 },  // 福岡（北中央）
      { prefecture: "大分県", x: 117, y: 501, w: 40, h: 40 }, // 大分（北東）
      { prefecture: "長崎県", x: 26, y: 547, w: 40, h: 39 },  // 長崎
      { prefecture: "熊本県", x: 72, y: 547, w: 40, h: 39 },  // 熊本
      { prefecture: "宮崎県", x: 117, y: 547, w: 40, h: 85 }, // 宮崎（縦長2マス分）
      { prefecture: "鹿児島県", x: 26, y: 592, w: 85, h: 40 },  // 鹿児島（横長2マス分）
    ],
    center: { x: 72, y: 566 },
  },
  {
    id: "九州・沖縄", // 沖縄 (1県)
    name: "沖縄",
    color: "#d8b4fe",        // 紫（九州・沖縄と統一）
    hoverColor: "#c084fc",
    selectedColor: "#9333ea",
    borderColor: "#7e22ce",
    textColor: "#581c87",
    rects: [
      { prefecture: "沖縄県", x: 46, y: 377, w: 39, h: 39 }, // 沖縄（枠内）
    ],
    center: { x: 65, y: 396 },
  },
];
