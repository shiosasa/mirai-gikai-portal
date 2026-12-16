import assert from "node:assert/strict";
import test from "node:test";
import {
  REGIONS,
  countSitesByPrefecture,
  formatPrefectureCountLabel,
  formatShortPrefectureName,
  getPrefectureTileVisual,
} from "./japan-map-data.ts";

test("47都道府県すべてのブロックが存在し、重複がない", () => {
  const prefectures = REGIONS.flatMap((region) =>
    region.rects.map((rect) => rect.prefecture)
  );
  assert.equal(prefectures.length, 47, "全国47都道府県のブロックが存在すること");
  assert.equal(new Set(prefectures).size, 47, "都道府県名に重複がないこと");
});

test("countSitesByPrefecture: 都道府県ごとの件数を集計する", () => {
  const counts = countSitesByPrefecture([
    { prefecture: "大分県" },
    { prefecture: "大分県" },
    { prefecture: "東京都" },
    { prefecture: "" },
    { prefecture: null },
  ]);
  assert.deepEqual(counts, { 大分県: 2, 東京都: 1 });
});

test("formatPrefectureCountLabel: 都道府県名（〇件）を返す", () => {
  assert.equal(formatPrefectureCountLabel("大分県", 2), "大分県（2件）");
  assert.equal(formatPrefectureCountLabel("沖縄県", 0), "沖縄県（0件）");
});

test("formatShortPrefectureName: 短縮表記を返す", () => {
  assert.equal(formatShortPrefectureName("北海道"), "北海道");
  assert.equal(formatShortPrefectureName("東京都"), "東京");
  assert.equal(formatShortPrefectureName("京都府"), "京都");
  assert.equal(formatShortPrefectureName("大分県"), "大分");
});

test("getPrefectureTileVisual: 件数と選択状態に応じて濃淡・強調を切り替える", () => {
  const region = {
    color: "#d8b4fe",
    hoverColor: "#c084fc",
    selectedColor: "#9333ea",
  };

  const zero = getPrefectureTileVisual({
    count: 0,
    isSelected: false,
    isRegionHighlighted: false,
    isHovered: false,
    region,
  });
  const two = getPrefectureTileVisual({
    count: 2,
    isSelected: false,
    isRegionHighlighted: false,
    isHovered: false,
    region,
  });
  const selected = getPrefectureTileVisual({
    count: 1,
    isSelected: true,
    isRegionHighlighted: false,
    isHovered: false,
    region,
  });

  assert.ok(zero.fillOpacity < two.fillOpacity);
  assert.equal(selected.fill, region.selectedColor);
  assert.equal(selected.fillOpacity, 1);
  assert.ok(selected.strokeWidth > two.strokeWidth);
});

test("各地方・地域のブロック数が正しい", () => {
  const countByName = Object.fromEntries(
    REGIONS.map((r) => [r.name, r.rects.length]),
  );

  assert.equal(countByName["北海道"], 1, "北海道: 1");
  assert.equal(countByName["東北"], 6, "東北: 6県");
  assert.equal(countByName["関東"], 7, "関東: 7都県");
  assert.equal(countByName["中部"], 9, "中部: 9県");
  assert.equal(countByName["近畿"], 7, "近畿: 7府県");
  assert.equal(countByName["中国"], 5, "中国: 5県");
  assert.equal(countByName["四国"], 4, "四国: 4県");
  assert.equal(countByName["九州"], 7, "九州: 7県");
  assert.equal(countByName["沖縄"], 1, "沖縄: 1県");
});

test("同じ地方ブロックに属する地域は同じカラーが設定されている", () => {
  const colorByRegionId = new Map<string, Set<string>>();
  for (const region of REGIONS) {
    if (!colorByRegionId.has(region.id)) {
      colorByRegionId.set(region.id, new Set());
    }
    colorByRegionId.get(region.id)?.add(region.color);
  }
  for (const [id, colors] of colorByRegionId.entries()) {
    assert.equal(colors.size, 1, `${id} のカラーが統一されていること`);
  }
});
